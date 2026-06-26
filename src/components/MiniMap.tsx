import { useMemo } from 'react'
import { useMapStore } from '../store/MapContext'
import { computeLayout, NODE_H, NODE_W } from '../layout/layout'
import { KIND_META } from './kindMeta'

// A small, static peek of the shared map shown at the edge of each exercise
// workspace, so the learner keeps the artifact in view while they work. New
// elements render blue, matching the full canvas.
export function MiniMap({ width = 230, height = 300 }: { width?: number; height?: number }) {
  const { state } = useMapStore()
  const layout = useMemo(() => computeLayout(state), [state])

  if (state.nodes.length === 0) {
    return (
      <div className="minimap minimap--empty" style={{ width, height }}>
        Empty map
      </div>
    )
  }

  const { width: bw, height: bh } = layout.bounds

  return (
    <svg
      className="minimap"
      style={{ width, height }}
      viewBox={`0 0 ${bw} ${bh}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* grid footprint */}
      <rect
        x={layout.grid.x}
        y={layout.grid.top}
        width={layout.grid.width}
        height={layout.bands.top + layout.bands.h - layout.grid.top}
        className="minimap-grid"
      />
      {state.edges.map((e) => {
        const a = layout.positions[e.from]
        const b = layout.positions[e.to]
        if (!a || !b) return null
        return (
          <line
            key={e.id}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={e.isNew ? 'var(--blue-new)' : 'var(--edge)'}
            strokeWidth={e.isBottleneck ? 7 : 3}
          />
        )
      })}
      {state.nodes.map((n) => {
        const p = layout.positions[n.id]
        if (!p) return null
        return (
          <rect
            key={n.id}
            x={p.x - NODE_W / 2}
            y={p.y - NODE_H / 2}
            width={NODE_W}
            height={NODE_H}
            rx={8}
            fill={n.isNew ? 'var(--blue-new)' : KIND_META[n.kind].color}
            opacity={n.isNew ? 0.95 : 0.82}
          />
        )
      })}
    </svg>
  )
}
