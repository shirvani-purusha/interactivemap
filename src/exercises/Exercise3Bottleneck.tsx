import { useState } from 'react'
import { useMapStore } from '../store/MapContext'
import { PlotPlane } from '../components/PlotPlane'
import { CompletedPanel, ExerciseFooter, ExerciseIntro, ExerciseScroll, Note } from './shared'

// ---------------------------------------------------------------------------
// Exercise 3 — Bottleneck Finder. Score the pathway's edges on how actionable
// (x) and how load-bearing (y) each is; the top-right is the natural leverage
// point. Teach that the most fragile link and the best leverage point are often
// different edges.
//
// Map write: set isBottleneck + the two scores on the chosen edge(s); create the
// single intervention node and attach it at the bottleneck region (an edge from
// the bottleneck's downstream node into the intervention). The intervention's
// attachment point IS the bottleneck edge — a real cross-exercise link.
//
// Check is STRUCTURAL: it compares the chosen bottleneck edge id to the edge
// flagged essential in Exercise 2.
// ---------------------------------------------------------------------------

export function Exercise3Bottleneck({ onClose }: { onClose: () => void }) {
  const { state, actions } = useMapStore()
  const completed = state.completedExercises.includes('ex3')

  // Threat-side edges = edges whose endpoints are capability/risk nodes.
  const kindOf = (id: string) => state.nodes.find((n) => n.id === id)?.kind
  const edges = state.edges.filter(
    (e) =>
      ['capability', 'risk'].includes(kindOf(e.from) ?? '') &&
      ['capability', 'risk'].includes(kindOf(e.to) ?? ''),
  )

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [selected, setSelected] = useState<string[]>([])
  const [idea, setIdea] = useState('')

  if (completed) {
    return (
      <CompletedPanel onClose={onClose}>
        The bottleneck is flagged (gold) and the intervention hangs off it. Edit the intervention
        text by clicking it on the canvas. Next, build its logic model in Exercise 4.
      </CompletedPanel>
    )
  }

  if (edges.length === 0) {
    return (
      <CompletedPanel onClose={onClose}>
        No pathway edges yet — complete Exercise 2 first.
      </CompletedPanel>
    )
  }

  const allPlaced = Object.keys(positions).length === edges.length
  const titleFor = (e: (typeof edges)[number]) => {
    const f = state.nodes.find((n) => n.id === e.from)?.title ?? '?'
    const t = state.nodes.find((n) => n.id === e.to)?.title ?? '?'
    return `${f.slice(0, 16)} → ${t.slice(0, 16)}`
  }

  function toggle(id: string) {
    if (!allPlaced) return
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  }

  const essentialIds = edges.filter((e) => e.isEssentialStep).map((e) => e.id)
  const overlapsEssential = selected.some((id) => essentialIds.includes(id))
  const canFinish = selected.length >= 1 && idea.trim().length > 0 && allPlaced

  function finish() {
    if (!canFinish) return
    for (const id of selected) {
      const p = positions[id]
      actions.updateEdge(id, {
        isBottleneck: true,
        loadBearingScore: p?.y ?? 0.5,
        actionableScore: p?.x ?? 0.5,
        isNew: true,
      })
    }
    // Attach the intervention at the bottleneck region: from the chosen edge's
    // downstream node into the new intervention node.
    const primary = state.edges.find((e) => e.id === selected[0])
    const attachFrom = primary?.to ?? state.nodes.find((n) => n.kind === 'risk')?.id

    actions.addNode({
      id: 'node-intervention', // stable id
      kind: 'intervention',
      title: idea.trim(),
      body: 'Intervention built on the bottleneck identified in the Bottleneck Finder.',
      createdByExerciseId: 'ex3',
      isNew: true,
    })
    if (attachFrom) {
      actions.addEdge({
        id: 'edge-int',
        from: attachFrom,
        to: 'node-intervention',
        mechanism: 'is addressed by',
        createdByExerciseId: 'ex3',
        isNew: true,
      })
    }
    actions.completeExercise('ex3')
    onClose()
  }

  return (
    <>
      <ExerciseScroll>
        <ExerciseIntro>
          Place each edge of your pathway by how <strong>actionable</strong> it is (x — could anyone
          intervene here?) and how <strong>load-bearing</strong> it is (y — does the path collapse
          without it?). The top-right edge is the natural bottleneck. Select it, then write a one-line
          intervention.
        </ExerciseIntro>

        <PlotPlane
          items={edges.map((e) => ({ id: e.id, label: e.mechanism?.slice(0, 18) || titleFor(e) }))}
          value={positions}
          onChange={setPositions}
          xAxis={{ low: 'no one can touch it', high: 'highly actionable' }}
          yAxis={{ low: 'path survives', high: 'path collapses' }}
          accent="var(--bottleneck-ink)"
          selectedIds={selected}
          onSelect={toggle}
        />

        {!allPlaced && (
          <Note tone="info">
            Place all {edges.length} edges to unlock selection ({Object.keys(positions).length}/
            {edges.length}).
          </Note>
        )}
        {allPlaced && selected.length === 0 && (
          <Note tone="info">Click one (or more) placed edges to mark the bottleneck.</Note>
        )}

        {overlapsEssential && (
          <Note tone="nudge">
            Your most load-bearing link and your leverage point are the same edge — that's possible,
            but check that it's actually actionable, since the most fragile link is often one nobody
            can touch.
          </Note>
        )}

        {selected.length > 0 && (
          <label className="field">
            <span className="field-label">One-line intervention — the action that relieves it</span>
            <textarea
              className="text-area"
              rows={2}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="The concrete action that relieves the bottleneck…"
            />
          </label>
        )}
      </ExerciseScroll>

      <ExerciseFooter>
        <button className="btn btn--ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn--primary" disabled={!canFinish} onClick={finish}>
          Flag bottleneck + add intervention →
        </button>
      </ExerciseFooter>
    </>
  )
}
