import type { LogicColumn, MapNode, MapState } from '../types'

// ---------------------------------------------------------------------------
// Deterministic layout (brief, section 7). Positions are computed from structure
// so the map is stable across renders — no physics, no animation jitter.
//
// Threat side: a free directed graph laid out left -> right by each node's
// distance from the risk. ToC side: a fixed logic-model grid to the right of the
// intervention, with two bottom bands (assumptions / external factors) and a
// short operationalization sub-chain below.
// ---------------------------------------------------------------------------

export const NODE_W = 196
export const NODE_H = 80

const COL_W = 244 // threat-side column width
const ROW_H = 116 // vertical spacing within a stage
const CY = 470 // vertical center of the threat chain
const RISK_X_BASE = 980 // risk x unless deep chains push it right

// Logic-model grid geometry
const GRID_GAP = 250 // gap between the intervention and the grid
const GRID_COL_W = 212
const GRID_HEADER_H = 40 // group band row (Inputs / Outputs / Outcome)
const GRID_SUBHEADER_H = 50 // column-name row
const GRID_TOP = 150
const CELL_GAP = 16
const CELL_PAD_TOP = 18

const BAND_GAP = 70
const OP_GAP_Y = 60
const OP_X_GAP = 232

export const LOGIC_COLUMNS: { key: LogicColumn; header: string; group: string }[] = [
  { key: 'inputs', header: 'What do we need?', group: 'Inputs' },
  { key: 'outputs', header: 'What do we do?', group: 'Outputs' },
  { key: 'audience', header: 'Who do we reach?', group: 'Outputs' },
  { key: 'short', header: 'Short-term', group: 'Outcome' },
  { key: 'intermediate', header: 'Intermediate', group: 'Outcome' },
  { key: 'long', header: 'Long-term', group: 'Outcome' },
]

export interface Point {
  x: number
  y: number
}

export interface GridColumn {
  key: LogicColumn
  header: string
  group: string
  x: number // left edge
  w: number
}

export interface GridGroup {
  label: string
  x: number
  w: number
}

export interface LayoutResult {
  positions: Record<string, Point> // node id -> CENTER point
  guides: {
    riskX: number
    interventionX: number
    cy: number
    stageXs: number[] // faint vertical stage guides on the threat side
  }
  grid: {
    x: number
    top: number
    width: number
    headerH: number
    subHeaderH: number
    cellsTop: number
    cellsH: number
    columns: GridColumn[]
    groups: GridGroup[]
  }
  bands: {
    top: number
    h: number
    assumptions: { x: number; w: number }
    external: { x: number; w: number }
  }
  bounds: { width: number; height: number }
}

// Longest directed path length from a node to the risk, following edges.
// Capabilities feed toward the risk; a node directly into the risk is distance 1.
function distancesToRisk(state: MapState, riskId: string): Map<string, number> {
  const adj = new Map<string, string[]>()
  for (const e of state.edges) {
    if (!adj.has(e.from)) adj.set(e.from, [])
    adj.get(e.from)!.push(e.to)
  }
  const memo = new Map<string, number>()
  const visiting = new Set<string>()

  // Pure longest-path-to-risk. Returns -Infinity when NO path reaches the risk.
  // Crucially, dead-ends (the intervention / op-chain, which a capability may
  // point into) must stay -Infinity so they never inflate a capability's stage.
  function dist(id: string): number {
    if (id === riskId) return 0
    if (memo.has(id)) return memo.get(id)!
    if (visiting.has(id)) return -Infinity // cycle guard
    visiting.add(id)
    let best = -Infinity
    for (const to of adj.get(id) ?? []) {
      const d = dist(to)
      if (d > -Infinity) best = Math.max(best, 1 + d)
    }
    visiting.delete(id)
    memo.set(id, best)
    return best
  }

  const out = new Map<string, number>()
  for (const n of state.nodes) {
    if (n.kind === 'capability') {
      const d = dist(n.id)
      // A capability with no path to the risk yet is parked one stage to the
      // left so it still shows.
      out.set(n.id, d > -Infinity ? d : 1)
    }
  }
  return out
}

