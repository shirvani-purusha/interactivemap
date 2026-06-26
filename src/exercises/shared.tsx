import type { ReactNode } from 'react'
import { CheckIcon } from '../components/Icons'

// Shared workspace primitives so every exercise reads consistently.

export function ExerciseIntro({ children }: { children: ReactNode }) {
  return <p className="ex-intro">{children}</p>
}

export function ExerciseScroll({ children }: { children: ReactNode }) {
  return <div className="ex-scroll">{children}</div>
}

export function ExerciseFooter({ children }: { children: ReactNode }) {
  return <div className="ex-footer">{children}</div>
}

export function Note({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'nudge' | 'block'
  children: ReactNode
}) {
  return <div className={`note note--${tone}`}>{children}</div>
}

// Shown when a completed exercise is reopened. The workspace still opens (per the
// rail behaviour), but its outputs already live on the map and are edited there.
export function CompletedPanel({
  onClose,
  children,
  onRedo,
}: {
  onClose: () => void
  children?: ReactNode
  onRedo?: () => void
}) {
  return (
    <div className="completed-panel">
      <div className="completed-badge">
        <CheckIcon size={16} /> Completed
      </div>
      <p className="completed-text">
        {children ?? (
          <>
            This exercise is done and its outputs are on the shared map. Click any node or edge to
            edit it in the inspector, or use <strong>Reset</strong> to start the whole map over.
          </>
        )}
      </p>
      <div className="ex-footer">
        {onRedo && (
          <button className="btn btn--ghost" onClick={onRedo}>
            Redo this exercise
          </button>
        )}
        <button className="btn btn--primary" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}
