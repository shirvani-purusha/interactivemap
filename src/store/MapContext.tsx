import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import type { MapEdge, MapNode, MapState, Weakness } from '../types'
import { type Action, emptyState, reducer } from './reducer'

// ---------------------------------------------------------------------------
// One shared map store via React Context + useReducer (brief, section 3).
// Exercises do NOT get private copies of the data — they read from and write to
// this single store. The store is mirrored to localStorage so the map survives
// a page reload. This is a local-only prototype, so localStorage is wanted here.
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'living-map-v1'

function loadInitial(): MapState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as MapState
    // Light shape validation — never throw on a corrupt cache, just start empty.
    if (!parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
      return emptyState()
    }
    return {
      nodes: parsed.nodes,
      edges: parsed.edges,
      completedExercises: parsed.completedExercises ?? [],
      sessionStep: parsed.sessionStep ?? 0,
    }
  } catch {
    return emptyState()
  }
}

// Bound action creators so exercise / inspector code reads cleanly.
function makeActions(dispatch: Dispatch<Action>) {
  return {
    addNode: (node: MapNode) => dispatch({ type: 'addNode', node }),
    updateNode: (id: string, patch: Partial<MapNode>) =>
      dispatch({ type: 'updateNode', id, patch }),
    addEdge: (edge: MapEdge) => dispatch({ type: 'addEdge', edge }),
    updateEdge: (id: string, patch: Partial<MapEdge>) =>
      dispatch({ type: 'updateEdge', id, patch }),
    addWeakness: (nodeId: string, weakness: Weakness) =>
      dispatch({ type: 'addWeakness', nodeId, weakness }),
    setWeaknesses: (nodeId: string, weaknesses: Weakness[]) =>
      dispatch({ type: 'setWeaknesses', nodeId, weaknesses }),
    removeByExercise: (exerciseId: string) =>
      dispatch({ type: 'removeByExercise', exerciseId }),
    beginExercise: (exerciseId: string) => dispatch({ type: 'beginExercise', exerciseId }),
    completeExercise: (exerciseId: string) =>
      dispatch({ type: 'completeExercise', exerciseId }),
    clearNewFlags: () => dispatch({ type: 'clearNewFlags' }),
    loadSample: () => dispatch({ type: 'loadSample' }),
    reset: () => dispatch({ type: 'reset' }),
  }
}

export type MapActions = ReturnType<typeof makeActions>

interface MapStore {
  state: MapState
  dispatch: Dispatch<Action>
  actions: MapActions
}

const MapStoreContext = createContext<MapStore | null>(null)

export function MapProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitial)

  // Mirror every change to localStorage.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Quota / private-mode failures are non-fatal for a prototype.
    }
  }, [state])

  const actions = useMemo(() => makeActions(dispatch), [dispatch])
  const value = useMemo(() => ({ state, dispatch, actions }), [state, dispatch, actions])

  return <MapStoreContext.Provider value={value}>{children}</MapStoreContext.Provider>
}

export function useMapStore(): MapStore {
  const ctx = useContext(MapStoreContext)
  if (!ctx) throw new Error('useMapStore must be used within <MapProvider>')
  return ctx
}

// Convenience selectors used throughout the app.
export function useRiskNode(): MapNode | undefined {
  const { state } = useMapStore()
  return state.nodes.find((n) => n.kind === 'risk')
}

export function useInterventionNode(): MapNode | undefined {
  const { state } = useMapStore()
  return state.nodes.find((n) => n.kind === 'intervention')
}
