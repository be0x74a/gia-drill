import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Shell from '../components/Shell'
import { SUBTESTS, SUBTEST_ORDER } from '../generators'
import type { Difficulty, SubtestId } from '../generators/types'
import { MOCK_CONFIG, PRACTICE_DEFAULTS } from '../constants'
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

  const totalMockQuestions = MOCK_CONFIG.reduce((n, c) => n + c.count, 0)
  const totalMockSeconds = MOCK_CONFIG.reduce((n, c) => n + c.seconds, 0)

  return (
    <Shell
      right={
        <Link
          to="/history"
          className="rounded-lg px-3 py-1.5 text-sm text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100"
        >
          History
        </Link>
      }
    >
      <div className="space-y-10">
        <section className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight">Drill your GIA</h1>
          <p className="text-neutral-400 leading-relaxed">
            The General Intelligence Assessment rewards both speed and accuracy. Practice
            individual subtests to build pace, or run a full timed mock to see where you
            stand. Answer fast, but answer right — the score below shows the tradeoff.
          </p>
        </section>

        {/* Difficulty */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Difficulty
          </h2>
          <div className="flex gap-2">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                aria-pressed={difficulty === d}
                className={`flex-1 rounded-xl border px-4 py-3 text-center transition-colors ${
                  difficulty === d
                    ? 'border-indigo-500 bg-indigo-950/50 text-indigo-100 ring-1 ring-indigo-500'
                    : 'border-neutral-700 bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
                }`}
              >
                <div className="text-base font-semibold">{DIFFICULTY_LABELS[d]}</div>
                <div className="text-xs text-neutral-500">Level {d}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Practice */}
        <section className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-5">
          <h2 className="text-lg font-semibold">Practice a subtest</h2>

          <div className="space-y-2">
            <label className="text-sm text-neutral-400">Subtest</label>
            <div className="grid gap-2">
              {SUBTEST_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSubtest(id)}
                  aria-pressed={subtest === id}
                  className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                    subtest === id
                      ? 'border-indigo-500 bg-indigo-950/50 ring-1 ring-indigo-500'
                      : 'border-neutral-700 bg-neutral-900 hover:bg-neutral-800'
                  }`}
                >
                  <div className="font-medium">{SUBTESTS[id].label}</div>
                  <div className="text-xs text-neutral-500 line-clamp-2">
                    {SUBTESTS[id].instructions}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Mode */}
          <div className="space-y-2">
            <label className="text-sm text-neutral-400">Mode</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('count')}
                aria-pressed={mode === 'count'}
                className={`flex-1 rounded-xl border px-4 py-2.5 transition-colors ${
                  mode === 'count'
                    ? 'border-indigo-500 bg-indigo-950/50 ring-1 ring-indigo-500'
                    : 'border-neutral-700 bg-neutral-900 hover:bg-neutral-800'
                }`}
              >
                Fixed count
              </button>
              <button
                type="button"
                onClick={() => setMode('timed')}
                aria-pressed={mode === 'timed'}
                className={`flex-1 rounded-xl border px-4 py-2.5 transition-colors ${
                  mode === 'timed'
                    ? 'border-indigo-500 bg-indigo-950/50 ring-1 ring-indigo-500'
                    : 'border-neutral-700 bg-neutral-900 hover:bg-neutral-800'
                }`}
              >
                Timed
              </button>
            </div>
          </div>

          {mode === 'count' ? (
            <div className="space-y-2">
              <label htmlFor="count" className="text-sm text-neutral-400">
                Number of questions
              </label>
              <input
                id="count"
                type="number"
                min={1}
                max={200}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-2.5 text-lg text-neutral-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor="seconds" className="text-sm text-neutral-400">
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
                className="w-full rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-2.5 text-lg text-neutral-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3">
            <span>
              <span className="font-medium">Instant feedback</span>
              <span className="block text-xs text-neutral-500">
                Show correct/incorrect after each answer.
              </span>
            </span>
            <input
              type="checkbox"
              checked={instantFeedback}
              onChange={(e) => setInstantFeedback(e.target.checked)}
              className="h-5 w-5 accent-indigo-500"
            />
          </label>

          <button
            type="button"
            onClick={startPractice}
            className="w-full rounded-xl bg-indigo-600 px-4 py-3.5 text-lg font-semibold text-white transition-colors hover:bg-indigo-500"
          >
            Start practice
          </button>
        </section>

        {/* Mock */}
        <section className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-5">
          <h2 className="text-lg font-semibold">Full GIA mock</h2>
          <p className="text-sm text-neutral-400">
            All {MOCK_CONFIG.length} subtests, back-to-back and timed — about{' '}
            {totalMockQuestions} questions in {fmtMinutes(totalMockSeconds)}. No feedback
            until the end, just like the real thing.
          </p>
          <ul className="space-y-1 text-sm text-neutral-500">
            {MOCK_CONFIG.map((c) => (
              <li key={c.subtest} className="flex justify-between">
                <span>{SUBTESTS[c.subtest].label}</span>
                <span className="tabular-nums">
                  {c.count} Q / {fmtMinutes(c.seconds)}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={startMock}
            className="w-full rounded-xl border border-indigo-500 bg-indigo-950/40 px-4 py-3.5 text-lg font-semibold text-indigo-100 transition-colors hover:bg-indigo-900/40"
          >
            Start full mock
          </button>
        </section>
      </div>
    </Shell>
  )
}
