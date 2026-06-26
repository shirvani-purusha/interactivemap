import { useRef, useState } from 'react'
import type { Weakness } from '../types'
import { useMapStore } from '../store/MapContext'
import { uid } from '../util/id'
import { LockIcon } from '../components/Icons'
import { CompletedPanel, ExerciseFooter, ExerciseIntro, Note } from './shared'

// ---------------------------------------------------------------------------
// Exercise 6 — Threat-Model Redteam (the gated showpiece). A single-player,
// asynchronous redteam whose pedagogy lives in COMMITMENT: the learner cannot
// see later acts until they commit earlier ones, so they cannot quietly tidy an
// answer to fit. The gating is a real state machine — committed acts lock
// read-only; later acts stay hidden until earlier ones commit.
//
// Map write (on Act 3 commit): ranked weaknesses on the risk (killer flagged);
// one assumption node per load-bearing assumption (with loadBearing + its
// confidence) in the assumptions band; one external factor from the flip
// condition. The self-debrief runs STRUCTURAL checks on the learner's own tags
// and surfaces only the ones that fire — these are pattern matches, not
// judgements of quality.
//
// (The identical component could be reused later to redteam the intervention by
// switching its target node from the risk to the intervention.)
// ---------------------------------------------------------------------------

type Link = 'action' | 'bottleneck' | 'actor' | 'decision-maker' | 'output-to-outcome'
const LINKS: { id: Link; label: string }[] = [
  { id: 'action', label: 'action' },
  { id: 'bottleneck', label: 'bottleneck' },
  { id: 'actor', label: 'actor' },
  { id: 'decision-maker', label: 'decision-maker' },
  { id: 'output-to-outcome', label: 'output→outcome' },
]

interface Reason {
  id: string
  text: string
  link: Link
}

const PROBES: { title: string; q: string; link: Link }[] = [
  { title: 'Bottleneck', q: 'Is the bottleneck the real one, or the one you can reach? What blocks the outcome next?', link: 'bottleneck' },
  { title: 'Decision-maker', q: 'Name the one body whose behavior must change. Are they positioned to act — and does acting serve them?', link: 'decision-maker' },
  { title: 'Output → outcome', q: 'If your action shipped tomorrow and nothing else moved, does the outcome actually follow?', link: 'output-to-outcome' },
  { title: 'Substitution', q: "Swap your actor for the actor who'd actually have to move. Does the chain still run?", link: 'actor' },
  { title: 'Neglectedness', q: 'If this is so good, why is no one doing it already?', link: 'action' },
]

type Bucket = 'unsorted' | 'killer' | 'survivable'

