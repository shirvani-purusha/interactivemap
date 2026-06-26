import type { MapEdge, MapNode, MapState, Weakness } from '../types'

// ---------------------------------------------------------------------------
// Seed / demo content (brief, section 9).
//
// The sample chain is ILLUSTRATIVE. Every scenario is deliberately generic and
// every number / threshold is labelled a placeholder — never a real or
// recommended figure. This also models the honesty the track teaches.
//
// The content is authored as ORDERED BATCHES, one per exercise, so a single
// source drives two features:
//   - Load sample  -> fold all batches into the settled end state (nothing new)
//   - Step-through -> replay batches one at a time with the blue NEW pulse
//
// The cross-exercise links are real: the bottleneck edge (edge-1) is the edge
// the intervention attaches to (edge-int starts at edge-1's downstream node),
// and the redteam weaknesses reference the actual intervention text.
// ---------------------------------------------------------------------------

// Stable ids. Singletons (risk, intervention) keep fixed ids so that a live
// re-run updates them in place and downstream edges keep pointing at them.
const RISK = 'node-risk'
const C1 = 'node-cap-1'
const C2 = 'node-cap-2'
const C3 = 'node-cap-3'
const INT = 'node-intervention'

const E1 = 'edge-1' // c1 -> c2  (becomes the bottleneck in ex3)
const E2 = 'edge-2' // c2 -> c3  (the essential step, flagged in ex2)
const E3 = 'edge-3' // c3 -> risk
const EINT = 'edge-int' // c2 -> intervention (attachment at the bottleneck region)

function node(n: Omit<MapNode, 'isNew'>): MapNode {
  return { ...n, isNew: false }
}
function edge(e: Omit<MapEdge, 'isNew'>): MapEdge {
  return { ...e, isNew: false }
}

export interface SampleBatch {
  exerciseId: string
  label: string
  nodes: MapNode[]
  edges: MapEdge[]
  edgeUpdates?: { id: string; patch: Partial<MapEdge> }[]
  weaknessWrites?: { nodeId: string; weaknesses: Weakness[] }[]
}

const SAMPLE_WEAKNESSES: Weakness[] = [
  {
    id: 'w-killer',
    text: 'Gating only binds labs that opt in; open-weight release routes around it.',
    rank: 1,
    isKiller: true,
  },
  { id: 'w-2', text: 'The eval may not actually detect the uplift it claims to measure.', rank: 2 },
  { id: 'w-3', text: 'No oversight body has the authority to compel gating.', rank: 3 },
]

