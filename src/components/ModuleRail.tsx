import { EXERCISES, exerciseStatus, type ExerciseStatus } from '../exercises/registry'
import { CheckIcon, CircleIcon, DotIcon, LockIcon } from './Icons'

// ---------------------------------------------------------------------------
// Module rail (left) — a vertical skill-tree of the exercises in chain order,
// joined by thin connector lines. Each item shows a status glyph and label.
// An exercise unlocks when its prerequisite is complete. Clicking an available
// or complete exercise opens its workspace.
// ---------------------------------------------------------------------------

interface ModuleRailProps {
  completed: string[]
  openId: string | null
  onOpen: (id: string) => void
}

function Glyph({ status }: { status: ExerciseStatus }) {
  switch (status) {
    case 'complete':
      return <CheckIcon size={13} />
    case 'inProgress':
      return <DotIcon size={11} />
    case 'available':
      return <CircleIcon size={13} />
    case 'locked':
      return <LockIcon size={12} />
  }
}

export function ModuleRail({ completed, openId, onOpen }: ModuleRailProps) {
  return (
    <nav className="rail">
      <div className="rail-title">Module</div>
      <ol className="rail-list">
        {EXERCISES.map((ex) => {
          const status = exerciseStatus(ex, completed, openId)
          const clickable = status !== 'locked'
          return (
            <li key={ex.id} className={`rail-item rail-item--${status}`}>
              <button
                className="rail-btn"
                disabled={!clickable}
                onClick={() => clickable && onOpen(ex.id)}
                title={status === 'locked' ? `Unlocks after ${ex.prereq}` : ex.title}
              >
                <span className={`rail-glyph rail-glyph--${status}`}>
                  <Glyph status={status} />
                </span>
                <span className="rail-label">
                  <span className="rail-n">{ex.n}</span>
                  <span className="rail-name">{ex.short}</span>
                  {ex.stretch && <span className="rail-stretch">stretch</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="rail-foot">
        Threat model → Theory of change. Each exercise writes to the shared map.
      </div>
    </nav>
  )
}
