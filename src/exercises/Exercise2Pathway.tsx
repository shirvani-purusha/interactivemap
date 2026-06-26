import { useState } from 'react'
import { useMapStore } from '../store/MapContext'
import { uid } from '../util/id'
import { StarIcon } from '../components/Icons'
import { CompletedPanel, ExerciseFooter, ExerciseIntro, ExerciseScroll, Note } from './shared'

// ---------------------------------------------------------------------------
// Exercise 2 — Threat Pathway. Build the causal chain from a near-term
// capability to the catastrophe. The UI enforces two constraints: every edge
// needs a mechanism verb-phrase, and every node needs a checkable state (≥ 2
// words) as its title. Then flag the one essential step.
//
// Checks are STRUCTURAL: ≥2 words for a node, a non-empty mechanism, a path
// reaching the risk, edge count ≥ 2 (not one big leap), and an essential flag.
// Map write: the capability nodes + directed edges into the risk.
// ---------------------------------------------------------------------------

interface LocalCap {
  id: string
  title: string
}
interface LocalEdge {
  id: string
  from: string
  to: string
  mechanism: string
  isEssential: boolean
}

const ED_W = 540
const NODE_W = 168
const NODE_H = 54
const ROW = 74

function isCheckable(t: string) {
  return t.trim().split(/\s+/).filter(Boolean).length >= 2
}