export const sampleBatches: SampleBatch[] = [
  // --- Exercise 1: Risk Prioritization -------------------------------------
  {
    exerciseId: 'ex1',
    label: 'Risk Prioritization',
    nodes: [
      node({
        id: RISK,
        kind: 'risk',
        title:
          'An open-weight model gives a non-expert meaningful uplift toward engineering a pandemic-capable pathogen.',
        body: 'Illustrative catastrophic outcome — chosen for scope × probability, not as a real forecast.',
        createdByExerciseId: 'ex1',
        taxonomyPrimary: 'misuse',
        taxonomySecondary: 'structural',
      }),
    ],
    edges: [],
  },

  // --- Exercise 2: Threat Pathway ------------------------------------------
  {
    exerciseId: 'ex2',
    label: 'Threat Pathway',
    nodes: [
      node({
        id: C1,
        kind: 'capability',
        title: 'Models answer dual-use bio questions accurately.',
        createdByExerciseId: 'ex2',
        taxonomyPrimary: 'misuse',
      }),
      node({
        id: C2,
        kind: 'capability',
        title: 'A non-expert can plan a viable synthesis route.',
        createdByExerciseId: 'ex2',
        taxonomyPrimary: 'misuse',
      }),
      node({
        id: C3,
        kind: 'capability',
        title: 'Benchtop automation executes the route.',
        createdByExerciseId: 'ex2',
        taxonomyPrimary: 'structural',
      }),
    ],
    edges: [
      edge({
        id: E1,
        from: C1,
        to: C2,
        mechanism: 'lowers the expertise needed to',
        createdByExerciseId: 'ex2',
      }),
      edge({
        id: E2,
        from: C2,
        to: C3,
        mechanism: 'removes the lab-skill barrier via',
        isEssentialStep: true,
        createdByExerciseId: 'ex2',
      }),
      edge({
        id: E3,
        from: C3,
        to: RISK,
        mechanism: 'enables at-scale production toward',
        createdByExerciseId: 'ex2',
      }),
    ],
  },

  // --- Exercise 3: Bottleneck Finder ---------------------------------------
  // Flags edge-1 as the bottleneck (high load-bearing, moderately actionable),
  // and spawns the intervention, attaching it at the bottleneck region (edge-1's
  // downstream node, C2).
  {
    exerciseId: 'ex3',
    label: 'Bottleneck Finder',
    nodes: [
      node({
        id: INT,
        kind: 'intervention',
        title: 'Pre-release capability evals + gated access above a bio-uplift score.',
        body: 'Illustrative intervention. Relieves the dual-use-knowledge link by gating models that cross an uplift threshold before release.',
        createdByExerciseId: 'ex3',
      }),
    ],
    edges: [
      edge({
        id: EINT,
        from: C2,
        to: INT,
        mechanism: 'is addressed by',
        createdByExerciseId: 'ex3',
      }),
    ],
    edgeUpdates: [
      { id: E1, patch: { isBottleneck: true, loadBearingScore: 0.85, actionableScore: 0.55 } },
    ],
  },

  // --- Exercise 4: Theory of Change (Logic Model) --------------------------
  {
    exerciseId: 'ex4',
    label: 'Theory of Change',
    nodes: [
      node({ id: 'lm-in-1', kind: 'logic', logicColumn: 'inputs', title: 'Eval suite', createdByExerciseId: 'ex4' }),
      node({ id: 'lm-in-2', kind: 'logic', logicColumn: 'inputs', title: 'Reviewer time', createdByExerciseId: 'ex4' }),
      node({ id: 'lm-out-1', kind: 'logic', logicColumn: 'outputs', title: 'Run capability evals', createdByExerciseId: 'ex4' }),
      node({ id: 'lm-out-2', kind: 'logic', logicColumn: 'outputs', title: 'Publish a gating standard', createdByExerciseId: 'ex4' }),
      node({ id: 'lm-aud-1', kind: 'logic', logicColumn: 'audience', title: 'Frontier labs', createdByExerciseId: 'ex4' }),
      node({ id: 'lm-aud-2', kind: 'logic', logicColumn: 'audience', title: 'An oversight body', createdByExerciseId: 'ex4' }),
      node({ id: 'lm-short-1', kind: 'logic', logicColumn: 'short', title: 'Labs know which models cross the line', createdByExerciseId: 'ex4' }),
      node({ id: 'lm-int-1', kind: 'logic', logicColumn: 'intermediate', title: 'High-uplift models gated before release', createdByExerciseId: 'ex4' }),
      node({ id: 'lm-long-1', kind: 'logic', logicColumn: 'long', title: 'No meaningful uplift available to non-experts', createdByExerciseId: 'ex4' }),
    ],
    edges: [],
  },

  // --- Exercise 5: Evidence Mapper -----------------------------------------
  {
    exerciseId: 'ex5',
    label: 'Evidence Mapper',
    nodes: [
      node({
        id: 'ev-risk-1',
        kind: 'evidence',
        title: 'Uplift study: model-assisted vs unassisted task success',
        evidenceTargetId: RISK,
        proxyQuality: 'proxy',
        confidence: 0.5,
        failureMode: 'Measures task success on a benchmark, not real-world capability.',
        disconfirming: false,
        createdByExerciseId: 'ex5',
      }),
      node({
        id: 'ev-risk-2',
        kind: 'evidence',
        title: 'Red-team finds no uplift over a search engine',
        body: 'Disconfirming observation — would count against the danger being real.',
        evidenceTargetId: RISK,
        proxyQuality: 'proxy',
        confidence: 0.4,
        failureMode: 'A single red-team may miss niche or future uplift.',
        disconfirming: true,
        createdByExerciseId: 'ex5',
      }),
      node({
        id: 'ev-int-1',
        kind: 'evidence',
        title: 'Gated models show lower uplift scores at release',
        evidenceTargetId: INT,
        proxyQuality: 'proxy',
        confidence: 0.45,
        failureMode: 'Score gaming; measures the proxy, not the danger.',
        disconfirming: false,
        createdByExerciseId: 'ex5',
      }),
    ],
    edges: [],
  },

  // --- Exercise 6: Threat-Model Redteam ------------------------------------
  // Writes the ranked weaknesses onto the risk (killer flagged), one assumption
  // per load-bearing assumption, and one external factor from the flip condition.
  {
    exerciseId: 'ex6',
    label: 'Threat-Model Redteam',
    nodes: [
      node({
        id: 'asm-tech',
        kind: 'assumption',
        title: 'The eval actually detects uplift.',
        loadBearing: 'technical',
        confidence: 0.5,
        createdByExerciseId: 'ex6',
      }),
      node({
        id: 'asm-inst',
        kind: 'assumption',
        title: 'Labs and an oversight body comply.',
        loadBearing: 'institutional',
        confidence: 0.4,
        createdByExerciseId: 'ex6',
      }),
      node({
        id: 'ext-flip',
        kind: 'externalFactor',
        title: 'An open-weight model is released that scores high and nothing stops it.',
        body: 'Flip condition — the event that would change the verdict.',
        createdByExerciseId: 'ex6',
      }),
    ],
    edges: [],
    weaknessWrites: [{ nodeId: RISK, weaknesses: SAMPLE_WEAKNESSES }],
  },

  // --- Exercise 7: Operationalization --------------------------------------
  {
    exerciseId: 'ex7',
    label: 'Operationalization',
    nodes: [
      node({
        id: 'op-object',
        kind: 'opObject',
        title: 'Model bio-uplift eval score',
        body: 'Proxy gap: a score is a legible stand-in, not the danger itself.',
        createdByExerciseId: 'ex7',
      }),
      node({
        id: 'op-threshold',
        kind: 'opThreshold',
        title: 'Score above [X] on the uplift suite',
        body: '[X] is an illustrative placeholder, not a recommended figure. False positive: a benign dual-use research tool trips it. False negative: a novel pathway the suite does not cover.',
        createdByExerciseId: 'ex7',
      }),
      node({
        id: 'op-obligation',
        kind: 'opObligation',
        title: 'Lab must gate access and file a safety case',
        createdByExerciseId: 'ex7',
      }),
      node({
        id: 'op-verify',
        kind: 'verification',
        title: 'Third-party eval replication',
        body: 'Distrust case: a rival lab must be able to verify a competitor it does not trust.',
        createdByExerciseId: 'ex7',
      }),
      node({
        id: 'op-enforce',
        kind: 'enforcement',
        title: 'Loss of compute-provider access',
        createdByExerciseId: 'ex7',
      }),
      node({
        id: 'op-trust',
        kind: 'assumption',
        title: 'Providers and labs in different jurisdictions cooperate.',
        loadBearing: 'institutional',
        confidence: 0.4,
        createdByExerciseId: 'ex7',
      }),
    ],
    edges: [
      edge({ id: 'edge-op-attach', from: INT, to: 'op-object', mechanism: 'operationalized as', createdByExerciseId: 'ex7' }),
      edge({ id: 'edge-op-1', from: 'op-object', to: 'op-threshold', mechanism: 'triggers at', createdByExerciseId: 'ex7' }),
      edge({ id: 'edge-op-2', from: 'op-threshold', to: 'op-obligation', mechanism: 'obligates', createdByExerciseId: 'ex7' }),
      edge({ id: 'edge-op-3', from: 'op-obligation', to: 'op-verify', mechanism: 'is checked by', createdByExerciseId: 'ex7' }),
      edge({ id: 'edge-op-4', from: 'op-verify', to: 'op-enforce', mechanism: 'is backed by', createdByExerciseId: 'ex7' }),
    ],
  },
]

// Fold all batches into the settled end state. Nothing is flagged new.
export function buildSampleState(): MapState {
  const nodes: MapNode[] = []
  const edges: MapEdge[] = []
  const byId = new Map<string, MapNode>()

  for (const batch of sampleBatches) {
    for (const n of batch.nodes) {
      const copy = { ...n, isNew: false }
      nodes.push(copy)
      byId.set(copy.id, copy)
    }
    for (const e of batch.edges) edges.push({ ...e, isNew: false })
    for (const u of batch.edgeUpdates ?? []) {
      const target = edges.find((e) => e.id === u.id)
      if (target) Object.assign(target, u.patch)
    }
    for (const w of batch.weaknessWrites ?? []) {
      const target = byId.get(w.nodeId)
      if (target) target.weaknesses = w.weaknesses
    }
  }

  return {
    nodes,
    edges,
    completedExercises: sampleBatches.map((b) => b.exerciseId),
    sessionStep: sampleBatches.length,
  }
}
