import { useRef, useState } from 'react'

// ---------------------------------------------------------------------------
// Reusable 2D plotting plane (brief: used by Exercise 1 to rank risks on
// scope × probability, and reused by Exercise 3 to score pathway edges on
// actionable × load-bearing). Drag a token onto the plane to place it; drag a
// placed token to move it; click a placed token to select it. Pointer events
// only — no drag-and-drop library.
// ---------------------------------------------------------------------------

export interface PlotItem {
  id: string
  label: string
  sub?: string
}

interface PlotPlaneProps {
  items: PlotItem[]
  value: Record<string, { x: number; y: number }>
  onChange: (v: Record<string, { x: number; y: number }>) => void
  xAxis: { low: string; high: string }
  yAxis: { low: string; high: string }
  contour?: boolean
  selectedIds?: string[]
  onSelect?: (id: string) => void
  accent?: string
  side?: number
}

interface DragRef {
  id: string | null
  startX: number
  startY: number
  moved: boolean
  fromTray: boolean
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))

export function PlotPlane({
  items,
  value,
  onChange,
  xAxis,
  yAxis,
  contour,
  selectedIds = [],
  onSelect,
  accent = 'var(--ink)',
  side = 410,
}: PlotPlaneProps) {
  const planeRef = useRef<HTMLDivElement>(null)
  const drag = useRef<DragRef>({ id: null, startX: 0, startY: 0, moved: false, fromTray: false })
  // A floating ghost shown while dragging an as-yet-unplaced (tray) token. We
  // defer actually placing it until pointer-up, so the captured tray element
  // stays mounted through the whole gesture (re-parenting it mid-drag would drop
  // the pointer capture and stall the drag).
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null)

  const placed = items.filter((it) => value[it.id])
  const tray = items.filter((it) => !value[it.id])

  function pointFromEvent(clientX: number, clientY: number) {
    const rect = planeRef.current!.getBoundingClientRect()
    const nx = clamp01((clientX - rect.left) / rect.width)
    const ny = clamp01(1 - (clientY - rect.top) / rect.height)
    const inside =
      clientX >= rect.left - 24 &&
      clientX <= rect.right + 24 &&
      clientY >= rect.top - 24 &&
      clientY <= rect.bottom + 24
    return { nx, ny, inside }
  }

  function onPointerDown(e: React.PointerEvent, id: string) {
    e.stopPropagation()
    drag.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      fromTray: !value[id],
    }
    try {
      ;(e.target as Element).setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current
    if (!d.id) return
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 4) d.moved = true
    if (!d.moved) return
    if (d.fromTray) {
      // Just follow the pointer with a ghost; placement happens on release.
      setGhost({ id: d.id, x: e.clientX, y: e.clientY })
    } else {
      // Already placed — its element stays mounted, so move it live.
      const { nx, ny } = pointFromEvent(e.clientX, e.clientY)
      onChange({ ...value, [d.id]: { x: nx, y: ny } })
    }
  }

  function onPointerUp(e: React.PointerEvent, id: string) {
    const d = drag.current
    try {
      ;(e.target as Element).releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    if (d.moved && d.fromTray) {
      const { nx, ny, inside } = pointFromEvent(e.clientX, e.clientY)
      if (inside) onChange({ ...value, [id]: { x: nx, y: ny } })
    } else if (!d.moved && value[id] && onSelect) {
      onSelect(id)
    }
    setGhost(null)
    drag.current = { id: null, startX: 0, startY: 0, moved: false, fromTray: false }
  }

  return (
    <div className="plot">
      <div className="plot-area-row">
        <div className="plot-yaxis">
          <span className="plot-axis-hi">{yAxis.high}</span>
          <span className="plot-axis-name">↑</span>
          <span className="plot-axis-lo">{yAxis.low}</span>
        </div>

        <div className="plot-plane" ref={planeRef} style={{ width: side, height: side }}>
          {/* gridlines */}
          <svg className="plot-grid" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line x1="50" y1="0" x2="50" y2="100" />
            <line x1="0" y1="50" x2="100" y2="50" />
            {contour && (
              <g className="plot-contour">
                <path d="M0,100 Q60,60 100,0" />
                <path d="M0,100 Q75,75 100,30" />
                <path d="M20,100 Q80,80 100,55" />
              </g>
            )}
          </svg>
          {contour && <span className="plot-contour-label">higher priority →</span>}

          {placed.map((it) => {
            const p = value[it.id]
            const sel = selectedIds.includes(it.id)
            return (
              <div
                key={it.id}
                className={'plot-token plot-token--placed' + (sel ? ' plot-token--sel' : '')}
                style={{
                  left: `${p.x * 100}%`,
                  top: `${(1 - p.y) * 100}%`,
                  borderColor: accent,
                  boxShadow: sel ? `0 0 0 2px ${accent}` : undefined,
                }}
                onPointerDown={(e) => onPointerDown(e, it.id)}
                onPointerMove={onPointerMove}
                onPointerUp={(e) => onPointerUp(e, it.id)}
              >
                {it.label}
              </div>
            )
          })}
        </div>
      </div>

      <div className="plot-xaxis" style={{ width: side, marginLeft: 46 }}>
        <span>{xAxis.low}</span>
        <span className="plot-axis-name">→</span>
        <span>{xAxis.high}</span>
      </div>

      {tray.length > 0 && (
        <div className="plot-tray">
          <span className="plot-tray-label">Drag onto the plane:</span>
          {tray.map((it) => (
            <div
              key={it.id}
              className="plot-token plot-token--tray"
              onPointerDown={(e) => onPointerDown(e, it.id)}
              onPointerMove={onPointerMove}
              onPointerUp={(e) => onPointerUp(e, it.id)}
            >
              {it.label}
            </div>
          ))}
        </div>
      )}

      {ghost && (
        <div className="plot-ghost" style={{ left: ghost.x + 12, top: ghost.y + 8 }}>
          {items.find((it) => it.id === ghost.id)?.label}
        </div>
      )}
    </div>
  )
}
