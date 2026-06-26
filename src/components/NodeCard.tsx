import { useRef } from 'react'
import type { MapNode } from '../types'
import type { Point } from '../layout/layout'
import { NODE_H, NODE_W } from '../layout/layout'
import { KIND_META, chipLabel } from './kindMeta'

// ---------------------------------------------------------------------------
// A node card. The background + border are drawn as crisp SVG <rect>s (so the
// blue NEW border and the selection ring never get clipped), while the text
// content lives in a <foreignObject> for proper wrapping. Pointer handlers on
// the background rect drive select-vs-drag (a small movement threshold tells
// a click apart from a drag).
// ---------------------------------------------------------------------------

interface NodeCardProps {
  node: MapNode
  center: Point
  selected: boolean
  onSelect: (id: string) => void
  clientToWorld: (clientX: number, clientY: number) => Point
  onDragMove: (id: string, center: Point) => void
  onDragEnd: (id: string, center: Point, moved: boolean) => void
}

interface DragRef {
  active: boolean
  startX: number
  startY: number
  offX: number
  offY: number
  moved: boolean
  last: Point
}

export function NodeCard({
  node,
  center,
  selected,
  onSelect,
  clientToWorld,
  onDragMove,
  onDragEnd,
}: NodeCardProps) {
  const meta = KIND_META[node.kind]
  const drag = useRef<DragRef>({
    active: false,
    startX: 0,
    startY: 0,
    offX: 0,
    offY: 0,
    moved: false,
    last: center,
  })

  const x = center.x - NODE_W / 2
  const y = center.y - NODE_H / 2

  const borderColor = node.isNew ? 'var(--blue-new)' : meta.color
  const borderW = node.isNew ? 2.5 : 2
  const weaknessCount = node.weaknesses?.length ?? 0

  function onPointerDown(e: React.PointerEvent) {
    e.stopPropagation()
    const w = clientToWorld(e.clientX, e.clientY)
    drag.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      offX: center.x - w.x,
      offY: center.y - w.y,
      moved: false,
      last: center,
    }
    try {
      ;(e.target as Element).setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current
    if (!d.active) return
    const w = clientToWorld(e.clientX, e.clientY)
    const next = { x: w.x + d.offX, y: w.y + d.offY }
    d.last = next
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 4) {
      d.moved = true
      onDragMove(node.id, next)
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current
    if (!d.active) return
    d.active = false
    try {
      ;(e.target as Element).releasePointerCapture(e.pointerId)
    } catch {
      /* capture may already be gone */
    }
    if (d.moved) onDragEnd(node.id, d.last, true)
    else onSelect(node.id)
  }

  return (
    <g className={'node' + (node.isNew ? ' node--new' : '')}>
      {/* Selection ring */}
      {selected && (
        <rect
          x={x - 5}
          y={y - 5}
          width={NODE_W + 10}
          height={NODE_H + 10}
          rx={12}
          className="node-select-ring"
        />
      )}

      {/* Card background + border (the pointer target) */}
      <rect
        x={x}
        y={y}
        width={NODE_W}
        height={NODE_H}
        rx={9}
        fill="var(--node-bg)"
        stroke={borderColor}
        strokeWidth={borderW}
        strokeDasharray={meta.dashed && !node.isNew ? '5 4' : undefined}
        style={{ cursor: 'grab' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      />

      {/* Text content (non-interactive; clicks fall through to the rect) */}
      <foreignObject
        x={x}
        y={y}
        width={NODE_W}
        height={NODE_H}
        style={{ pointerEvents: 'none' }}
      >
        <div className="node-card">
          <div className="node-card-top">
            <span className="node-chip" style={{ color: meta.color, borderColor: meta.color }}>
              {chipLabel(node.kind, node.logicColumn)}
            </span>
            {weaknessCount > 0 && (
              <span className="node-weak-badge" title={`${weaknessCount} weakness(es)`}>
                {weaknessCount}
              </span>
            )}
          </div>
          <div className="node-title">{node.title || '—'}</div>
        </div>
      </foreignObject>

      {/* NEW badge (SVG so it can sit on the corner without clipping) */}
      {node.isNew && (
        <g transform={`translate(${x + NODE_W - 34}, ${y - 9})`} style={{ pointerEvents: 'none' }}>
          <rect width={38} height={18} rx={9} className="new-badge-bg" />
          <text x={19} y={13} textAnchor="middle" className="new-badge-text">
            NEW
          </text>
        </g>
      )}
    </g>
  )
}