export function computeLayout(state: MapState): LayoutResult {
  const positions: Record<string, Point> = {}

  const risk = state.nodes.find((n) => n.kind === 'risk')
  const riskId = risk?.id ?? '__no_risk__'

  // --- Threat side: stages by distance from the risk -----------------------
  const caps = state.nodes.filter((n) => n.kind === 'capability')
  const dists = distancesToRisk(state, riskId)
  const maxDist = caps.reduce((m, c) => Math.max(m, dists.get(c.id) ?? 1), 0)
  const riskX = Math.max(RISK_X_BASE, 80 + maxDist * COL_W)
  const interventionX = riskX + COL_W

  // Group capabilities by stage, preserving insertion order within a stage.
  const byStage = new Map<number, MapNode[]>()
  for (const c of caps) {
    const s = dists.get(c.id) ?? 1
    if (!byStage.has(s)) byStage.set(s, [])
    byStage.get(s)!.push(c)
  }
  for (const [stage, members] of byStage) {
    const x = riskX - stage * COL_W
    const totalH = (members.length - 1) * ROW_H
    members.forEach((m, i) => {
      positions[m.id] = applyManual(m, { x, y: CY - totalH / 2 + i * ROW_H })
    })
  }

  if (risk) positions[risk.id] = applyManual(risk, { x: riskX, y: CY })

  const intervention = state.nodes.find((n) => n.kind === 'intervention')
  if (intervention) positions[intervention.id] = applyManual(intervention, { x: interventionX, y: CY })

  const stageXs: number[] = []
  for (let s = 0; s <= Math.max(maxDist, 1); s++) stageXs.push(riskX - s * COL_W)

  // --- Logic-model grid ----------------------------------------------------
  const gridX = interventionX + GRID_GAP
  const columns: GridColumn[] = LOGIC_COLUMNS.map((c, i) => ({
    ...c,
    x: gridX + i * GRID_COL_W,
    w: GRID_COL_W,
  }))
  const gridWidth = columns.length * GRID_COL_W

  const groups: GridGroup[] = []
  {
    let i = 0
    while (i < columns.length) {
      const g = columns[i].group
      let j = i
      while (j < columns.length && columns[j].group === g) j++
      groups.push({ label: g, x: columns[i].x, w: (j - i) * GRID_COL_W })
      i = j
    }
  }

  const cellsTop = GRID_TOP + GRID_HEADER_H + GRID_SUBHEADER_H

  // Place each logic node into its column cell, stacked by insertion order.
  const logicByCol = new Map<LogicColumn, MapNode[]>()
  for (const n of state.nodes) {
    if (n.kind === 'logic' && n.logicColumn) {
      if (!logicByCol.has(n.logicColumn)) logicByCol.set(n.logicColumn, [])
      logicByCol.get(n.logicColumn)!.push(n)
    }
  }
  let maxStack = 1
  for (const col of columns) {
    const members = logicByCol.get(col.key) ?? []
    maxStack = Math.max(maxStack, members.length)
    members.forEach((m, i) => {
      positions[m.id] = applyManual(m, {
        x: col.x + col.w / 2,
        y: cellsTop + CELL_PAD_TOP + NODE_H / 2 + i * (NODE_H + CELL_GAP),
      })
    })
  }
  const cellsH = CELL_PAD_TOP * 2 + maxStack * NODE_H + (maxStack - 1) * CELL_GAP

  // --- Operationalization sub-chain (below the grid, off the intervention) --
  const opOrder: MapNode['kind'][] = [
    'opObject',
    'opThreshold',
    'opObligation',
    'verification',
    'enforcement',
  ]
  const opNodes = opOrder
    .map((k) => state.nodes.find((n) => n.kind === k))
    .filter((n): n is MapNode => !!n)
  const opY = cellsTop + cellsH + OP_GAP_Y + NODE_H / 2
  opNodes.forEach((n, i) => {
    positions[n.id] = applyManual(n, { x: gridX + NODE_W / 2 + i * OP_X_GAP, y: opY })
  })
  const opBottom = opNodes.length > 0 ? opY + NODE_H / 2 : cellsTop + cellsH

  // --- Bottom bands: assumptions (left) / external factors (right) ----------
  const bandsTop = opBottom + BAND_GAP
  const assumptions = state.nodes.filter((n) => n.kind === 'assumption')
  const externals = state.nodes.filter((n) => n.kind === 'externalFactor')

  const halfW = gridWidth / 2
  const perRowLeft = Math.max(1, Math.floor(halfW / (NODE_W + CELL_GAP)))
  const perRowRight = perRowLeft
  const bandHeaderH = 34

  placeInBand(assumptions, gridX, bandsTop + bandHeaderH, halfW, perRowLeft, positions, state)
  placeInBand(externals, gridX + halfW, bandsTop + bandHeaderH, halfW, perRowRight, positions, state)

  const leftRows = Math.ceil(Math.max(assumptions.length, 1) / perRowLeft)
  const rightRows = Math.ceil(Math.max(externals.length, 1) / perRowRight)
  const bandRows = Math.max(leftRows, rightRows)
  const bandH = bandHeaderH + CELL_PAD_TOP + bandRows * NODE_H + (bandRows - 1) * CELL_GAP + CELL_PAD_TOP

  // --- Evidence floats just below its target (risk or intervention) --------
  const evidence = state.nodes.filter((n) => n.kind === 'evidence')
  const evCount = new Map<string, number>()
  for (const ev of evidence) {
    const targetId = ev.evidenceTargetId
    const target = targetId ? positions[targetId] : undefined
    const base = target ?? { x: riskX, y: CY }
    const k = evCount.get(targetId ?? '') ?? 0
    evCount.set(targetId ?? '', k + 1)
    positions[ev.id] = applyManual(ev, {
      x: base.x,
      y: base.y + NODE_H / 2 + 90 + k * (NODE_H + 18),
    })
  }

  // --- Overall content bounds ----------------------------------------------
  let maxX = gridX + gridWidth + 120
  let maxY = bandsTop + bandH + 120
  for (const id in positions) {
    const p = positions[id]
    maxX = Math.max(maxX, p.x + NODE_W / 2 + 80)
    maxY = Math.max(maxY, p.y + NODE_H / 2 + 80)
  }
  const minStageX = stageXs.length ? stageXs[stageXs.length - 1] : riskX
  const leftPad = Math.max(0, 80 - (minStageX - NODE_W / 2))

  return {
    positions,
    guides: { riskX, interventionX, cy: CY, stageXs },
    grid: {
      x: gridX,
      top: GRID_TOP,
      width: gridWidth,
      headerH: GRID_HEADER_H,
      subHeaderH: GRID_SUBHEADER_H,
      cellsTop,
      cellsH,
      columns,
      groups,
    },
    bands: {
      top: bandsTop,
      h: bandH,
      assumptions: { x: gridX, w: halfW },
      external: { x: gridX + halfW, w: halfW },
    },
    bounds: { width: maxX + leftPad, height: maxY },
  }
}

function applyManual(n: MapNode, computed: Point): Point {
  // A node dragged on the canvas stores a manual center; honour it.
  if (typeof n.x === 'number' && typeof n.y === 'number') return { x: n.x, y: n.y }
  return computed
}

function placeInBand(
  members: MapNode[],
  bandX: number,
  top: number,
  bandW: number,
  perRow: number,
  positions: Record<string, Point>,
  state: MapState,
) {
  members.forEach((m, i) => {
    const row = Math.floor(i / perRow)
    const col = i % perRow
    const slotW = bandW / perRow
    const x = bandX + col * slotW + slotW / 2
    const y = top + CELL_PAD_TOP + NODE_H / 2 + row * (NODE_H + CELL_GAP)
    positions[m.id] = applyManual(m, { x, y })
  })
  void state
}
