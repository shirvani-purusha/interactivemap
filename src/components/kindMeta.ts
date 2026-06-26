import type { LogicColumn, NodeKind } from '../types'

// Maps each node kind to its CSS-variable colour (the "node families" tokens from
// the brief) and a short chip label. Colours are referenced as var(--token) so
// the single source of truth stays in index.css.

interface KindMeta {
  color: string // css var reference
  label: string
  dashed?: boolean
}

export const KIND_META: Record<NodeKind, KindMeta> = {
  capability: { color: 'var(--capability)', label: 'Capability' },
  risk: { color: 'var(--risk)', label: 'Risk' },
  intervention: { color: 'var(--intervention)', label: 'Intervention' },
  logic: { color: 'var(--lm-header)', label: 'Logic' },
  evidence: { color: 'var(--evidence)', label: 'Evidence' },
  opObject: { color: 'var(--op)', label: 'Reg. object' },
  opThreshold: { color: 'var(--op)', label: 'Threshold' },
  opObligation: { color: 'var(--op)', label: 'Obligation' },
  verification: { color: 'var(--op)', label: 'Verification' },
  enforcement: { color: 'var(--op)', label: 'Enforcement' },
  assumption: { color: 'var(--assumption)', label: 'Assumption' },
  externalFactor: { color: 'var(--external)', label: 'External factor', dashed: true },
}

const LOGIC_CHIP: Record<LogicColumn, string> = {
  inputs: 'Input',
  outputs: 'Output',
  audience: 'Audience',
  short: 'Short-term',
  intermediate: 'Intermediate',
  long: 'Long-term',
}

export function chipLabel(kind: NodeKind, logicColumn?: LogicColumn): string {
  if (kind === 'logic' && logicColumn) return LOGIC_CHIP[logicColumn]
  return KIND_META[kind].label
}
