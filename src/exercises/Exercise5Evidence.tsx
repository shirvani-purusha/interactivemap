import { useState } from 'react'
import type { MapNode } from '../types'
import { useMapStore } from '../store/MapContext'
import { uid } from '../util/id'
import { CompletedPanel, ExerciseFooter, ExerciseIntro, ExerciseScroll, Note } from './shared'

// ---------------------------------------------------------------------------
// Exercise 5 — Evidence Mapper. Treat an eval as evidence with a confidence and
// a failure mode, ask whether it measures the thing or a stand-in, and force at
// least one disconfirmer.
//
// Check is STRUCTURAL: it counts items with disconfirming === true and blocks
// completion until at least one exists. It is not a judgement of evidence quality.
// ---------------------------------------------------------------------------

interface EvItem {
  id: string
  targetId: string
  title: string
  proxyQuality: 'direct' | 'proxy' | 'weak-proxy'
  confidence: number
  failureMode: string
  disconfirming: boolean
}

function blank(targetId: string): EvItem {
  return { id: uid('ev'), targetId, title: '', proxyQuality: 'proxy', confidence: 0.5, failureMode: '', disconfirming: false }
}

export function Exercise5Evidence({ onClose }: { onClose: () => void }) {
  const { state, actions } = useMapStore()
  const completed = state.completedExercises.includes('ex5')
  const risk = state.nodes.find((n) => n.kind === 'risk')
  const intervention = state.nodes.find((n) => n.kind === 'intervention')

  const [items, setItems] = useState<EvItem[]>([])

  if (completed) {
    return (
      <CompletedPanel onClose={onClose}>
        Evidence nodes now hang off the risk and the intervention (dotted connectors). Edit any item
        by clicking it on the canvas.
      </CompletedPanel>
    )
  }
  if (!risk || !intervention) {
    return (
      <CompletedPanel onClose={onClose}>
        Need both a risk and an intervention first — complete Exercises 1–3.
      </CompletedPanel>
    )
  }

  const update = (id: string, patch: Partial<EvItem>) =>
    setItems((arr) => arr.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  const remove = (id: string) => setItems((arr) => arr.filter((it) => it.id !== id))

  const riskItems = items.filter((i) => i.targetId === risk.id)
  const intItems = items.filter((i) => i.targetId === intervention.id)
  const disconfirmers = items.filter((i) => i.disconfirming).length
  const allTitled = items.every((i) => i.title.trim().length > 0)

  const canFinish =
    riskItems.length >= 1 && intItems.length >= 1 && allTitled && disconfirmers >= 1

  function finish() {
    if (!canFinish) return
    for (const it of items) {
      const node: MapNode = {
        id: it.id,
        kind: 'evidence',
        title: it.title.trim(),
        evidenceTargetId: it.targetId,
        proxyQuality: it.proxyQuality,
        confidence: it.confidence,
        failureMode: it.failureMode.trim() || undefined,
        disconfirming: it.disconfirming,
        createdByExerciseId: 'ex5',
        isNew: true,
      }
      actions.addNode(node)
    }
    actions.completeExercise('ex5')
    onClose()
  }

  function Panel({ target, prompt }: { target: MapNode; prompt: string }) {
    const list = items.filter((i) => i.targetId === target.id)
    return (
      <div className="ev-panel">
        <div className="ev-panel-head">
          <span className="ev-panel-target">{target.kind === 'risk' ? 'Risk' : 'Intervention'}</span>
          <span className="ev-panel-prompt">{prompt}</span>
        </div>
        {list.map((it) => (
          <div key={it.id} className="ev-item">
            <div className="ev-item-row">
              <input
                className="text-input text-input--sm"
                placeholder="observation / eval title"
                value={it.title}
                onChange={(e) => update(it.id, { title: e.target.value })}
              />
              <button className="weak-del" onClick={() => remove(it.id)}>
                ×
              </button>
            </div>
            <div className="ev-item-row">
              <select
                className="select-input select-input--sm"
                value={it.proxyQuality}
                onChange={(e) => update(it.id, { proxyQuality: e.target.value as EvItem['proxyQuality'] })}
              >
                <option value="direct">direct</option>
                <option value="proxy">proxy</option>
                <option value="weak-proxy">weak-proxy</option>
              </select>
              <label className="ev-slider">
                conf {it.confidence.toFixed(2)}
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={it.confidence}
                  onChange={(e) => update(it.id, { confidence: Number(e.target.value) })}
                />
              </label>
            </div>
            <input
              className="text-input text-input--sm"
              placeholder="failure mode — how could it mislead? (gamed, saturates, measures capability not propensity)"
              value={it.failureMode}
              onChange={(e) => update(it.id, { failureMode: e.target.value })}
            />
            <label className="checkbox-row checkbox-row--sm">
              <input
                type="checkbox"
                checked={it.disconfirming}
                onChange={(e) => update(it.id, { disconfirming: e.target.checked })}
              />
              <span>Disconfirming — this would tell me I'm wrong</span>
            </label>
          </div>
        ))}
        <button className="btn btn--ghost btn--sm" onClick={() => setItems((a) => [...a, blank(target.id)])}>
          + Add evidence
        </button>
      </div>
    )
  }

  return (
    <>
      <ExerciseScroll>
        <ExerciseIntro>
          Evidence is an observation with a confidence and a failure mode — and it usually measures a
          stand-in, not the thing itself. Add evidence to both panels. You can't finish until at
          least one item would tell you you're <em>wrong</em>.
        </ExerciseIntro>

        <Panel target={risk} prompt="What observation would tell you this danger is real?" />
        <Panel target={intervention} prompt="What observation would tell you this is working?" />

        {disconfirmers === 0 && items.length > 0 && (
          <Note tone="block">
            A model with only confirming evidence is a story. Add one observation that would tell you
            you're wrong.
          </Note>
        )}
        {!canFinish && (
          <Note tone="nudge">
            Add at least one item to each panel, give each a title, and mark at least one as
            disconfirming.
          </Note>
        )}
      </ExerciseScroll>

      <ExerciseFooter>
        <button className="btn btn--ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn--primary" disabled={!canFinish} onClick={finish}>
          Write evidence to map →
        </button>
      </ExerciseFooter>
    </>
  )
}
