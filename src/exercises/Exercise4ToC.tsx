import { useState } from 'react'
import type { LogicColumn } from '../types'
import { useMapStore } from '../store/MapContext'
import { uid } from '../util/id'
import { LOGIC_COLUMNS } from '../layout/layout'
import { CompletedPanel, ExerciseFooter, ExerciseIntro, ExerciseScroll, Note } from './shared'

// ---------------------------------------------------------------------------
// Exercise 4 — Theory of Change (Logic Model). Fill the grid cells; each filled
// cell becomes a `logic` node. Keep outputs (things you make) distinct from
// outcomes (changes in the world).
//
// The output-vs-outcome validator is an HONEST HEURISTIC, not understanding-
// detection: it checks a small keyword list of output-like nouns against the
// three outcome columns and nudges. It does not judge quality.
// ---------------------------------------------------------------------------

const OUTPUT_WORDS = [
  'paper',
  'report',
  'tool',
  'toolkit',
  'dataset',
  'model',
  'framework',
  'standard',
  'guideline',
  'guide',
  'rule',
  'policy',
  'law',
  'workshop',
  'training',
  'course',
  'curriculum',
  'website',
  'platform',
  'software',
  'app',
  'publication',
  'prototype',
  'benchmark',
  'eval',
  'document',
  'memo',
  'playbook',
]

const OUTCOME_COLS: LogicColumn[] = ['short', 'intermediate', 'long']

function looksLikeOutput(text: string): boolean {
  const words = text.toLowerCase().split(/[^a-z]+/)
  return words.some((w) => OUTPUT_WORDS.includes(w))
}

export function Exercise4ToC({ onClose }: { onClose: () => void }) {
  const { state, actions } = useMapStore()
  const completed = state.completedExercises.includes('ex4')

  const [cells, setCells] = useState<Record<LogicColumn, string[]>>({
    inputs: [],
    outputs: [],
    audience: [],
    short: [],
    intermediate: [],
    long: [],
  })
  const [drafts, setDrafts] = useState<Record<string, string>>({})

  if (completed) {
    return (
      <CompletedPanel onClose={onClose}>
        Your logic model fills the green grid. Edit any cell by clicking it on the canvas. Next, map
        the evidence in Exercise 5.
      </CompletedPanel>
    )
  }

  function add(col: LogicColumn) {
    const v = (drafts[col] ?? '').trim()
    if (!v) return
    setCells({ ...cells, [col]: [...cells[col], v] })
    setDrafts({ ...drafts, [col]: '' })
  }

  function remove(col: LogicColumn, i: number) {
    setCells({ ...cells, [col]: cells[col].filter((_, k) => k !== i) })
  }

  const total = Object.values(cells).reduce((s, arr) => s + arr.length, 0)
  const hasOutcome = OUTCOME_COLS.some((c) => cells[c].length > 0)
  const canFinish = total >= 3 && hasOutcome

  function finish() {
    if (!canFinish) return
    for (const col of LOGIC_COLUMNS) {
      for (const title of cells[col.key]) {
        actions.addNode({
          id: uid('lm'),
          kind: 'logic',
          logicColumn: col.key,
          title,
          createdByExerciseId: 'ex4',
          isNew: true,
        })
      }
    }
    actions.completeExercise('ex4')
    onClose()
  }

  return (
    <>
      <ExerciseScroll>
        <ExerciseIntro>
          Fill the logic model left to right: inputs enable outputs, outputs reach audiences, which
          produce short → intermediate → long outcomes. Each cell becomes a node on the map.
        </ExerciseIntro>

        <div className="lm-fill-grid">
          {LOGIC_COLUMNS.map((col) => {
            const isOutcome = OUTCOME_COLS.includes(col.key)
            return (
              <div key={col.key} className="lm-fill-col">
                <div className="lm-fill-head">
                  <span className="lm-fill-group">{col.group}</span>
                  <span className="lm-fill-name">{col.header}</span>
                </div>
                <div className="lm-fill-cells">
                  {cells[col.key].map((c, i) => {
                    const flag = isOutcome && looksLikeOutput(c)
                    return (
                      <div key={i} className={'lm-fill-cell' + (flag ? ' lm-fill-cell--flag' : '')}>
                        <span>{c}</span>
                        <button className="weak-del" onClick={() => remove(col.key, i)}>
                          ×
                        </button>
                        {flag && (
                          <div className="lm-flag-note">
                            That's an output, a step you take, not an outcome, a change in the world.
                            What changes because of it?
                          </div>
                        )}
                      </div>
                    )
                  })}
                  <div className="lm-fill-add">
                    <input
                      className="text-input text-input--sm"
                      value={drafts[col.key] ?? ''}
                      placeholder="add…"
                      onChange={(e) => setDrafts({ ...drafts, [col.key]: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && add(col.key)}
                    />
                    <button className="btn btn--ghost btn--sm" onClick={() => add(col.key)}>
                      +
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {!canFinish && (
          <Note tone="nudge">
            Fill at least three cells, including one outcome (short / intermediate / long), so the map
            shows a forward chain.
          </Note>
        )}
      </ExerciseScroll>

      <ExerciseFooter>
        <button className="btn btn--ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn--primary" disabled={!canFinish} onClick={finish}>
          Write logic model to map →
        </button>
      </ExerciseFooter>
    </>
  )
}
