// ---------------------------------------------------------------------------
// Data model — implemented exactly as specified in the build brief (section 4).
// These types are designed to cover every node and edge the exercises produce.
// The map is the single through-line artifact: every exercise output is a typed
// mutation of this data, and nothing an exercise produces lives anywhere else.
// ---------------------------------------------------------------------------

export type NodeKind =
  | 'capability' // upstream precondition on the threat side
  | 'risk' // the catastrophic outcome; exactly one; the pivot of the map
  | 'intervention' // the action the theory of change is built around; one
  | 'logic' // a single logic-model cell (carries logicColumn)
  | 'evidence' // attaches to a target node via evidenceTargetId
  | 'opObject' // regulated object
  | 'opThreshold' // threshold that triggers obligations
  | 'opObligation' // obligated actor + what they must do
  | 'verification' // how compliance is observed
  | 'enforcement' // what makes a violator stop
  | 'assumption' // internal / testable (renders in the logic-model bottom band)
  | 'externalFactor' // external / undefined (renders in the bottom band)

export type LogicColumn =
  | 'inputs' // "What do we need?"  -> resources, people
  | 'outputs' // "What do we do?"    -> activities
  | 'audience' // "Who do we reach?"  -> new audience, collaborators
  | 'short' // short-term outcome  -> knowledge increased
  | 'intermediate' // intermediate outcome-> behavior changed, decisions made
  | 'long' // long-term outcome   -> conditions changed

export type Taxonomy = 'misuse' | 'misalignment' | 'structural' | 'organizational'

export interface Weakness {
  id: string
  text: string
  rank?: number // optional ordering
  isKiller?: boolean // the single weakness that sinks it (max one true)
}

export interface MapNode {
  id: string
  kind: NodeKind
  title: string // short label shown on the node
  body?: string // longer description, shown in the inspector
  createdByExerciseId: string // provenance
  isNew: boolean // true until the next exercise begins -> drives blue render

  // threat side
  taxonomyPrimary?: Taxonomy
  taxonomySecondary?: Taxonomy

  // logic model
  logicColumn?: LogicColumn

  // evidence
  evidenceTargetId?: string // id of the risk or intervention this evidence hangs off
  proxyQuality?: 'direct' | 'proxy' | 'weak-proxy'
  confidence?: number // 0..1
  failureMode?: string // how this evidence could mislead
  disconfirming?: boolean // would this observation count against the claim?

  // redteam results that attach to a node
  weaknesses?: Weakness[] // for risk and intervention
  loadBearing?: 'technical' | 'institutional' // for assumption nodes

  // optional manual position; if absent, the layout function computes it
  x?: number
  y?: number
}

export interface MapEdge {
  id: string
  from: string // node id
  to: string // node id
  mechanism?: string // verb-phrase label at the edge midpoint, e.g. "lowers the cost of"
  isEssentialStep?: boolean // the link that, if blocked, breaks the pathway
  isBottleneck?: boolean // chosen leverage point
  loadBearingScore?: number // 0..1 from the bottleneck finder
  actionableScore?: number // 0..1
  createdByExerciseId: string
  isNew: boolean
}

export interface MapState {
  nodes: MapNode[]
  edges: MapEdge[]
  completedExercises: string[] // ids, in completion order
  sessionStep: number // increments each time an exercise completes
}

// UI selection — not part of the persisted map, lives in component state.
export type Selection =
  | { type: 'node'; id: string }
  | { type: 'edge'; id: string }
  | null
