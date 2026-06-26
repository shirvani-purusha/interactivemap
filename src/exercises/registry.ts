// ---------------------------------------------------------------------------
// Exercise registry — the chain order, titles, and prerequisites that drive the
// module rail (skill tree) and the "Added by …" provenance line in the inspector.
//
// Unlock rule: an exercise is available when its prerequisite is complete.
// Exercise 6 (Redteam) is available as soon as Exercise 1 is done, since you can
// redteam a threat model before building the solution. The rest are linear.
// ---------------------------------------------------------------------------

export interface ExerciseDef {
  id: string
  n: number // display number in the rail
  title: string
  short: string // very short label
  prereq: string | null // id that must be complete to unlock
  stretch?: boolean
}

export const EXERCISES: ExerciseDef[] = [
  { id: 'ex1', n: 1, title: 'Risk Prioritization', short: 'Risk', prereq: null },
  { id: 'ex2', n: 2, title: 'Threat Pathway', short: 'Pathway', prereq: 'ex1' },
  { id: 'ex3', n: 3, title: 'Bottleneck Finder', short: 'Bottleneck', prereq: 'ex2' },
  { id: 'ex4', n: 4, title: 'Theory of Change', short: 'ToC', prereq: 'ex3' },
  { id: 'ex5', n: 5, title: 'Evidence Mapper', short: 'Evidence', prereq: 'ex4' },
  { id: 'ex6', n: 6, title: 'Threat-Model Redteam', short: 'Redteam', prereq: 'ex1' },
  { id: 'ex7', n: 7, title: 'Operationalization', short: 'Operate', prereq: 'ex4', stretch: true },
]

export const EXERCISE_BY_ID: Record<string, ExerciseDef> = Object.fromEntries(
  EXERCISES.map((e) => [e.id, e]),
)

export function exerciseTitle(id: string | undefined): string {
  if (!id) return 'Unknown'
  return EXERCISE_BY_ID[id]?.title ?? id
}

export type ExerciseStatus = 'locked' | 'available' | 'inProgress' | 'complete'

export function exerciseStatus(
  def: ExerciseDef,
  completed: string[],
  openId: string | null,
): ExerciseStatus {
  if (completed.includes(def.id)) return 'complete'
  if (openId === def.id) return 'inProgress'
  const unlocked = def.prereq === null || completed.includes(def.prereq)
  return unlocked ? 'available' : 'locked'
}
