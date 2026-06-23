# GIA Drill — Design Spec

**Date:** 2026-06-23
**Status:** Approved

## Goal
A local, client-side web app for drilling Thomas GIA–style aptitude tests (the
General Intelligence Assessment used in Canonical's hiring). Runs on localhost,
deployable to GitHub Pages. No backend, no auth, no DB. All questions are
**procedurally generated original items** in the GIA style (not copies of any
real test), so supply is effectively infinite.

## Stack
- Vite + React + TypeScript + Tailwind CSS
- Pure client-side. Test history persisted in `localStorage`.
- `npm install && npm run dev` serves cleanly on localhost.
- Deployable to GitHub Pages via HashRouter + GitHub Actions.

## Architecture
Pure client-side SPA. Routing via **HashRouter** (works on Pages subpaths, no
404 on refresh). Per-session state in React; completed sessions persisted to
`localStorage` under a versioned key.

```
src/
  generators/         # one module per subtest, all pure functions
    types.ts          # shared Item, Difficulty, GenResult, SubtestId
    rng.ts            # seedable PRNG -> deterministic, testable generators
    reasoning.ts
    perceptual.ts
    numberSpeed.ts
    wordMeaning.ts
    spatial.ts
    lexicon.json      # 300+ words: synonym clusters + antonym pairs
    index.ts          # registry: SubtestId -> { generate, label, instructions }
  engine/             # session runner (fixed-count vs timed), scoring
  pages/              # Home, Practice, Mock, Review, History
  components/         # QuestionCard, Timer, OptionList, ResultBar, Sparkline
  lib/storage.ts      # localStorage history read/write (versioned)
  constants.ts        # mock defaults, timers, counts — single source of truth
```

## Generator contract
Every generator is a pure function `generate(difficulty, rng) => Item`.

```ts
type Difficulty = 1 | 2 | 3
type SubtestId = 'reasoning' | 'perceptual' | 'numberSpeed' | 'wordMeaning' | 'spatial'

interface Item {
  subtest: SubtestId
  prompt: string                 // text prompt
  render?: SvgSpec               // optional inline-SVG payload (Spatial)
  options: string[] | SvgSpec[]  // text or SVG candidates
  correctIndex?: number          // single-answer items
  correctSet?: number[]          // multi-answer items ("how many match")
  explanation: string            // one-line rationale for the review screen
  meta: Record<string, unknown>
}
```

An injected `rng` (seedable PRNG) keeps generators pure and deterministic —
essential for unit tests that prove the marked answer is correct and unambiguous.

## The five subtest generators

1. **Reasoning** (verbal/relational logic). 2–4 random-named actors and a
   relation (faster/slower, taller/shorter, older/younger…). Build a consistent
   transitive ordering. Phrase 1–3 statements, optionally with negations
   ("X is not as tall as Y"). Ask a superlative ("Who is tallest?") or a
   relational yes/no ("Is X older than Z?"). Options = actors (+ "Can't tell"
   where valid). Difficulty: more actors, more negations, indirect chains.

2. **Perceptual Speed** (letter-pair matching). Row of pairs e.g. `A a | B q |
   r R | M m`. A pair matches if both are the SAME letter ignoring case. Ask
   "How many pairs match?" (0–N) or single pair same/different. Difficulty: more
   pairs, more case-mixing, similar-looking letters.

3. **Number Speed & Accuracy**. Three 2-digit numbers; two are numerically
   closer, one is the outlier. Ask which is FURTHEST from the other two.
   Generated with a clear, unambiguous gap. Options = the three numbers.
   Difficulty: smaller gaps, tighter clustering.

4. **Word Meaning**. Curated JSON lexicon (300+ words) in synonym/meaning
   clusters + antonym pairs. Items: show 3–4 words, ask which two are closest in
   meaning OR which is the odd one out OR which is the opposite. Difficulty:
   subtler distinctions, near-synonym distractors.

5. **Spatial Visualization**. Inline SVG shapes. One asymmetric base shape
   (irregular polygon / arrow / L-shape, no reflective symmetry). 4–5
   candidates: correct = ROTATIONS of base (rotate transform); distractors =
   REFLECTIONS (scaleX(-1)) and rotated reflections. Ask "Which is the same as
   the original, just rotated?" (single) plus harder "How many are rotations
   (not mirror images)?". Difficulty: more candidates, subtler asymmetry, more
   rotation angles.

## App flow
- **Home**: single-subtest practice OR full GIA mock; difficulty 1–3; for
  practice choose *fixed count* or *N-minute speed mode* + instant-feedback toggle.
- **Practice**: continuous stream, keyboard-first (1–4 / A–D answer, auto-advance;
  Enter to continue past feedback) AND tap-to-answer on touch. Visible countdown
  in timed mode.
- **Mock**: all five subtests back-to-back, each its own countdown + question
  count from `constants.ts` (defaults ≈30 items / a few min each), with
  inter-subtest "ready?" screens.
- **Review**: every item — your answer, correct answer, one-line explanation.
  Reasoning/Spatial get the richest explanations.
- **History**: past sessions from localStorage + simple per-subtest trend
  (inline-SVG sparkline, no chart lib).

## Scoring
Per subtest: correct count, accuracy %, speed (questions/min), and an explicit
**accuracy × speed** framing so the GIA tradeoff is visible. Mock shows
per-subtest breakdown + overall summary.

## Mobile & responsiveness
- Viewport meta tag; responsive Tailwind layouts (single column on mobile).
- Large tap-to-answer option targets — touch is a first-class input alongside
  keyboard. Option buttons show both their number/letter hotkey and are tappable.
- Responsive SVG sizing for Spatial candidates (grid reflows on small screens).
- Timer and chrome scale down; no hover-only affordances.

## Hosting
- `vite.config.ts` `base` set for Pages project path; HashRouter avoids refresh 404s.
- `.github/workflows/deploy.yml`: build on push to `main`, deploy `dist/` to
  GitHub Pages. User enables Pages → "GitHub Actions" once; pushes auto-deploy.

## Testing
Vitest. Each generator tested across difficulties 1–3 asserting: the marked
answer satisfies the item's own rule (Number Speed outlier truly furthest;
Perceptual match count exact; Spatial "rotation" answers are rotations and
distractors are reflections; Reasoning ordering consistent), and that the answer
is unique (no ambiguous items). Deterministic via seeded rng.

## Polish
Dark mode default, large readable type, generous spacing, minimal chrome,
visible countdown timer. Distraction-free focus tool. Each generator in its own
module, trivially extendable via the registry.
