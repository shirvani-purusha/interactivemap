import { useEffect, type ReactNode } from 'react'
import { CloseIcon } from '../components/Icons'
import { MiniMap } from '../components/MiniMap'
import { EXERCISE_BY_ID } from './registry'

// ---------------------------------------------------------------------------
// The workspace chrome: a centered overlay over the dimmed canvas, with a live
// map peek at the edge so the learner sees the write land when they finish.
// On completion the exercise closes the overlay and its new elements pulse blue
// on the full canvas.
// ---------------------------------------------------------------------------

interface ExerciseOverlayProps {
  exerciseId: string
  onClose: () => void
  children: ReactNode
}

export function ExerciseOverlay({ exerciseId, onClose, children }: ExerciseOverlayProps) {
  const def = EXERCISE_BY_ID[exerciseId]

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="overlay-backdrop">
      <div className="overlay" role="dialog" aria-modal="true">
        <header className="overlay-head">
          <div className="overlay-head-title">
            <span className="overlay-n">Exercise {def?.n}</span>
            <span className="overlay-title">{def?.title}</span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close exercise">
            <CloseIcon />
          </button>
        </header>

        <div className="overlay-grid">
          <div className="overlay-main">{children}</div>
          <aside className="overlay-peek">
            <div className="peek-title">Your map</div>
            <MiniMap />
            <div className="peek-note">
              Everything you produce here lands on this shared map — in blue, when you finish.
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
