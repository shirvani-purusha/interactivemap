import type { MapEdge } from '../types'
import type { Point } from '../layout/layout'
import { NODE_H, NODE_W } from '../layout/layout'
import { StarIcon } from './Icons'

// ---------------------------------------------------------------------------
// Edges: a directed arrow with the mechanism label on a pill at the midpoint.
// The essential-step edge carries a small star; the bottleneck edge is thicker
// with a gold glow. New edges render blue (the load-bearing NEW treatment).
// ---------------------------------------------------------------------------

const HALF_W = NODE_W / 2
const HALF_H = NODE_H / 2

// Intersect the segment from `center` toward `toward` with the node's box edge,
// so the arrow touches the card border rather than its center.
function clipToBox(center: Point, toward: Point): Point {
  const dx = toward.x - center.x
  const dy = toward.y - center.y
  if (dx === 0 && dy === 0) return center
  const scaleX = dx !== 0 ? HALF_W / Math.abs(dx) : Infinity
  const scaleY = dy !== 0 ? HALF_H / Math.abs(dy) : Infinity
  const scale = Math.min(scaleX, scaleY)
  return { x: center.x + dx * scale, y: center.y + dy * scale }
}

interface EdgeGeom {
  d: string
  mid: Point
  color: string
}

function edgeGeometry(from: Point, to: Point, pronounced: boolean): EdgeGeom {
  const p0 = clipToBox(from, to)
  const p2 = clipToBox(to, from)
  const dx = p2.x - p0.x
  const dy = p2.y - p0.y
  const dist = Math.hypot(dx, dy) || 1
  // Bow along the perpendicular. normal = (dy, -dx)/dist points "up" for a
  // left-to-right edge, giving a consistent editorial arc. Long / cross-map
  // edges bow hard to clear nodes; adjacent-stage links get a whisper.
  const mag = pronounced ? Math.min(0.26 * dist + 30, 150) : Math.min(dist * 0.06, 16)
  const nx = dy / dist
  const ny = -dx / dist
  const ctrl = { x: (p0.x + p2.x) / 2 + nx * mag, y: (p0.y + p2.y) / 2 + ny * mag }
  const d = `M ${p0.x} ${p0.y} Q ${ctrl.x} ${ctrl.y} ${p2.x} ${p2.y}`
  // Quadratic midpoint at t=0.5.
  const mid = {
    x: 0.25 * p0.x + 0.5 * ctrl.x + 0.25 * p2.x,
    y: 0.25 * p0.y + 0.5 * ctrl.y + 0.25 * p2.y,
  }
  return { d, mid, color: '' }
}

interface EdgeLayerProps {
  edges: MapEdge[]
  positions: Record<string, Point>
  selectedId: string | null
  onSelect: (id: string) => void
}

export function EdgeLayer({ edges, positions, selectedId, onSelect }: EdgeLayerProps) {
  return (
    <g>
      {edges.map((edge) => {
        const from = positions[edge.from]
        const to = positions[edge.to]
        if (!from || !to) return null

        const pronounced =
          Math.abs(to.x - from.x) > 1.5 * 244 || Math.abs(to.y - from.y) > 200
        const { d, mid } = edgeGeometry(from, to, pronounced)

        const isSelected = selectedId === edge.id
        const color = edge.isNew
          ? 'var(--blue-new)'
          : edge.isBottleneck
            ? 'var(--ink)'
            : 'var(--edge)'
        const width = edge.isBottleneck ? 3.2 : edge.isNew ? 2.4 : 1.8

        const label = edge.mechanism ?? ''
        const pillW = Math.max(34, label.length * 6.0 + 18)
        const pillH = 22

        return (
          <g key={edge.id} className="edge-group" onPointerDown={(e) => e.stopPropagation()}>
            {/* Bottleneck gold glow underlay */}
            {edge.isBottleneck && (
              <path d={d} className="edge-bottleneck-glow" fill="none" />
            )}
            {/* Wide transparent hit area for easy selection */}
            <path
              d={d}
              fill="none"
              stroke="transparent"
              strokeWidth={18}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelect(edge.id)}
            />
            {/* Visible edge */}
            <path
              d={d}
              fill="none"
              stroke={color}
              strokeWidth={isSelected ? width + 1.4 : width}
              markerEnd="url(#arrow)"
              strokeDasharray={edge.isNew ? '0' : '0'}
              style={{ transition: 'stroke-width 120ms ease' }}
            />

            {/* Mechanism label pill */}
            {label && (
              <g
                transform={`translate(${mid.x - pillW / 2}, ${mid.y - pillH / 2})`}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelect(edge.id)}
              >
                <rect
                  width={pillW}
                  height={pillH}
                  rx={11}
                  className={
                    'edge-pill' +
                    (edge.isNew ? ' edge-pill--new' : '') +
                    (edge.isBottleneck ? ' edge-pill--bottleneck' : '') +
                    (isSelected ? ' edge-pill--selected' : '')
                  }
                />
                <text x={pillW / 2} y={pillH / 2 + 4} textAnchor="middle" className="edge-pill-text">
                  {label}
                </text>
              </g>
            )}

            {/* Essential-step star marker */}
            {edge.isEssentialStep && (
              <g transform={`translate(${mid.x + pillW / 2 + 4}, ${mid.y - 7})`} className="edge-star">
                <title>Essential step — if blocked, the pathway breaks</title>
                <StarIcon size={14} />
              </g>
            )}
          </g>
        )
      })}
    </g>
  )
}