export function Exercise6Redteam({ onClose }: { onClose: () => void }) {
  const { state, actions } = useMapStore()
  const risk = state.nodes.find((n) => n.kind === 'risk')
  const intervention = state.nodes.find((n) => n.kind === 'intervention')
  const bottleneck = state.edges.find((e) => e.isBottleneck)
  const completedInStore = state.completedExercises.includes('ex6')

  // --- state machine ---
  const [act1Committed, setAct1] = useState(false)
  const [act2Committed, setAct2] = useState(false)
  const [act3Committed, setAct3] = useState(false)

  // Act 1
  const [reasons, setReasons] = useState<Reason[]>([])
  const [draft, setDraft] = useState('')
  const [draftLink, setDraftLink] = useState<Link>('action')

  // Act 2
  const [probes, setProbes] = useState<Record<number, { finding: 'confirms' | 'new' | null; note: string }>>(
    { 0: { finding: null, note: '' }, 1: { finding: null, note: '' }, 2: { finding: null, note: '' }, 3: { finding: null, note: '' }, 4: { finding: null, note: '' } },
  )
  const [probeIdx, setProbeIdx] = useState(0)
  const [techId, setTechId] = useState<string | null>(null)
  const [instId, setInstId] = useState<string | null>(null)

  // Act 3
  const [bucket, setBucket] = useState<Record<string, Bucket>>({})
  const [survivorReason, setSurvivorReason] = useState('')
  const [techConf, setTechConf] = useState(0.5)
  const [instConf, setInstConf] = useState(0.4)
  const [gap, setGap] = useState('')
  const [verdict, setVerdict] = useState<'worth' | 'not' | null>(null)
  const [flip, setFlip] = useState('')
  const [debrief, setDebrief] = useState<string[] | null>(null)

  function restart() {
    actions.removeByExercise('ex6')
    if (risk) actions.setWeaknesses(risk.id, [])
    setAct1(false)
    setAct2(false)
    setAct3(false)
    setReasons([])
    setDraft('')
    setProbes({ 0: { finding: null, note: '' }, 1: { finding: null, note: '' }, 2: { finding: null, note: '' }, 3: { finding: null, note: '' }, 4: { finding: null, note: '' } })
    setProbeIdx(0)
    setTechId(null)
    setInstId(null)
    setBucket({})
    setSurvivorReason('')
    setTechConf(0.5)
    setInstConf(0.4)
    setGap('')
    setVerdict(null)
    setFlip('')
    setDebrief(null)
  }

  // Reopened after a prior session committed -> completed panel with Redo.
  if (completedInStore && !act3Committed) {
    return (
      <CompletedPanel onClose={onClose} onRedo={restart}>
        The redteam's verdict is on the map: ranked weaknesses on the risk (the killer flagged),
        load-bearing assumptions in the assumptions band, and the flip condition as an external
        factor. Redo to run it again from Act 1.
      </CompletedPanel>
    )
  }

  if (!risk) {
    return <CompletedPanel onClose={onClose}>Complete Exercise 1 first — there's no threat model to redteam.</CompletedPanel>
  }

  // --- Act 1 gating ---
  const taggedReasons = reasons.filter((r) => r.text.trim().length > 0)
  const canCommitAct1 = taggedReasons.length >= 2

  // --- Act 2 gating ---
  const allProbesAnswered = [0, 1, 2, 3, 4].every((i) => probes[i].finding !== null)
  const canCommitAct2 = allProbesAnswered && !!techId && !!instId && techId !== instId

  // --- Act 3 gating: only the verdict choice is required, so the self-debrief
  // can still fire on a missing flip condition / empty killer. ---
  const canCommitAct3 = verdict !== null

  function addReason() {
    if (draft.trim().length === 0) return
    setReasons([...reasons, { id: uid('r'), text: draft.trim(), link: draftLink }])
    setDraft('')
  }

  function commitAct1() {
    if (!canCommitAct1) return
    // seed the killer bucket with the committed reasons
    const b: Record<string, Bucket> = {}
    for (const r of taggedReasons) b[r.id] = 'unsorted'
    setBucket(b)
    setReasons(taggedReasons)
    setAct1(true)
  }

  function commitAct2() {
    if (!canCommitAct2) return
    setAct2(true)
  }

  function runDebrief(killerId: string | null): string[] {
    const out: string[] = []
    const techReason = reasons.find((r) => r.id === techId)
    const instReason = reasons.find((r) => r.id === instId)

    // 1. load-bearing assumption tagged to a link the intervention controls
    const controlled: Link[] = ['action', 'bottleneck']
    if (
      (techReason && controlled.includes(techReason.link)) ||
      (instReason && controlled.includes(instReason.link))
    ) {
      out.push(
        'The real load-bearing assumption is almost always about how the world responds, not what you do. Look again — you tagged one to a link your own intervention controls.',
      )
    }
    // 2. institutional confidence too high
    if (instConf > 0.8) {
      out.push(
        'You rated the institutional assumption high. If it depends on an actor moving against their incentives, that\'s flattery.',
      )
    }
    // 3. an unattacked chain link (across Act 1 reason tags + answered probes)
    const attacked = new Set<Link>()
    for (const r of reasons) attacked.add(r.link)
    for (const i of [0, 1, 2, 3, 4]) if (probes[i].finding) attacked.add(PROBES[i].link)
    const unattacked = LINKS.filter((l) => !attacked.has(l.id))
    if (unattacked.length > 0) {
      out.push(
        `You never attacked the ${unattacked.map((l) => l.label).join(', ')} link. Unattacked links are where these usually die.`,
      )
    }
    // 4. verdict worth-doing with no kill switch
    if (verdict === 'worth' && flip.trim().length === 0) {
      out.push("A verdict with no kill switch isn't a verdict. Name the flip condition.")
    }
    // 5. no killer named
    if (!killerId) {
      out.push("You listed weaknesses but didn't name the one that matters.")
    }
    return out
  }

  function commitAct3() {
    if (!canCommitAct3 || !risk) return
    const killerId = Object.entries(bucket).find(([, b]) => b === 'killer')?.[0] ?? null

    // --- map write ---
    const weaknesses: Weakness[] = reasons.map((r, i) => ({
      id: r.id,
      text: r.text,
      rank: i + 1,
      isKiller: r.id === killerId,
    }))
    actions.setWeaknesses(risk.id, weaknesses)

    const techReason = reasons.find((r) => r.id === techId)
    const instReason = reasons.find((r) => r.id === instId)
    if (techReason) {
      actions.addNode({
        id: uid('asm'),
        kind: 'assumption',
        title: techReason.text,
        loadBearing: 'technical',
        confidence: techConf,
        body: 'Load-bearing technical assumption surfaced by the redteam.',
        createdByExerciseId: 'ex6',
        isNew: true,
      })
    }
    if (instReason) {
      actions.addNode({
        id: uid('asm'),
        kind: 'assumption',
        title: instReason.text,
        loadBearing: 'institutional',
        confidence: instConf,
        body: 'Load-bearing institutional assumption surfaced by the redteam.',
        createdByExerciseId: 'ex6',
        isNew: true,
      })
    }
    if (flip.trim().length > 0) {
      actions.addNode({
        id: uid('ext'),
        kind: 'externalFactor',
        title: flip.trim(),
        body: 'Flip condition — the event that would change the verdict.',
        createdByExerciseId: 'ex6',
        isNew: true,
      })
    }
    actions.completeExercise('ex6')

    setDebrief(runDebrief(killerId))
    setAct3(true)
  }

  const reasonById = (id: string | null) => reasons.find((r) => r.id === id)
  const killerCount = Object.values(bucket).filter((b) => b === 'killer').length
  const cap = Math.min(techConf, instConf)

  return (
    <div className="redteam">
      <div className="redteam-top">
        <ExerciseIntro>
          <strong>You are not the author.</strong> You are a skeptical reviewer reading this in 2030,
          in a world where it was funded, executed exactly as written, and the catastrophe happened
          anyway. Explain why.
        </ExerciseIntro>
        <button className="btn btn--ghost btn--sm redteam-restart" onClick={restart}>
          Restart exercise
        </button>
      </div>

      {/* Your model recap, so tagging is concrete */}
      <div className="rt-model">
        <span className="rt-model-item"><b>Risk:</b> {risk.title.slice(0, 80)}</span>
        {bottleneck?.mechanism && <span className="rt-model-item"><b>Bottleneck:</b> {bottleneck.mechanism}</span>}
        {intervention && <span className="rt-model-item"><b>Intervention:</b> {intervention.title.slice(0, 80)}</span>}
      </div>

      <div className="ex-scroll redteam-scroll">
        {/* ============================ ACT 1 ============================ */}
        <ActHeader n={1} title="Pre-mortem" locked={act1Committed} />
        <div className={'act' + (act1Committed ? ' act--locked' : '')}>
          <p className="act-prompt">It failed. List every reason it could have failed despite perfect execution — and tag which link broke.</p>

          {!act1Committed && (
            <div className="rt-reason-add">
              <input
                className="text-input"
                placeholder="A reason it failed despite perfect execution…"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addReason()}
              />
              <select className="select-input" value={draftLink} onChange={(e) => setDraftLink(e.target.value as Link)}>
                {LINKS.map((l) => (
                  <option key={l.id} value={l.id}>{l.label}</option>
                ))}
              </select>
              <button className="btn btn--ghost" onClick={addReason}>Add</button>
            </div>
          )}

          <ul className="rt-reason-list">
            {reasons.map((r) => (
              <li key={r.id} className="rt-reason">
                <span className={`rt-link rt-link--${r.link}`}>{LINKS.find((l) => l.id === r.link)?.label}</span>
                <span className="rt-reason-text">{r.text}</span>
                {!act1Committed && (
                  <button className="weak-del" onClick={() => setReasons(reasons.filter((x) => x.id !== r.id))}>×</button>
                )}
              </li>
            ))}
            {reasons.length === 0 && <li className="rt-empty">No reasons yet.</li>}
          </ul>

          {!act1Committed && (
            <div className="act-commit">
              {!canCommitAct1 && <span className="act-hint">List at least two reasons, each tagged, then commit. You can't edit Act 1 after.</span>}
              <button className="btn btn--primary" disabled={!canCommitAct1} onClick={commitAct1}>
                Commit Act 1 (locks it)
              </button>
            </div>
          )}
        </div>

        {/* ============================ ACT 2 ============================ */}
        {act1Committed && (
          <>
            <ActHeader n={2} title="Interrogation" locked={act2Committed} />
            <div className={'act' + (act2Committed ? ' act--locked' : '')}>
              {!act2Committed && (
                <>
                  <div className="rt-probe-progress">Probe {probeIdx + 1} / 5 · {PROBES[probeIdx].title}</div>
                  <div className="rt-probe">
                    <p className="rt-probe-q">{PROBES[probeIdx].q}</p>
                    <div className="rt-probe-findings">
                      <button
                        className={'chip-toggle' + (probes[probeIdx].finding === 'confirms' ? ' chip-toggle--on' : '')}
                        onClick={() => setProbes({ ...probes, [probeIdx]: { ...probes[probeIdx], finding: 'confirms' } })}
                      >
                        confirms an Act-1 reason
                      </button>
                      <button
                        className={'chip-toggle' + (probes[probeIdx].finding === 'new' ? ' chip-toggle--on' : '')}
                        onClick={() => setProbes({ ...probes, [probeIdx]: { ...probes[probeIdx], finding: 'new' } })}
                      >
                        is new
                      </button>
                    </div>
                    <input
                      className="text-input text-input--sm"
                      placeholder="(optional) what you found…"
                      value={probes[probeIdx].note}
                      onChange={(e) => setProbes({ ...probes, [probeIdx]: { ...probes[probeIdx], note: e.target.value } })}
                    />
                    <div className="rt-probe-nav">
                      <button className="btn btn--ghost btn--sm" disabled={probeIdx === 0} onClick={() => setProbeIdx(probeIdx - 1)}>← Prev</button>
                      <button className="btn btn--ghost btn--sm" disabled={probeIdx === 4} onClick={() => setProbeIdx(probeIdx + 1)}>Next →</button>
                    </div>
                  </div>

                  {allProbesAnswered && (
                    <div className="rt-assumptions">
                      <p className="act-prompt">Tag exactly one technical and one institutional load-bearing assumption from your reasons.</p>
                      <label className="field">
                        <span className="field-label">Technical load-bearing assumption</span>
                        <select className="select-input" value={techId ?? ''} onChange={(e) => setTechId(e.target.value || null)}>
                          <option value="">—</option>
                          {reasons.map((r) => <option key={r.id} value={r.id} disabled={r.id === instId}>{r.text.slice(0, 60)}</option>)}
                        </select>
                      </label>
                      <label className="field">
                        <span className="field-label">Institutional load-bearing assumption</span>
                        <select className="select-input" value={instId ?? ''} onChange={(e) => setInstId(e.target.value || null)}>
                          <option value="">—</option>
                          {reasons.map((r) => <option key={r.id} value={r.id} disabled={r.id === techId}>{r.text.slice(0, 60)}</option>)}
                        </select>
                      </label>
                    </div>
                  )}

                  <div className="act-commit">
                    {!canCommitAct2 && <span className="act-hint">Answer all five probes and tag one technical + one institutional assumption.</span>}
                    <button className="btn btn--primary" disabled={!canCommitAct2} onClick={commitAct2}>Commit Act 2 (locks it)</button>
                  </div>
                </>
              )}
              {act2Committed && (
                <div className="act-locked-summary">
                  5 probes answered. Technical: “{reasonById(techId)?.text.slice(0, 50)}”. Institutional: “{reasonById(instId)?.text.slice(0, 50)}”.
                </div>
              )}
            </div>
          </>
        )}

        {/* ============================ ACT 3 ============================ */}
        {act2Committed && (
          <>
            <ActHeader n={3} title="Verdict" locked={act3Committed} />
            <div className={'act' + (act3Committed ? ' act--locked' : '')}>
              {!act3Committed && (
                <>
                  <p className="act-prompt">Drag each weakness into “the one that sinks it” (max one) or “survivable”.</p>
                  <KillerBucket
                    reasons={reasons}
                    bucket={bucket}
                    killerFull={killerCount >= 1}
                    onAssign={(id, b) => setBucket({ ...bucket, [id]: b })}
                  />

                  <label className="field">
                    <span className="field-label">One line: why does the killer outrank the survivors?</span>
                    <input className="text-input" value={survivorReason} onChange={(e) => setSurvivorReason(e.target.value)} />
                  </label>

                  <div className="rt-conf">
                    <span className="field-label">Confidence on the load-bearing assumptions</span>
                    <label className="ev-slider">technical {techConf.toFixed(2)}
                      <input type="range" min={0} max={1} step={0.05} value={techConf} onChange={(e) => setTechConf(Number(e.target.value))} />
                    </label>
                    <label className="ev-slider">institutional {instConf.toFixed(2)}
                      <input type="range" min={0} max={1} step={0.05} value={instConf} onChange={(e) => setInstConf(Number(e.target.value))} />
                    </label>
                    <div className="cap-bar">
                      <div className="cap-bar-fill" style={{ width: `${cap * 100}%` }} />
                      <span className="cap-bar-label">chain capped at {cap.toFixed(2)} · weakest-link (min)</span>
                    </div>
                  </div>

                  <label className="field">
                    <span className="field-label">Gap: what does the intervention do vs the outcome it's meant to secure?</span>
                    <input className="text-input" value={gap} onChange={(e) => setGap(e.target.value)} />
                  </label>

                  <div className="rt-verdict">
                    <span className="field-label">Verdict</span>
                    <div className="rt-verdict-row">
                      <button className={'chip-toggle' + (verdict === 'worth' ? ' chip-toggle--on' : '')} onClick={() => setVerdict('worth')}>worth doing</button>
                      <button className={'chip-toggle' + (verdict === 'not' ? ' chip-toggle--on' : '')} onClick={() => setVerdict('not')}>not worth doing</button>
                    </div>
                  </div>

                  <label className="field">
                    <span className="field-label">Flip condition — the one event/evidence that would change the answer</span>
                    <input className="text-input" value={flip} onChange={(e) => setFlip(e.target.value)} />
                  </label>

                  <div className="act-commit">
                    {!canCommitAct3 && <span className="act-hint">Choose a verdict to commit. (Missing pieces will surface in the debrief.)</span>}
                    <button className="btn btn--primary" disabled={!canCommitAct3} onClick={commitAct3}>Commit verdict + write to map</button>
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {/* ============================ DEBRIEF ============================ */}
        {act3Committed && debrief && (
          <div className="rt-debrief">
            <div className="rt-debrief-title">Self-debrief</div>
            {debrief.length === 0 ? (
              <Note tone="info">No structural flags fired. The weaknesses, assumptions and flip condition are now on the map in blue.</Note>
            ) : (
              debrief.map((line, i) => (
                <Note key={i} tone="nudge">{line}</Note>
              ))
            )}
          </div>
        )}
      </div>

      {act3Committed ? (
        <ExerciseFooter>
          <button className="btn btn--ghost" onClick={restart}>Redo</button>
          <button className="btn btn--primary" onClick={onClose}>Close — see the map</button>
        </ExerciseFooter>
      ) : (
        <ExerciseFooter>
          <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <span className="rt-foot-note">Each act locks when committed — you can't tidy earlier answers to fit.</span>
        </ExerciseFooter>
      )}
    </div>
  )
}

function ActHeader({ n, title, locked }: { n: number; title: string; locked: boolean }) {
  return (
    <div className="act-header">
      <span className="act-n">Act {n}</span>
      <span className="act-title">{title}</span>
      {locked && (
        <span className="act-lock">
          <LockIcon size={12} /> committed
        </span>
      )}
    </div>
  )
}

// Drag weaknesses into two bins. The killer bin enforces capacity one — a second
// drop is refused. Pointer events only.
function KillerBucket({
  reasons,
  bucket,
  killerFull,
  onAssign,
}: {
  reasons: Reason[]
  bucket: Record<string, Bucket>
  killerFull: boolean
  onAssign: (id: string, b: Bucket) => void
}) {
  const killerRef = useRef<HTMLDivElement>(null)
  const survRef = useRef<HTMLDivElement>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null)
  const [refused, setRefused] = useState(false)

  function hit(el: HTMLDivElement | null, x: number, y: number) {
    if (!el) return false
    const r = el.getBoundingClientRect()
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
  }

  function onDown(e: React.PointerEvent, id: string) {
    e.stopPropagation()
    setDragId(id)
    setGhost({ x: e.clientX, y: e.clientY })
    try {
      ;(e.target as Element).setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }
  function onMove(e: React.PointerEvent) {
    if (!dragId) return
    setGhost({ x: e.clientX, y: e.clientY })
  }
  function onUp(e: React.PointerEvent) {
    if (!dragId) return
    const x = e.clientX
    const y = e.clientY
    if (hit(killerRef.current, x, y)) {
      const isAlreadyKiller = bucket[dragId] === 'killer'
      if (killerFull && !isAlreadyKiller) {
        setRefused(true)
        setTimeout(() => setRefused(false), 1200)
      } else {
        onAssign(dragId, 'killer')
      }
    } else if (hit(survRef.current, x, y)) {
      onAssign(dragId, 'survivable')
    }
    setDragId(null)
    setGhost(null)
  }

  const unsorted = reasons.filter((r) => (bucket[r.id] ?? 'unsorted') === 'unsorted')
  const killer = reasons.filter((r) => bucket[r.id] === 'killer')
  const surv = reasons.filter((r) => bucket[r.id] === 'survivable')

  function Chip({ id, text }: { id: string; text: string }) {
    return (
      <div
        className={'kb-chip' + (dragId === id ? ' kb-chip--drag' : '')}
        onPointerDown={(e) => onDown(e, id)}
        onPointerMove={onMove}
        onPointerUp={onUp}
      >
        {text}
      </div>
    )
  }

  return (
    <div className="kb">
      <div className="kb-tray">
        <span className="kb-tray-label">Weaknesses — drag to a bin:</span>
        {unsorted.length === 0 && <span className="kb-empty">all sorted</span>}
        {unsorted.map((r) => <Chip key={r.id} id={r.id} text={r.text} />)}
      </div>
      <div className="kb-bins">
        <div ref={killerRef} className={'kb-bin kb-bin--killer' + (refused ? ' kb-bin--refused' : '')}>
          <div className="kb-bin-title">The one that sinks it <span className="kb-cap">max 1</span></div>
          {killer.map((r) => <Chip key={r.id} id={r.id} text={r.text} />)}
          {killer.length === 0 && <div className="kb-bin-empty">drop the killer here</div>}
          {refused && <div className="kb-refused-msg">Only one can sink it. Move the current killer out first.</div>}
        </div>
        <div ref={survRef} className="kb-bin kb-bin--surv">
          <div className="kb-bin-title">Survivable</div>
          {surv.map((r) => <Chip key={r.id} id={r.id} text={r.text} />)}
          {surv.length === 0 && <div className="kb-bin-empty">kept, not deleted</div>}
        </div>
      </div>
      {ghost && dragId && (
        <div className="kb-ghost" style={{ left: ghost.x + 12, top: ghost.y + 8 }}>
          {reasons.find((r) => r.id === dragId)?.text.slice(0, 40)}
        </div>
      )}
    </div>
  )
}