export function Exercise2Pathway({ onClose }: { onClose: () => void }) {
  const { state, actions } = useMapStore()
  const completed = state.completedExercises.includes('ex2')
  const risk = state.nodes.find((n) => n.kind === 'risk')

  const [caps, setCaps] = useState<LocalCap[]>([])
  const [edges, setEdges] = useState<LocalEdge[]>([])
  const [draft, setDraft] = useState('')
  const [pendingFrom, setPendingFrom] = useState<string | null>(null)
  const [pair, setPair] = useState<{ from: string; to: string } | null>(null)
  const [mech, setMech] = useState('')
  const [err, setErr] = useState<string | null>(null)

  if (completed) {
    return (
      <CompletedPanel onClose={onClose}>
        Your pathway and its essential step are on the map. Edit any mechanism or node by clicking it
        on the canvas. Next, find the bottleneck in Exercise 3.
      </CompletedPanel>
    )
  }

  if (!risk) {
    return (
      <CompletedPanel onClose={onClose}>
        No risk node yet — complete Exercise 1 first.
      </CompletedPanel>
    )
  }

  const RISK_ID = risk.id
  const editorH = Math.max(320, caps.length * ROW + 40)
  const riskY = editorH / 2 - NODE_H / 2

  // Node centers in the mini-editor (caps stacked left, risk pinned right).
  function center(id: string): { x: number; y: number } {
    if (id === RISK_ID) return { x: ED_W - NODE_W - 10 + NODE_W / 2, y: riskY + NODE_H / 2 }
    const i = caps.findIndex((c) => c.id === id)
    return { x: 16 + NODE_W / 2, y: 20 + i * ROW + NODE_H / 2 }
  }

  function addCap() {
    if (!isCheckable(draft)) {
      setErr('A node needs a checkable state — at least two words (e.g. "non-expert can plan a route"), not a vague one-word label.')
      return
    }
    setCaps([...caps, { id: uid('cap'), title: draft.trim() }])
    setDraft('')
    setErr(null)
  }

  function onNodeClick(id: string) {
    if (pair) return
    if (pendingFrom === null) {
      setPendingFrom(id)
      return
    }
    if (pendingFrom === id) {
      setPendingFrom(null)
      return
    }
    setPair({ from: pendingFrom, to: id })
    setMech('')
    setPendingFrom(null)
  }

  function createEdge() {
    if (!pair) return
    if (mech.trim().length < 3) {
      setErr('Every edge needs a mechanism verb-phrase before it can be created (e.g. "lowers the cost of").')
      return
    }
    // prevent duplicate identical edges
    if (edges.some((e) => e.from === pair.from && e.to === pair.to)) {
      setErr('That connection already exists.')
      setPair(null)
      return
    }
    setEdges([...edges, { id: uid('edge'), from: pair.from, to: pair.to, mechanism: mech.trim(), isEssential: false }])
    setPair(null)
    setErr(null)
  }

  function toggleEssential(id: string) {
    setEdges(edges.map((e) => ({ ...e, isEssential: e.id === id ? !e.isEssential : false })))
  }

  // Does any capability reach the risk through the edges?
  function pathReachesRisk(): boolean {
    const adj = new Map<string, string[]>()
    for (const e of edges) {
      if (!adj.has(e.from)) adj.set(e.from, [])
      adj.get(e.from)!.push(e.to)
    }
    const seen = new Set<string>()
    const stack = caps.map((c) => c.id)
    while (stack.length) {
      const cur = stack.pop()!
      if (cur === RISK_ID) return true
      if (seen.has(cur)) continue
      seen.add(cur)
      for (const nxt of adj.get(cur) ?? []) stack.push(nxt)
    }
    return false
  }

  const hasEssential = edges.some((e) => e.isEssential)
  const reaches = pathReachesRisk()
  const enoughSteps = edges.length >= 2

  const blockReason = !caps.length
    ? 'Add at least one capability node.'
    : !reaches
      ? 'Draw a path from a capability all the way into the risk.'
      : !enoughSteps
        ? 'A pathway with no identifiable essential step is usually one big leap. Add the intermediate steps, then point to the one that has to hold.'
        : !hasEssential
          ? 'Flag the one essential step — the link that, if blocked, breaks the path.'
          : null

  function finish() {
    if (blockReason) return
    for (const c of caps) {
      actions.addNode({
        id: c.id,
        kind: 'capability',
        title: c.title,
        createdByExerciseId: 'ex2',
        isNew: true,
      })
    }
    for (const e of edges) {
      actions.addEdge({
        id: e.id,
        from: e.from,
        to: e.to,
        mechanism: e.mechanism,
        isEssentialStep: e.isEssential,
        createdByExerciseId: 'ex2',
        isNew: true,
      })
    }
    actions.completeExercise('ex2')
    onClose()
  }

  const nodeTitle = (id: string) => (id === RISK_ID ? risk.title : caps.find((c) => c.id === id)?.title ?? id)

  return (
    <>
      <ExerciseScroll>
        <ExerciseIntro>
          The risk is pinned on the right. Add capability/precondition nodes and connect them toward
          the risk. <strong>Click a node, then another</strong> to draw a directed edge — you'll be
          asked for the mechanism. Then flag the one essential step.
        </ExerciseIntro>

        <div className="path-add">
          <input
            className="text-input"
            placeholder="A checkable capability state (≥ 2 words)…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addCap()}
          />
          <button className="btn btn--ghost" onClick={addCap}>
            + Add node
          </button>
        </div>

        {pendingFrom && !pair && (
          <Note tone="info">
            Connecting from “{nodeTitle(pendingFrom).slice(0, 40)}…” — click a target node, or click
            it again to cancel.
          </Note>
        )}

        {pair && (
          <div className="edge-create">
            <span className="edge-create-ends">
              {nodeTitle(pair.from).slice(0, 22)}… → {nodeTitle(pair.to).slice(0, 22)}…
            </span>
            <input
              className="text-input"
              placeholder="mechanism — e.g. lowers the cost of"
              value={mech}
              autoFocus
              onChange={(e) => setMech(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && createEdge()}
            />
            <button className="btn btn--primary btn--sm" onClick={createEdge}>
              Create
            </button>
            <button className="btn btn--ghost btn--sm" onClick={() => setPair(null)}>
              Cancel
            </button>
          </div>
        )}

        {err && <Note tone="block">{err}</Note>}

        <div className="mini-editor" style={{ width: ED_W, height: editorH }}>
          <svg className="mini-editor-svg" width={ED_W} height={editorH}>
            <defs>
              <marker id="ed-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="var(--edge-strong)" />
              </marker>
            </defs>
            {edges.map((e) => {
              const a = center(e.from)
              const b = center(e.to)
              return (
                <line
                  key={e.id}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={e.isEssential ? 'var(--ink)' : 'var(--edge-strong)'}
                  strokeWidth={e.isEssential ? 2.6 : 1.8}
                  markerEnd="url(#ed-arrow)"
                />
              )
            })}
          </svg>

          {/* capability nodes */}
          {caps.map((c, i) => (
            <button
              key={c.id}
              className={'mini-node mini-node--cap' + (pendingFrom === c.id ? ' mini-node--pending' : '')}
              style={{ left: 16, top: 20 + i * ROW, width: NODE_W, height: NODE_H }}
              onClick={() => onNodeClick(c.id)}
            >
              {c.title}
            </button>
          ))}

          {/* risk node */}
          <button
            className={'mini-node mini-node--risk' + (pendingFrom === RISK_ID ? ' mini-node--pending' : '')}
            style={{ left: ED_W - NODE_W - 10, top: riskY, width: NODE_W, height: NODE_H }}
            onClick={() => onNodeClick(RISK_ID)}
          >
            {risk.title.slice(0, 70)}
          </button>

          {/* edge pills (mechanism + essential toggle) */}
          {edges.map((e) => {
            const a = center(e.from)
            const b = center(e.to)
            const mx = (a.x + b.x) / 2
            const my = (a.y + b.y) / 2
            return (
              <div key={'pill-' + e.id} className="mini-edge-pill" style={{ left: mx, top: my }}>
                <span className="mini-edge-mech">{e.mechanism}</span>
                <button
                  className={'mini-star' + (e.isEssential ? ' mini-star--on' : '')}
                  title="Flag as the essential step"
                  onClick={() => toggleEssential(e.id)}
                >
                  <StarIcon size={12} />
                </button>
              </div>
            )
          })}
        </div>

        {blockReason && <Note tone="nudge">{blockReason}</Note>}
      </ExerciseScroll>

      <ExerciseFooter>
        <button className="btn btn--ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn--primary" disabled={!!blockReason} onClick={finish}>
          Write pathway to map →
        </button>
      </ExerciseFooter>
    </>
  )
}
