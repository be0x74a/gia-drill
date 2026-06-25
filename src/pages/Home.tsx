import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Shell from '../components/Shell'
import { SUBTESTS, SUBTEST_ORDER } from '../generators'
import type { Difficulty, SubtestId } from '../generators/types'
import { MOCK_CONFIG, PRACTICE_DEFAULTS } from '../constants'
import { PRACTICE_COUNT } from '../exam/config'
import type { MockConfigState, PracticeConfig } from './types'

const DIFFICULTIES: Difficulty[] = [1, 2, 3]
const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  1: 'Easy',
  2: 'Medium',
  3: 'Hard',
}

function fmtMinutes(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (s === 0) return `${m} min`
  return `${m}m ${s}s`
}

const selectableCard =
  'rounded-xl border px-4 py-3 text-left transition-colors shadow-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

export default function Home() {
  const navigate = useNavigate()

  const [difficulty, setDifficulty] = useState<Difficulty>(PRACTICE_DEFAULTS.difficulty)
  const [subtest, setSubtest] = useState<SubtestId>(SUBTEST_ORDER[0])
  const [mode, setMode] = useState<'count' | 'timed'>(PRACTICE_DEFAULTS.mode)
  const [count, setCount] = useState(PRACTICE_DEFAULTS.count)
  const [seconds, setSeconds] = useState(PRACTICE_DEFAULTS.seconds)
  const [instantFeedback, setInstantFeedback] = useState(PRACTICE_DEFAULTS.instantFeedback)

  const startPractice = () => {
    const config: PracticeConfig = {
      subtest,
      difficulty,
      mode,
      count: Math.max(1, Math.floor(count) || PRACTICE_DEFAULTS.count),
      seconds: Math.max(10, Math.floor(seconds) || PRACTICE_DEFAULTS.seconds),
      instantFeedback,
    }
    navigate('/practice', { state: config })
  }

  const startMock = () => {
    const state: MockConfigState = { difficulty }
    navigate('/mock', { state })
  }

  const startExam = () => {
    const state: MockConfigState = { difficulty }
    navigate('/exam', { state })
  }

  const totalMockQuestions = MOCK_CONFIG.reduce((n, c) => n + c.count, 0)
  const totalMockSeconds = MOCK_CONFIG.reduce((n, c) => n + c.seconds, 0)

  return (
    <Shell
      right={
        <Link
          to="/history"
          className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-accent-soft hover:text-ink"
        >
          History
        </Link>
      }
    >
      <div className="space-y-12">
        <section className="space-y-4">
          <h1 className="font-display text-4xl font-semibold leading-tight text-ink md:text-5xl">
            Drill your GIA
          </h1>
          <p className="max-w-prose leading-relaxed text-muted">
            The General Intelligence Assessment rewards both speed and accuracy. Practice
            individual subtests to build pace, or run a full timed mock to see where you
            stand. Answer fast, but answer right — the score below shows the tradeoff.
          </p>
        </section>

        {/* Difficulty */}
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">
            Difficulty
          </h2>
          <div className="flex gap-2">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                aria-pressed={difficulty === d}
                className={`flex-1 text-center ${selectableCard} ${
                  difficulty === d
                    ? 'border-accent bg-accent-soft text-ink'
                    : 'border-border bg-surface text-muted hover:border-accent/60'
                }`}
              >
                <div className="text-base font-semibold text-ink">
                  {DIFFICULTY_LABELS[d]}
                </div>
                <div className="text-xs text-faint">Level {d}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Booklet exam — faithful recreation of the real assessment UI */}
        <section className="space-y-4 rounded-2xl border-2 border-accent/40 bg-accent-soft p-6 shadow-soft">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
              New
            </span>
            <h2 className="font-display text-2xl text-ink">Booklet exam</h2>
          </div>
          <p className="text-sm leading-relaxed text-muted">
            The full assessment styled and paced like the official Aptitude
            booklet: each task is introduced, you get {PRACTICE_COUNT} practice
            items, then a timed run with answer boxes you point and click —
            including the Reasoning “study, then the statement disappears” step. Mobile
            friendly, no keyboard needed.
          </p>
          <button
            type="button"
            onClick={startExam}
            className="min-h-[3rem] w-full rounded-xl bg-accent px-4 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Start booklet exam
          </button>
        </section>

        {/* Practice */}
        <section className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-soft">
          <h2 className="font-display text-2xl text-ink">Practice a subtest</h2>

          <div className="space-y-2">
            <span className="text-sm text-muted">Subtest</span>
            <div className="grid gap-2">
              {SUBTEST_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSubtest(id)}
                  aria-pressed={subtest === id}
                  className={`${selectableCard} ${
                    subtest === id
                      ? 'border-accent bg-accent-soft'
                      : 'border-border bg-raised hover:border-accent/60'
                  }`}
                >
                  <div className="font-medium text-ink">{SUBTESTS[id].label}</div>
                  <div className="line-clamp-2 text-xs text-faint">
                    {SUBTESTS[id].instructions}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Mode */}
          <div className="space-y-2">
            <span className="text-sm text-muted">Mode</span>
            <div className="flex gap-2">
              {(['count', 'timed'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={`flex-1 rounded-xl border px-4 py-2.5 font-medium transition-colors shadow-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    mode === m
                      ? 'border-accent bg-accent-soft text-ink'
                      : 'border-border bg-raised text-muted hover:border-accent/60'
                  }`}
                >
                  {m === 'count' ? 'Fixed count' : 'Timed'}
                </button>
              ))}
            </div>
          </div>

          {mode === 'count' ? (
            <div className="space-y-2">
              <label htmlFor="count" className="text-sm text-muted">
                Number of questions
              </label>
              <input
                id="count"
                type="number"
                min={1}
                max={200}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-lg text-ink focus:border-accent focus:outline-none"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor="seconds" className="text-sm text-muted">
                Time limit (seconds)
              </label>
              <input
                id="seconds"
                type="number"
                min={10}
                max={3600}
                step={10}
                value={seconds}
                onChange={(e) => setSeconds(Number(e.target.value))}
                className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-lg text-ink focus:border-accent focus:outline-none"
              />
            </div>
          )}

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-raised px-4 py-3">
            <span>
              <span className="font-medium text-ink">Instant feedback</span>
              <span className="block text-xs text-faint">
                Show correct/incorrect after each answer.
              </span>
            </span>
            <input
              type="checkbox"
              checked={instantFeedback}
              onChange={(e) => setInstantFeedback(e.target.checked)}
              className="h-5 w-5 accent-[var(--accent)]"
            />
          </label>

          <button
            type="button"
            onClick={startPractice}
            className="min-h-[3rem] w-full rounded-xl bg-accent px-4 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Start practice
          </button>
        </section>

        {/* Mock */}
        <section className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-soft">
          <h2 className="font-display text-2xl text-ink">Full GIA mock</h2>
          <p className="text-sm leading-relaxed text-muted">
            All {MOCK_CONFIG.length} subtests, back-to-back and timed — about{' '}
            {totalMockQuestions} questions in {fmtMinutes(totalMockSeconds)}. No feedback
            until the end, just like the real thing.
          </p>
          <ul className="space-y-1.5 text-sm text-muted">
            {MOCK_CONFIG.map((c) => (
              <li key={c.subtest} className="flex justify-between">
                <span>{SUBTESTS[c.subtest].label}</span>
                <span className="font-mono text-faint tabular-nums">
                  {c.count} Q / {fmtMinutes(c.seconds)}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={startMock}
            className="min-h-[3rem] w-full rounded-xl border border-accent bg-accent-soft px-4 text-lg font-semibold text-accent-strong shadow-soft transition-colors hover:bg-accent hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Start full mock
          </button>
        </section>
      </div>
    </Shell>
  )
}
