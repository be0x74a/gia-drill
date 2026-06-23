# GIA Drill

A local, fully client-side drill app for practising Thomas GIA-style aptitude tests. Every item is a procedurally generated **original** (not a copy of any real test), and the app emphasises the GIA **speed + accuracy tradeoff** that the real assessment rewards.

It covers five subtests:

- **Reasoning**
- **Perceptual Speed**
- **Number Speed & Accuracy**
- **Word Meaning**
- **Spatial Visualization**

Because items are *generated* rather than stored, the question supply is effectively infinite — you never run out of fresh practice material.

## Quick start

```bash
npm install
npm run dev
```

The dev server runs at http://localhost:5173.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server (http://localhost:5173). |
| `npm run build` | Type-check (`tsc -b`) and produce a production build in `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run test` | Run the test suite once (Vitest). |

## Features

- **Single-subtest practice** — choose a fixed item count or a timed speed mode, with optional instant feedback after each answer.
- **Full timed GIA mock** — runs all five subtests back-to-back with per-subtest timers.
- **Keyboard-first** — answer with `1`–`4` / `A`–`D` and confirm with `Enter`; also fully touch / mobile friendly.
- **Dark mode**.
- **History** — results are saved to `localStorage` with a per-subtest trend (sparkline).
- **Difficulty 1–3** for both practice and mock.

## Configuration

`src/constants.ts` is the single source of truth for tunable settings:

- `MOCK_CONFIG` — per-subtest item counts and timers for the full mock.
- `PRACTICE_DEFAULTS` — default mode, count, seconds, difficulty, and instant-feedback for practice runs.
- `MOCK_DIFFICULTY_DEFAULT` — default difficulty for the mock.

Edit that file to change how long sessions run or how many items they contain.

## Project structure

```
src/
├── generators/   # procedural item generators (one per subtest) + RNG, lexicon, types
├── engine/       # session/run state, scoring, useSubtestRun hook
├── components/   # reusable UI (QuestionCard, OptionList, Timer, ScoreBar, Sparkline, Shell, ...)
├── pages/        # routed views (Home, Practice, Mock, RunView, Review, History)
└── lib/          # localStorage history persistence
```

## Deployment (GitHub Pages)

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds the app and deploys it to GitHub Pages. Manual runs are also available via the **Run workflow** button (`workflow_dispatch`).

### One-time setup (required)

In the GitHub repository, go to **Settings → Pages → Build and deployment → Source** and set it to **"GitHub Actions"**. This only needs to be done once.

After that, the site deploys automatically on every push to `main` at:

**https://be0x74a.github.io/gia-drill/**

The app uses `HashRouter` (and `base: './'` in `vite.config.ts`), so deep links and page refreshes work correctly on the project subpath.
