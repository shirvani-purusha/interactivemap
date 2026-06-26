// Tiny unique-id helper. A monotonic counter combined with a time seed is more
// than enough for a single-session prototype (no persistence collisions in
// practice, and ids are also namespaced by a prefix).
let counter = 0
const seed = Date.now().toString(36)

export function uid(prefix = 'id'): string {
  counter += 1
  return `${prefix}-${seed}-${counter}`
}
