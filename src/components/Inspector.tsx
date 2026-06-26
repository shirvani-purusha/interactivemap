import type { MapEdge, MapNode, Selection, Taxonomy, Weakness } from '../types'
import { useMapStore } from '../store/MapContext'
import { uid } from '../util/id'
import { exerciseTitle } from '../exercises/registry'
import { KIND_META, chipLabel } from './kindMeta'
import { CloseIcon } from './Icons'

// ---------------------------------------------------------------------------
// Inspector (right drawer). Hidden until something is selected. Shows the
// selected node's or edge's kind, every field as an editable control, the
// provenance line ("Added by: …"), and a blue NEW badge if isNew. Editing here
// writes straight back to the single store and re-renders the map.
// ---------------------------------------------------------------------------

interface InspectorProps {
  selection: Selection
  onClose: () => void
}

const TAXONOMIES: Taxonomy[] = ['misuse', 'misalignment', 'structural', 'organizational']

export function Inspector({ selection, onClose }: InspectorProps) {
  const { state, actions } = useMapStore()

  if (!selection) return null

  const node =
    selection.type === 'node' ? state.nodes.find((n) => n.id === selection.id) : undefined
  const edge =
    selection.type === 'edge' ? state.edges.find((e) => e.id === selection.id) : undefined

  if (!node && !edge) return null

  const isNew = node?.isNew ?? edge?.isNew ?? false
  const createdBy = node?.createdByExerciseId ?? edge?.createdByExerciseId

  return (
    <aside className="inspector">
      <div className="inspector-head">
        <div className="inspector-head-left">
          {node && (
            <span
              className="inspector-kind"
              style={{ color: KIND_META[node.kind].color, borderColor: KIND_META[node.kind].color }}
            >
              {chipLabel(node.kind, node.logicColumn)}
            </span>
          )}
          {edge && <span className="inspector-kind inspector-kind--edge">Connection</span>}
          {isNew && <span className="inspector-new">NEW</span>}
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close inspector">
          <CloseIcon />
        </button>
      </div>

      {node && <NodeFields node={node} />}
      {edge && <EdgeFields edge={edge} />}

      <div className="inspector-provenance">
        Added by: <strong>{exerciseTitle(createdBy)}</strong>
      </div>
    </aside>
  )

  function NodeFields({ node }: { node: MapNode }) {
    const update = (patch: Partial<MapNode>) => actions.updateNode(node.id, patch)
    return (
      <div className="inspector-body">
        <Field label="Title">
          <input
            className="text-input"
            value={node.title}
            onChange={(e) => update({ title: e.target.value })}
          />
        </Field>

        <Field label="Description">
          <textarea
            className="text-area"
            rows={3}
            value={node.body ?? ''}
            placeholder="Longer description…"
            onChange={(e) => update({ body: e.target.value })}
          />
        </Field>

        {(node.kind === 'risk' || node.kind === 'capability') && (
          <div className="field-row">
            <Field label="Taxonomy (primary)">
              <select
                className="select-input"
                value={node.taxonomyPrimary ?? ''}
                onChange={(e) => update({ taxonomyPrimary: (e.target.value || undefined) as Taxonomy })}
              >
                <option value="">—</option>
                {TAXONOMIES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Secondary">
              <select
                className="select-input"
                value={node.taxonomySecondary ?? ''}
                onChange={(e) =>
                  update({ taxonomySecondary: (e.target.value || undefined) as Taxonomy })
                }
              >
                <option value="">—</option>
                {TAXONOMIES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}

        {node.kind === 'logic' && (
          <Field label="Logic column">
            <select
              className="select-input"
              value={node.logicColumn ?? ''}
              onChange={(e) => update({ logicColumn: (e.target.value || undefined) as MapNode['logicColumn'] })}
            >
              {['inputs', 'outputs', 'audience', 'short', 'intermediate', 'long'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        )}

        {node.kind === 'evidence' && (
          <>
            <Field label="Attaches to">
              <select
                className="select-input"
                value={node.evidenceTargetId ?? ''}
                onChange={(e) => update({ evidenceTargetId: e.target.value || undefined })}
              >
                <option value="">—</option>
                {state.nodes
                  .filter((n) => n.kind === 'risk' || n.kind === 'intervention')
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.kind}: {n.title.slice(0, 40)}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Proxy quality">
              <select
                className="select-input"
                value={node.proxyQuality ?? ''}
                onChange={(e) => update({ proxyQuality: (e.target.value || undefined) as MapNode['proxyQuality'] })}
              >
                <option value="">—</option>
                <option value="direct">direct</option>
                <option value="proxy">proxy</option>
                <option value="weak-proxy">weak-proxy</option>
              </select>
            </Field>
            <SliderField
              label="Confidence"
              value={node.confidence ?? 0.5}
              onChange={(v) => update({ confidence: v })}
            />
            <Field label="Failure mode (how it could mislead)">
              <textarea
                className="text-area"
                rows={2}
                value={node.failureMode ?? ''}
                onChange={(e) => update({ failureMode: e.target.value })}
              />
            </Field>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={node.disconfirming ?? false}
                onChange={(e) => update({ disconfirming: e.target.checked })}
              />
              <span>Disconfirming — would count against the claim</span>
            </label>
          </>
        )}

        {node.kind === 'assumption' && (
          <>
            <Field label="Load-bearing">
              <select
                className="select-input"
                value={node.loadBearing ?? ''}
                onChange={(e) => update({ loadBearing: (e.target.value || undefined) as MapNode['loadBearing'] })}
              >
                <option value="">—</option>
                <option value="technical">technical</option>
                <option value="institutional">institutional</option>
              </select>
            </Field>
            <SliderField
              label="Confidence"
              value={node.confidence ?? 0.5}
              onChange={(v) => update({ confidence: v })}
            />
          </>
        )}

        {(node.kind === 'risk' || node.kind === 'intervention') && (
          <WeaknessEditor node={node} />
        )}
      </div>
    )
  }

  function WeaknessEditor({ node }: { node: MapNode }) {
    const weaknesses = node.weaknesses ?? []
    const setAll = (w: Weakness[]) => actions.setWeaknesses(node.id, w)

    return (
      <Field label={`Weaknesses (${weaknesses.length})`}>
        <div className="weak-list">
          {weaknesses.map((w) => (
            <div key={w.id} className="weak-item">
              <input
                className="text-input text-input--sm"
                value={w.text}
                onChange={(e) =>
                  setAll(weaknesses.map((x) => (x.id === w.id ? { ...x, text: e.target.value } : x)))
                }
              />
              <label className="weak-killer" title="The one that sinks it (max one)">
                <input
                  type="checkbox"
                  checked={w.isKiller ?? false}
                  onChange={(e) =>
                    setAll(
                      weaknesses.map((x) => ({
                        ...x,
                        isKiller: x.id === w.id ? e.target.checked : false,
                      })),
                    )
                  }
                />
                killer
              </label>
              <button
                className="weak-del"
                onClick={() => setAll(weaknesses.filter((x) => x.id !== w.id))}
                aria-label="Remove weakness"
              >
                ×
              </button>
            </div>
          ))}
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => setAll([...weaknesses, { id: uid('w'), text: '' }])}
          >
            + Add weakness
          </button>
        </div>
      </Field>
    )
  }

  function EdgeFields({ edge }: { edge: MapEdge }) {
    const update = (patch: Partial<MapEdge>) => actions.updateEdge(edge.id, patch)
    const fromNode = state.nodes.find((n) => n.id === edge.from)
    const toNode = state.nodes.find((n) => n.id === edge.to)
    return (
      <div className="inspector-body">
        <div className="edge-ends">
          <span className="edge-end">{fromNode?.title ?? edge.from}</span>
          <span className="edge-arrow">→</span>
          <span className="edge-end">{toNode?.title ?? edge.to}</span>
        </div>

        <Field label="Mechanism (verb phrase)">
          <input
            className="text-input"
            value={edge.mechanism ?? ''}
            placeholder="e.g. lowers the cost of"
            onChange={(e) => update({ mechanism: e.target.value })}
          />
        </Field>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={edge.isEssentialStep ?? false}
            onChange={(e) => update({ isEssentialStep: e.target.checked })}
          />
          <span>Essential step — if blocked, the pathway breaks</span>
        </label>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={edge.isBottleneck ?? false}
            onChange={(e) => update({ isBottleneck: e.target.checked })}
          />
          <span>Bottleneck — chosen leverage point</span>
        </label>

        <SliderField
          label="Load-bearing score"
          value={edge.loadBearingScore ?? 0}
          onChange={(v) => update({ loadBearingScore: v })}
        />
        <SliderField
          label="Actionable score"
          value={edge.actionableScore ?? 0}
          onChange={(v) => update({ actionableScore: v })}
        />
      </div>
    )
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
    </label>
  )
}

function SliderField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <label className="field">
      <span className="field-label">
        {label} <span className="field-value">{value.toFixed(2)}</span>
      </span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
