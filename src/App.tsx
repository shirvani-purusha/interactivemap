import { useState } from 'react'
import type { Selection } from './types'
import { MapProvider, useMapStore } from './store/MapContext'
import { sampleBatches } from './data/sampleData'
import { Toolbar } from './components/Toolbar'
import { ModuleRail } from './components/ModuleRail'
import { MapCanvas } from './components/MapCanvas'
import { Inspector } from './components/Inspector'
import { ExerciseHost } from './exercises/ExerciseHost'

export default function App() {
  return (
    <MapProvider>
      <AppShell />
    </MapProvider>
  )
}

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

function AppShell() {
  const { state, actions } = useMapStore()
  const [selection, setSelection] = useState<Selection>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [stepping, setStepping] = useState(false)
  const [stepLabel, setStepLabel] = useState<string | null>(null)

  function openExercise(id: string) {
    // Starting an exercise settles the previous exercise's blue additions.
    actions.beginExercise(id)
    setSelection(null)
    setOpenId(id)
  }

  function loadSample() {
    actions.loadSample()
    setSelection(null)
    setOpenId(null)
  }

  function reset() {
    if (!window.confirm('Clear the entire map? This removes all nodes, edges and progress.')) return
    actions.reset()
    setSelection(null)
    setOpenId(null)
  }

  // Step-through: a time-lapse of the map growing. It replays each exercise's
  // writes in order, using the REAL store actions, so each batch pulses blue and
  // the previous batch settles — exactly as a live run would.
  async function stepThrough() {
    if (stepping) return
    setStepping(true)
    setSelection(null)
    setOpenId(null)
    actions.reset()
    await delay(450)
    for (const batch of sampleBatches) {
      setStepLabel(batch.label)
      actions.clearNewFlags()
      for (const n of batch.nodes) actions.addNode({ ...n, isNew: true })
      for (const e of batch.edges) actions.addEdge({ ...e, isNew: true })
      for (const u of batch.edgeUpdates ?? []) actions.updateEdge(u.id, { ...u.patch, isNew: true })
      for (const w of batch.weaknessWrites ?? []) actions.setWeaknesses(w.nodeId, w.weaknesses)
      actions.completeExercise(batch.exerciseId)
      await delay(1000)
    }
    setStepping(false)
    setStepLabel(null)
  }

  return (
    <div className="app">
      <Toolbar
        onStepThrough={stepThrough}
        onLoadSample={loadSample}
        onReset={reset}
        stepping={stepping}
        stepLabel={stepLabel}
      />
      <div className="app-body">
        <ModuleRail completed={state.completedExercises} openId={openId} onOpen={openExercise} />
        <MapCanvas selection={selection} onSelect={setSelection} />
        {selection && <Inspector selection={selection} onClose={() => setSelection(null)} />}
      </div>
      {openId && <ExerciseHost openId={openId} onClose={() => setOpenId(null)} />}
    </div>
  )
}
