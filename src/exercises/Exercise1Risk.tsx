import { useState } from 'react'
import type { Taxonomy } from '../types'
import { useMapStore } from '../store/MapContext'
import { PlotPlane } from '../components/PlotPlane'
import { CompletedPanel, ExerciseFooter, ExerciseIntro, ExerciseScroll, Note } from './shared'

// ---------------------------------------------------------------------------
// Exercise 1 — Risk Prioritization. Pick the catastrophic risk the whole map
// will be built on, by reasoning about scale and likelihood rather than picking
// a favourite. Map write: the single `risk` node at the center stage.
//
// The "check" here is purely STRUCTURAL: it compares the chosen card's
// x*y (probability × scope) to the maximum placed — it is not a judgement of
// quality, just a nudge to justify a lower-ranked pick.
// ---------------------------------------------------------------------------

interface RiskCard {
  id: string
  label: string
  full: string
  taxonomy: Taxonomy
}

// Illustrative scenarios only — deliberately generic, not forecasts.
const CARDS: RiskCard[] = [
  {
    id: 'r-bio',
    label: 'Open-weight bio uplift',
    full: 'An open-weight model gives a non-expert meaningful uplift toward engineering a pandemic-capable pathogen.',
    taxonomy: 'misuse',
  },
  {
    id: 'r-control',
    label: 'Loss of oversight',
    full: 'Autonomous AI systems erode human oversight of critical infrastructure faster than operators can intervene.',
    taxonomy: 'misalignment',
  },
  {
    id: 'r-lockin',
    label: 'Authoritarian lock-in',
    full: 'AI-enabled mass surveillance entrenches a durable authoritarian lock-in.',
    taxonomy: 'structural',
  },
  {
    id: 'r-cyber',
    label: 'Cyber cascade',
    full: 'A model-designed cyberweapon cascades across interdependent financial systems.',
    taxonomy: 'misuse',
  },
  {
    id: 'r-epistemic',
    label: 'Epistemic collapse',
    full: 'Persuasion-optimized models collapse a shared epistemic baseline for collective decisions.',
    taxonomy: 'structural',
  },
  {
    id: 'r-accident',
    label: 'Lab accident',
    full: 'A lab accident releases an engineered self-replicating agent.',
    taxonomy: 'organizational',
  },
]

export function Exercise1Risk({ onClose }: { onClose: () => void }) {
  const { state, actions } = useMapStore()
  const completed = state.completedExercises.includes('ex1')

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [statement, setStatement] = useState('')

  if (completed) {
    return (
      <CompletedPanel onClose={onClose}>
        The risk node is placed at the pivot of the map. Edit its wording or taxonomy by clicking it
        on the canvas. Build the pathway into it in Exercise 2.
      </CompletedPanel>
    )
  }

  const allPlaced = Object.keys(positions).length === CARDS.length
  const chosen = selectedId ? CARDS.find((c) => c.id === selectedId) : null

  // Structural nudge: is the chosen card meaningfully below the top scope×prob?
  const scores = Object.entries(positions).map(([, p]) => p.x * p.y)
  const maxScore = scores.length ? Math.max(...scores) : 0
  const chosenScore = selectedId && positions[selectedId] ? positions[selectedId].x * positions[selectedId].y : 0
  const lowPick = !!chosen && maxScore > 0 && chosenScore < maxScore * 0.8

  const canFinish = !!chosen && statement.trim().length > 0

  function finish() {
    if (!chosen) return
    actions.addNode({
      id: 'node-risk', // stable id so downstream edges always resolve
      kind: 'risk',
      title: chosen.full,
      body: statement.trim(),
      taxonomyPrimary: chosen.taxonomy,
      createdByExerciseId: 'ex1',
      isNew: true,
    })
    actions.completeExercise('ex1')
    onClose()
  }

  return (
    <>
      <ExerciseScroll>
        <ExerciseIntro>
          Place each illustrative risk on the plane by <strong>probability</strong> (x) and{' '}
          <strong>scope of harm</strong> (y). Scope × probability rises toward the top-right. When
          all are placed, click the one you would build the whole map on.
        </ExerciseIntro>

        <PlotPlane
          items={CARDS.map((c) => ({ id: c.id, label: c.label }))}
          value={positions}
          onChange={setPositions}
          xAxis={{ low: 'low probability', high: 'high probability' }}
          yAxis={{ low: 'few affected', high: 'many affected' }}
          contour
          accent="var(--risk)"
          selectedIds={selectedId ? [selectedId] : []}
          onSelect={(id) => allPlaced && setSelectedId(id)}
        />

        {!allPlaced && (
          <Note tone="info">
            Place all {CARDS.length} cards to unlock selection ({Object.keys(positions).length}/
            {CARDS.length} placed).
          </Note>
        )}

        {allPlaced && !selectedId && (
          <Note tone="info">Now click the placed card you judge most important to build on.</Note>
        )}

        {chosen && (
          <div className="ex-panel">
            <div className="ex-chosen">
              <span className="ex-chosen-label">Building on</span>
              <span className="ex-chosen-text">{chosen.full}</span>
            </div>

            {lowPick && (
              <Note tone="nudge">
                You placed this lower than others on scope × probability. Say in one line why it's
                still the right one to build on.
              </Note>
            )}

            <label className="field">
              <span className="field-label">
                State the catastrophic outcome in one line (your own words)
              </span>
              <textarea
                className="text-area"
                rows={2}
                value={statement}
                onChange={(e) => setStatement(e.target.value)}
                placeholder="In one sentence, the bad thing that happens…"
              />
            </label>
          </div>
        )}
      </ExerciseScroll>

      <ExerciseFooter>
        <button className="btn btn--ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn--primary" disabled={!canFinish} onClick={finish}>
          Place risk node →
        </button>
      </ExerciseFooter>
    </>
  )
}
