import { LayersIcon, PlayIcon, ResetIcon } from './Icons'

// ---------------------------------------------------------------------------
// Top toolbar. Title on the left; on the right: Step-through (time-lapse replay
// of each exercise's writes with the blue pulse), Load sample chain (the
// complete illustrative map), and Reset (clears to empty, with a confirm).
// ---------------------------------------------------------------------------

interface ToolbarProps {
  onStepThrough: () => void
  onLoadSample: () => void
  onReset: () => void
  stepping: boolean
  stepLabel: string | null
}

export function Toolbar({ onStepThrough, onLoadSample, onReset, stepping, stepLabel }: ToolbarProps) {
  return (
    <header className="toolbar">
      <div className="toolbar-title">
        <span className="toolbar-mark">XLab Meta Track</span>
        <span className="toolbar-sub">Threat Model → Theory of Change</span>
      </div>

      <div className="toolbar-actions">
        {stepping && stepLabel && <span className="step-status">Replaying · {stepLabel}</span>}
        <button className="btn" onClick={onStepThrough} disabled={stepping}>
          <PlayIcon /> Step-through
        </button>
        <button className="btn" onClick={onLoadSample} disabled={stepping}>
          <LayersIcon /> Load sample chain
        </button>
        <button className="btn btn--danger" onClick={onReset} disabled={stepping}>
          <ResetIcon /> Reset
        </button>
      </div>
    </header>
  )
}
