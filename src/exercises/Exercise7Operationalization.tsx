import { useState } from 'react'
import { useMapStore } from '../store/MapContext'
import { uid } from '../util/id'
import { CompletedPanel, ExerciseFooter, ExerciseIntro, ExerciseScroll, Note } from './shared'

// ---------------------------------------------------------------------------
// Exercise 7 — Operationalization (stretch). Go from a measurable danger to a
// concrete regulated object, threshold, and obligation, then split verification
// from enforcement. Two forced moves: mark the proxy gap (the regulated object
// is not the danger) and name one false positive + one false negative.
//
// Map write: the opObject -> opThreshold -> opObligation -> verification ->
// enforcement sub-chain off the intervention, plus a trust assumption node.
// ---------------------------------------------------------------------------

export function Exercise7Operationalization({ onClose }: { onClose: () => void }) {
  const { state, actions } = useMapStore()
  const completed = state.completedExercises.includes('ex7')
  const intervention = state.nodes.find((n) => n.kind === 'intervention')

  const [object, setObject] = useState('')
  const [proxyGap, setProxyGap] = useState('')
  const [threshold, setThreshold] = useState('')
  const [falsePos, setFalsePos] = useState('')
  const [falseNeg, setFalseNeg] = useState('')
  const [obligation, setObligation] = useState('')
  const [verification, setVerification] = useState('')
  const [distrust, setDistrust] = useState('')
  const [enforcement, setEnforcement] = useState('')

  if (completed) {
    return (
      <CompletedPanel onClose={onClose}>
        The operationalization chain hangs off the intervention (teal). Edit any slot by clicking it
        on the canvas.
      </CompletedPanel>
    )
  }
  if (!intervention) {
    return <CompletedPanel onClose={onClose}>Need an intervention first — complete Exercises 1–3.</CompletedPanel>
  }

  const filled =
    object.trim() &&
    proxyGap.trim() &&
    threshold.trim() &&
    falsePos.trim() &&
    falseNeg.trim() &&
    obligation.trim() &&
    verification.trim() &&
    distrust.trim() &&
    enforcement.trim()

  function finish() {
    if (!filled || !intervention) return
    const objId = uid('op-object')
    const thrId = uid('op-threshold')
    const oblId = uid('op-obligation')
    const verId = uid('op-verify')
    const enfId = uid('op-enforce')

    actions.addNode({ id: objId, kind: 'opObject', title: object.trim(), body: `Proxy gap: ${proxyGap.trim()}`, createdByExerciseId: 'ex7', isNew: true })
    actions.addNode({ id: thrId, kind: 'opThreshold', title: threshold.trim(), body: `False positive: ${falsePos.trim()}. False negative: ${falseNeg.trim()}.`, createdByExerciseId: 'ex7', isNew: true })
    actions.addNode({ id: oblId, kind: 'opObligation', title: obligation.trim(), createdByExerciseId: 'ex7', isNew: true })
    actions.addNode({ id: verId, kind: 'verification', title: verification.trim(), body: `Distrust case: ${distrust.trim()}`, createdByExerciseId: 'ex7', isNew: true })
    actions.addNode({ id: enfId, kind: 'enforcement', title: enforcement.trim(), createdByExerciseId: 'ex7', isNew: true })
    actions.addNode({ id: uid('op-trust'), kind: 'assumption', title: `Trust: ${distrust.trim().slice(0, 60)}`, loadBearing: 'institutional', confidence: 0.4, body: 'Trust assumption from the verification distrust case.', createdByExerciseId: 'ex7', isNew: true })

    actions.addEdge({ id: uid('e-op'), from: intervention.id, to: objId, mechanism: 'operationalized as', createdByExerciseId: 'ex7', isNew: true })
    actions.addEdge({ id: uid('e-op'), from: objId, to: thrId, mechanism: 'triggers at', createdByExerciseId: 'ex7', isNew: true })
    actions.addEdge({ id: uid('e-op'), from: thrId, to: oblId, mechanism: 'obligates', createdByExerciseId: 'ex7', isNew: true })
    actions.addEdge({ id: uid('e-op'), from: oblId, to: verId, mechanism: 'is checked by', createdByExerciseId: 'ex7', isNew: true })
    actions.addEdge({ id: uid('e-op'), from: verId, to: enfId, mechanism: 'is backed by', createdByExerciseId: 'ex7', isNew: true })

    actions.completeExercise('ex7')
    onClose()
  }

  return (
    <>
      <ExerciseScroll>
        <ExerciseIntro>
          Turn the measurable danger into a rule. Pick a legible regulated object, a threshold that
          triggers obligations, who must do what — then split how anyone <em>knows</em> they complied
          (verification) from what makes a violator <em>stop</em> (enforcement).
        </ExerciseIntro>

        <div className="op-form">
          <OpStep n="1" label="Regulated object — the legible proxy a rule can point at">
            <input className="text-input" value={object} onChange={(e) => setObject(e.target.value)} placeholder="e.g. model bio-uplift eval score" />
            <input className="text-input text-input--sm" value={proxyGap} onChange={(e) => setProxyGap(e.target.value)} placeholder="Forced move — proxy gap: why this object is NOT the danger itself" />
          </OpStep>

          <OpStep n="2" label="Threshold — what triggers obligations (label any number a placeholder)">
            <input className="text-input" value={threshold} onChange={(e) => setThreshold(e.target.value)} placeholder="e.g. score above [X] on the uplift suite (illustrative)" />
            <div className="op-pair">
              <input className="text-input text-input--sm" value={falsePos} onChange={(e) => setFalsePos(e.target.value)} placeholder="One false positive (benign case it catches)" />
              <input className="text-input text-input--sm" value={falseNeg} onChange={(e) => setFalseNeg(e.target.value)} placeholder="One false negative (dangerous case it misses)" />
            </div>
          </OpStep>

          <OpStep n="3" label="Obligated actor + obligation — who must do what">
            <input className="text-input" value={obligation} onChange={(e) => setObligation(e.target.value)} placeholder="e.g. lab must gate access and file a safety case" />
          </OpStep>

          <OpStep n="4" label="Verification — how anyone knows they complied">
            <input className="text-input" value={verification} onChange={(e) => setVerification(e.target.value)} placeholder="e.g. third-party eval replication" />
            <input className="text-input text-input--sm" value={distrust} onChange={(e) => setDistrust(e.target.value)} placeholder="Distrust case: who'd have to verify a rival they don't trust — does the method survive it?" />
          </OpStep>

          <OpStep n="5" label="Enforcement — what makes a violator stop">
            <input className="text-input" value={enforcement} onChange={(e) => setEnforcement(e.target.value)} placeholder="e.g. loss of compute-provider access" />
          </OpStep>
        </div>

        {!filled && <Note tone="nudge">Fill every slot, including the proxy gap, the false-positive/false-negative pair, and the distrust case.</Note>}
      </ExerciseScroll>

      <ExerciseFooter>
        <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn--primary" disabled={!filled} onClick={finish}>Write op-chain to map →</button>
      </ExerciseFooter>
    </>
  )
}

function OpStep({ n, label, children }: { n: string; label: string; children: React.ReactNode }) {
  return (
    <div className="op-step">
      <div className="op-step-head"><span className="op-step-n">{n}</span> {label}</div>
      <div className="op-step-body">{children}</div>
    </div>
  )
}
