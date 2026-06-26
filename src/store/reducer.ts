import type { MapEdge, MapNode, MapState, Weakness } from '../types'
import { buildSampleState } from '../data/sampleData'

// ---------------------------------------------------------------------------
// The reducer is the heart of the prototype. Every exercise output is a typed
// mutation dispatched here. The `isNew` lifecycle is the engine of the
// blue-highlight feature:
//   - beginExercise() clears all isNew flags (last exercise's additions settle)
//   - an exercise sets isNew=true on whatever it creates
//   - those stay blue until the next beginExercise()
// ---------------------------------------------------------------------------

export type Action =
  | { type: 'addNode'; node: MapNode }
  | { type: 'updateNode'; id: string; patch: Partial<MapNode> }
  | { type: 'addEdge'; edge: MapEdge }
  | { type: 'updateEdge'; id: string; patch: Partial<MapEdge> }
  | { type: 'addWeakness'; nodeId: string; weakness: Weakness }
  | { type: 'setWeaknesses'; nodeId: string; weaknesses: Weakness[] }
  | { type: 'removeByExercise'; exerciseId: string }
  | { type: 'beginExercise'; exerciseId: string }
  | { type: 'completeExercise'; exerciseId: string }
  | { type: 'clearNewFlags' }
  | { type: 'loadSample' }
  | { type: 'reset' }

export function emptyState(): MapState {
  return { nodes: [], edges: [], completedExercises: [], sessionStep: 0 }
}

function clearNew(state: MapState): MapState {
  return {
    ...state,
    nodes: state.nodes.map((n) => (n.isNew ? { ...n, isNew: false } : n)),
    edges: state.edges.map((e) => (e.isNew ? { ...e, isNew: false } : e)),
  }
}

export function reducer(state: MapState, action: Action): MapState {
  switch (action.type) {
    case 'addNode':
      // Guard against duplicate ids (re-running an exercise reuses stable ids
      // for singletons like the risk / intervention so cross-references survive).
      if (state.nodes.some((n) => n.id === action.node.id)) {
        return {
          ...state,
          nodes: state.nodes.map((n) => (n.id === action.node.id ? action.node : n)),
        }
      }
      return { ...state, nodes: [...state.nodes, action.node] }

    case 'updateNode':
      return {
        ...state,
        nodes: state.nodes.map((n) => (n.id === action.id ? { ...n, ...action.patch } : n)),
      }

    case 'addEdge':
      if (state.edges.some((e) => e.id === action.edge.id)) {
        return {
          ...state,
          edges: state.edges.map((e) => (e.id === action.edge.id ? action.edge : e)),
        }
      }
      return { ...state, edges: [...state.edges, action.edge] }

    case 'updateEdge':
      return {
        ...state,
        edges: state.edges.map((e) => (e.id === action.id ? { ...e, ...action.patch } : e)),
      }

    case 'addWeakness':
      return {
        ...state,
        nodes: state.nodes.map((n) =>
          n.id === action.nodeId
            ? { ...n, weaknesses: [...(n.weaknesses ?? []), action.weakness] }
            : n,
        ),
      }

    case 'setWeaknesses':
      return {
        ...state,
        nodes: state.nodes.map((n) =>
          n.id === action.nodeId ? { ...n, weaknesses: action.weaknesses } : n,
        ),
      }

    case 'removeByExercise': {
      // Remove every node + edge an exercise created (used by "Restart exercise"
      // so a re-run does not duplicate). Cascade: drop edges that would dangle.
      const removedNodeIds = new Set(
        state.nodes.filter((n) => n.createdByExerciseId === action.exerciseId).map((n) => n.id),
      )
      const nodes = state.nodes.filter((n) => n.createdByExerciseId !== action.exerciseId)
      const edges = state.edges.filter(
        (e) =>
          e.createdByExerciseId !== action.exerciseId &&
          !removedNodeIds.has(e.from) &&
          !removedNodeIds.has(e.to),
      )
      return {
        ...state,
        nodes,
        edges,
        completedExercises: state.completedExercises.filter((id) => id !== action.exerciseId),
      }
    }

    case 'beginExercise':
      // Starting an exercise settles the previous exercise's blue additions.
      return clearNew(state)

    case 'completeExercise': {
      const already = state.completedExercises.includes(action.exerciseId)
      return {
        ...state,
        completedExercises: already
          ? state.completedExercises
          : [...state.completedExercises, action.exerciseId],
        sessionStep: state.sessionStep + 1,
      }
    }

    case 'clearNewFlags':
      return clearNew(state)

    case 'loadSample':
      // Populates the complete illustrative map so the end state is visible at
      // once. It is the settled state — nothing is flagged new (use Step-through
      // to watch it build with the blue pulse).
      return buildSampleState()

    case 'reset':
      return emptyState()

    default:
      return state
  }
}
