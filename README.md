# XLab Meta Track — the "living map" prototype

A clickable, single-session prototype for an internal course-design review. It
demonstrates one pedagogical idea: a learner's threat model and theory of change
live on a **single, continuously accessible map** (nodes + directed edges), and
**every exercise mutates that map**. As the learner moves through the module, the
map grows from an empty canvas into a complete chain — from a catastrophic risk,
through a causal pathway and a bottleneck, into an intervention, its logic model,
its evidence, and its operationalization.

## Live demo

Hosted via GitHub Pages: **<https://shirvani-purusha.github.io/interactivemap/>**
(published automatically from `main` by `.github/workflows/deploy.yml`).

## Run it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default <http://localhost:5173>). It opens
straight to the map screen — no further setup, no backend, no accounts, no
network calls. State is mirrored to `localStorage`, so the map survives a reload.

> Requires Node 18+ (any recent Node works).

## What to click first

1. **Load sample chain** (top right) to see the finished map end-to-end — a
   complete, illustrative threat-model → theory-of-change.
2. Click any **node or edge** to inspect it in the right-hand drawer; every field
   is editable and edits re-render the map live.
3. Press **Step-through** to watch the map build itself exercise by exercise —
   each exercise's additions flash **blue** (a "NEW" badge + a one-time pulse),
   then settle as the next begins. This is the core idea, made visible.
4. **Reset** (with confirm) clears the map to empty.
5. To build it yourself: Reset, then run **Exercise 1 · Risk Prioritization** from
   the left rail and watch the first node land. Exercises unlock in chain order as
   their prerequisites complete (Exercise 6, the redteam, unlocks right after 1).

## The one idea: the map is the through-line

- **Every exercise's output is a typed mutation of the map** — an added node, an
  added directed edge, a label, a tag, or a score. Nothing an exercise produces
  lives anywhere except the shared map store.
- **Additions made by the most recent exercise render in blue.** When an exercise
  completes, the elements it created get a blue border, a small "NEW" badge, and a
  one-time pulse. When the next exercise begins, those flags clear and the
  elements settle into their normal type colour. That's how the change is seen.

## The exercises

| # | Exercise | Writes to the map |
|---|----------|-------------------|
| 1 | Risk Prioritization | the single `risk` node (placed by scope × probability) |
| 2 | Threat Pathway | capability nodes + directed edges into the risk, one flagged the essential step |
| 3 | Bottleneck Finder | `isBottleneck` + scores on the chosen edge; spawns the `intervention`, attached at the bottleneck |
| 4 | Theory of Change | one `logic` node per filled logic-model cell |
| 5 | Evidence Mapper | `evidence` nodes on the risk and the intervention (≥1 disconfirmer required) |
| 6 | Threat-Model Redteam | ranked `weaknesses` on the risk (killer flagged), load-bearing `assumption` nodes, an `externalFactor` from the flip condition |
| 7 | Operationalization | the `opObject → opThreshold → opObligation → verification → enforcement` sub-chain + a trust assumption |

Exercises are **wired into each other**: the bottleneck edge chosen in Exercise 3
is the edge the intervention attaches to, and the Redteam (Exercise 6) reads the
learner's actual risk and intervention text.

### Exercise 6 is the showpiece

A single-player, asynchronous redteam whose pedagogy lives in **commitment**:
three acts (Pre-mortem → Interrogation → Verdict), each **locks read-only when
committed**, and the next act stays hidden until the previous one commits — so you
can't quietly tidy an earlier answer to fit. The killer bucket accepts at most one
weakness, the confidence slider shows the chain "capped" at the weakest-link value,
and a structural self-debrief surfaces only the checks that fire. **Restart
exercise** clears its working state (and its map writes) so you can run it again.

## On the "checks"

There are **no LLM calls and no claim of grading quality**. Where the prototype
"checks" the learner's work, it does **structural pattern matching on the
learner's own structured inputs only** — did they tag a field, did they rank to
exactly one, is a slider above a threshold, is a required field empty. These are
honest structural nudges, not judgements of understanding. The code says so in
comments at each check.

## Sample content is illustrative

Every scenario, number, and threshold in the sample chain is **generic and
labelled a placeholder** — not a real or recommended figure. This models the
honesty the track teaches.

## Tech

- **Vite + React + TypeScript.** Plain CSS with custom-property tokens (no Tailwind).
- **Hand-rolled SVG** for the graph — no graph/diagram/physics library, no DnD
  library, no component or icon package. Icons are small inline SVGs; dragging
  (canvas pan, plot tokens, killer bucket, node repositioning) uses pointer events.
- **One shared store** via React Context + `useReducer`, mirrored to
  `localStorage`. Exercises read from and write to this single source of truth.

### Project structure

```
src/
  types.ts                 data model (exact types from the brief)
  store/                   reducer + context + localStorage
  data/sampleData.ts       the illustrative chain, as ordered batches
  layout/layout.ts         deterministic layout (no physics)
  components/              canvas, nodes, edges, logic grid, inspector, rail, toolbar, plot plane, mini-map
  exercises/               the 7 exercise workspaces + overlay + registry
```
