import type { LayoutResult } from '../layout/layout'

// ---------------------------------------------------------------------------
// The logic-model grid + the two bottom bands, matching the source diagram:
//   - a top row of green group bands (Inputs / Outputs / Outcome)
//   - a second row naming the six columns
//   - the cell area where `logic` nodes land
//   - below: Assumptions (internal/testable) and External Factors (external/
//     undefined) as two full-width green bands
//
// This is structure only — it renders even when empty so the learner can see
// where things will land. The logic nodes themselves are drawn as NodeCards.
// ---------------------------------------------------------------------------

interface LogicGridProps {
  grid: LayoutResult['grid']
  bands: LayoutResult['bands']
}

export function LogicGrid({ grid, bands }: LogicGridProps) {
  const { x, top, width, headerH, subHeaderH, cellsTop, cellsH, columns, groups } = grid
  const subTop = top + headerH
  const cellBottom = cellsTop + cellsH

  return (
    <g className="logic-grid">
      {/* Title above the grid */}
      <text x={x} y={top - 14} className="lm-section-title">
        Logic model — Theory of Change
      </text>

      {/* Cell area background */}
      <rect x={x} y={cellsTop} width={width} height={cellsH} className="lm-cell-area" />

      {/* Column cells (alternating green tints) + separators */}
      {columns.map((c, i) => (
        <g key={c.key}>
          <rect
            x={c.x}
            y={cellsTop}
            width={c.w}
            height={cellsH}
            className={i % 2 === 0 ? 'lm-cell' : 'lm-cell-alt'}
          />
        </g>
      ))}

      {/* Group band row (Inputs / Outputs / Outcome) */}
      {groups.map((g) => (
        <g key={g.label}>
          <rect x={g.x} y={top} width={g.w} height={headerH} className="lm-group-header" />
          <text x={g.x + g.w / 2} y={top + headerH / 2 + 5} textAnchor="middle" className="lm-group-text">
            {g.label}
          </text>
        </g>
      ))}

      {/* Column-name row */}
      {columns.map((c) => (
        <g key={c.key + '-h'}>
          <rect x={c.x} y={subTop} width={c.w} height={subHeaderH} className="lm-col-header" />
          <text
            x={c.x + c.w / 2}
            y={subTop + subHeaderH / 2 + 4}
            textAnchor="middle"
            className="lm-col-text"
          >
            {c.header}
          </text>
        </g>
      ))}

      {/* Grid frame */}
      <rect x={x} y={top} width={width} height={cellBottom - top} className="lm-frame" />
      {columns.slice(1).map((c) => (
        <line key={c.key + '-sep'} x1={c.x} y1={top} x2={c.x} y2={cellBottom} className="lm-sep" />
      ))}
      <line x1={x} y1={subTop} x2={x + width} y2={subTop} className="lm-sep" />
      <line x1={x} y1={cellsTop} x2={x + width} y2={cellsTop} className="lm-sep" />

      {/* Bottom bands */}
      <g>
        <rect
          x={bands.assumptions.x}
          y={bands.top}
          width={bands.assumptions.w}
          height={bands.h}
          className="lm-band lm-band--assumptions"
        />
        <text x={bands.assumptions.x + 14} y={bands.top + 22} className="lm-band-title">
          Assumptions · internal / testable
        </text>

        <rect
          x={bands.external.x}
          y={bands.top}
          width={bands.external.w}
          height={bands.h}
          className="lm-band lm-band--external"
        />
        <text x={bands.external.x + 14} y={bands.top + 22} className="lm-band-title">
          External factors · external / undefined
        </text>
      </g>
    </g>
  )
}
