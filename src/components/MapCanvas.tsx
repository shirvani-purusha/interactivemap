import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Selection } from '../types'
import type { Point } from '../layout/layout'
import { NODE_H, computeLayout } from '../layout/layout'
import { useMapStore } from '../store/MapContext'
import { LogicGrid } from './LogicGrid'
import { EdgeLayer } from './EdgeLayer'
import { NodeCard } from './NodeCard'

// ---------------------------------------------------------------------------
// The map canvas. A single SVG that pans (drag empty space), scrolls (wheel),
// and renders the hybrid layout: a free directed graph on the threat side and
// the fixed logic-model grid on the theory-of-change side. New elements render
// blue with a one-time pulse via the `.node--new` / blue stroke treatment.
// ---------------------------------------------------------------------------

interface MapCanvasProps {
  selection: Selection
  onSelect: (sel: Selection) => void
}

export function MapCanvas({ selection, onSelect }: MapCanvasProps) {
  const { state, actions } = useMapStore()
  const layout = useMemo(() => computeLayout(state), [state])

  const wrapRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const [size, setSize] = useState({ w: 900, h: 640 })
  const [pan, setPan] = useState<Point>({ x: 120, y: 40 })
  // Once the user pans/scrolls, we stop auto-framing and leave the view alone.
  const userPanned = useRef(false)

  // transient node-drag override (center), applied over the computed layout
  const [dragOverride, setDragOverride] = useState<{ id: string; x: number; y: number } | null>(null)

  // pan drag bookkeeping
  const panDrag = useRef<{ active: boolean; sx: number; sy: number; px: number; py: number; moved: boolean }>(
    { active: false, sx: 0, sy: 0, px: 0, py: 0, moved: false },
  )

  // Measure the viewport.
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect
      setSize({ w: r.width, h: r.height })
    })
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])

  // Auto-frame: keep the risk pivot a third of the way in (so the threat chain
  // and the edge of the logic grid are discoverable) as the map grows — until
  // the user pans or scrolls, after which we leave their view untouched.
  useLayoutEffect(() => {
    if (userPanned.current || size.w < 10) return
    setPan({ x: size.w * 0.32 - layout.guides.riskX, y: size.h * 0.42 - layout.guides.cy })
  }, [size, layout.guides.riskX, layout.guides.cy])

  // Wheel = pan (native non-passive listener so we can preventDefault).
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    function onWheel(e: WheelEvent) {
      e.preventDefault()
      userPanned.current = true
      const dx = e.shiftKey ? e.deltaY : e.deltaX
      const dy = e.shiftKey ? 0 : e.deltaY
      setPan((p) => ({ x: p.x - dx, y: p.y - dy }))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  function clientToWorld(clientX: number, clientY: number): Point {
    const rect = svgRef.current?.getBoundingClientRect()
    const left = rect?.left ?? 0
    const top = rect?.top ?? 0
    return { x: clientX - left - pan.x, y: clientY - top - pan.y }
  }

  // Background pan handlers.
  function onBgPointerDown(e: React.PointerEvent) {
    panDrag.current = { active: true, sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y, moved: false }
    try {
      ;(e.target as Element).setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }
  function onBgPointerMove(e: React.PointerEvent) {
    const d = panDrag.current
    if (!d.active) return
    const ddx = e.clientX - d.sx
    const ddy = e.clientY - d.sy
    if (Math.hypot(ddx, ddy) > 3) {
      d.moved = true
      userPanned.current = true
    }
    setPan({ x: d.px + ddx, y: d.py + ddy })
  }
  function onBgPointerUp(e: React.PointerEvent) {
    const d = panDrag.current
    if (!d.active) return
    d.active = false
    try {
      ;(e.target as Element).releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    if (!d.moved) onSelect(null) // click on empty space deselects
  }

  const positions = useMemo(() => {
    if (!dragOverride) return layout.positions
    return { ...layout.positions, [dragOverride.id]: { x: dragOverride.x, y: dragOverride.y } }
  }, [layout.positions, dragOverride])

  const evidenceNodes = state.nodes.filter((n) => n.kind === 'evidence')
  const selectedNodeId = selection?.type === 'node' ? selection.id : null
  const selectedEdgeId = selection?.type === 'edge' ? selection.id : null

  const isEmpty = state.nodes.length === 0

  return (
    <div className="canvas-wrap" ref={wrapRef}>
      <svg
        ref={svgRef}
        className="canvas-svg"
        width={size.w}
        height={size.h}
        style={{ touchAction: 'none' }}
      >
        <defs>
          {/* Arrowhead inherits the path stroke colour via context-stroke. */}
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" />
          </marker>
        </defs>

        {/* Full-bleed background catches pan-drags and empty-space deselect. */}
        <rect
          x={-100000}
          y={-100000}
          width={200000}
          height={200000}
          fill="var(--paper)"
          style={{ cursor: panDrag.current.active ? 'grabbing' : 'grab' }}
          onPointerDown={onBgPointerDown}
          onPointerMove={onBgPointerMove}
          onPointerUp={onBgPointerUp}
        />

        <g transform={`translate(${pan.x}, ${pan.y})`}>
          {/* Faint stage guides + section labels */}
          <g className="guides">
            {layout.guides.stageXs.map((sx, i) => (
              <line
                key={i}
                x1={sx}
                y1={layout.guides.cy - 300}
                x2={sx}
                y2={layout.guides.cy + 300}
                className="stage-guide"
              />
            ))}
            <text x={layout.guides.stageXs[layout.guides.stageXs.length - 1] ?? 0} y={layout.guides.cy - 320} className="guide-label">
              Threat side
            </text>
            <text x={layout.guides.riskX} y={layout.guides.cy - 320} textAnchor="middle" className="guide-label">
              Pivot
            </text>
            <text x={layout.guides.interventionX} y={layout.guides.cy - 320} className="guide-label">
              Theory of change →
            </text>
          </g>

          {/* Logic-model grid + bottom bands (structure, behind nodes) */}
          <LogicGrid grid={layout.grid} bands={layout.bands} />

          {/* Evidence connectors (dotted, target -> evidence) */}
          <g>
            {evidenceNodes.map((ev) => {
              const target = ev.evidenceTargetId ? positions[ev.evidenceTargetId] : undefined
              const self = positions[ev.id]
              if (!target || !self) return null
              return (
                <line
                  key={'evc-' + ev.id}
                  x1={target.x}
                  y1={target.y + NODE_H / 2}
                  x2={self.x}
                  y2={self.y - NODE_H / 2}
                  className={'evidence-connector' + (ev.isNew ? ' evidence-connector--new' : '')}
                />
              )
            })}
          </g>

          {/* Edges */}
          <EdgeLayer
            edges={state.edges}
            positions={positions}
            selectedId={selectedEdgeId}
            onSelect={(id) => onSelect({ type: 'edge', id })}
          />

          {/* Nodes */}
          {state.nodes.map((node) => {
            const center = positions[node.id]
            if (!center) return null
            return (
              <NodeCard
                key={node.id}
                node={node}
                center={center}
                selected={selectedNodeId === node.id}
                onSelect={(id) => onSelect({ type: 'node', id })}
                clientToWorld={clientToWorld}
                onDragMove={(id, c) => setDragOverride({ id, x: c.x, y: c.y })}
                onDragEnd={(id, c) => {
                  actions.updateNode(id, { x: c.x, y: c.y })
                  setDragOverride(null)
                }}
              />
            )
          })}
        </g>
      </svg>

      {isEmpty && (
        <div className="canvas-empty-hint">
          <div className="canvas-empty-title">An empty map</div>
          <div className="canvas-empty-body">
            Run <strong>Exercise 1 · Risk Prioritization</strong> from the rail to place the first
            node — or use <strong>Load sample chain</strong> to see the finished map.
          </div>
        </div>
      )}

      <div className="canvas-hint-bar">Drag empty space to pan · scroll to move · click a node or edge to inspect</div>
    </div>
  )
}
