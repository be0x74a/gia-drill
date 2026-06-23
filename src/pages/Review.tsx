import { Link, useLocation } from 'react-router-dom'
import Shell from '../components/Shell'
import ScoreBar from '../components/ScoreBar'
import { SUBTESTS } from '../generators'
import type { Item } from '../generators/types'
import type { AnsweredItem, SessionResult } from '../engine/session'
import { scoreSession } from '../engine/scoring'
import ShapeSvg from '../components/ShapeSvg'

function correctIndicesOf(item: Item): number[] {
  if (item.correctSet !== undefined) return item.correctSet
  if (item.correctIndex !== undefined) return [item.correctIndex]
  return []
}

function labelsFor(item: Item, indices: number[] | null): string {
  if (indices === null || indices.length === 0) return '—'
  return indices.map((i) => item.options[i]).join(', ')
}

function SvgGroup({ item, indices }: { item: Item; indices: number[] | null }) {
  if (!item.optionSvgs || indices === null || indices.length === 0) return null
  return (
    <span className="inline-flex items-center gap-1 align-middle text-neutral-200">
      {indices.map((i) =>
        item.optionSvgs![i] ? (
          <ShapeSvg key={i} spec={item.optionSvgs![i]} className="h-12 w-12" />
        ) : null,
      )}
    </span>
  )
}

function ReviewRow({ answered }: { answered: AnsweredItem }) {
  const { item, selected, correct } = answered
  const correctIdx = correctIndicesOf(item)
  const hasSvg = !!item.optionSvgs

  return (
    <li
      className={`rounded-xl border p-4 ${
        correct
          ? 'border-green-900/60 bg-green-950/20'
          : 'border-red-900/60 bg-red-950/20'
      }`}
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <p className="text-sm text-neutral-200 break-words">{item.prompt}</p>
        <span
          className={`shrink-0 text-lg font-bold ${
            correct ? 'text-green-400' : 'text-red-400'
          }`}
          aria-label={correct ? 'correct' : 'incorrect'}
        >
          {correct ? '✓' : '✗'}
        </span>
      </div>

      {item.stimulusSvg ? (
        <div className="mb-2 flex items-center gap-2">
          <span className="text-xs uppercase tracking-wide text-neutral-500">Original:</span>
          <span className="inline-flex items-center text-neutral-100">
            <ShapeSvg spec={item.stimulusSvg} className="h-12 w-12" />
          </span>
        </div>
      ) : null}

      <dl className="space-y-1 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <dt className="text-neutral-500">Your answer:</dt>
          <dd className={correct ? 'text-green-300' : 'text-red-300'}>
            {selected === null ? '— (timed out)' : labelsFor(item, selected)}
          </dd>
          {hasSvg ? <SvgGroup item={item} indices={selected} /> : null}
        </div>
        {!correct ? (
          <div className="flex flex-wrap items-center gap-2">
            <dt className="text-neutral-500">Correct:</dt>
            <dd className="text-green-300">{labelsFor(item, correctIdx)}</dd>
            {hasSvg ? <SvgGroup item={item} indices={correctIdx} /> : null}
          </div>
        ) : null}
      </dl>

      {item.explanation ? (
        <p className="mt-2 border-t border-neutral-800 pt-2 text-xs text-neutral-400">
          {item.explanation}
        </p>
      ) : null}
    </li>
  )
}

export default function Review() {
  const location = useLocation()
  const result = location.state as SessionResult | null

  if (!result || !result.runs || result.runs.length === 0) {
    return (
      <Shell>
        <div className="space-y-4 text-center">
          <p className="text-neutral-400">No results to show.</p>
          <Link
            to="/"
            className="inline-block rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-500"
          >
            Back home
          </Link>
        </div>
      </Shell>
    )
  }

  const score = scoreSession(result)
  const overallPct = Math.round(score.overallAccuracy * 100)

  return (
    <Shell>
      <div className="space-y-8">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold">
            {result.kind === 'mock' ? 'Mock results' : 'Practice results'}
          </h1>
          <p className="text-sm text-neutral-500">
            {new Date(result.startedAt).toLocaleString()}
          </p>
        </header>

        {/* Overall */}
        <section className="space-y-3">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-5 text-center">
            <div className="text-4xl font-bold tabular-nums">
              {score.totalCorrect}
              <span className="text-neutral-500">/{score.totalAnswered}</span>
            </div>
            <div className="text-sm text-neutral-400">
              {overallPct}% accuracy · {score.overallQpm.toFixed(1)} questions/min
            </div>
          </div>
          <p className="text-sm leading-relaxed text-neutral-400">
            GIA is a race between <span className="text-neutral-200">speed</span> and{' '}
            <span className="text-neutral-200">accuracy</span>. Answering faster lifts your
            questions-per-minute, but only correct answers count — pushing pace too hard
            usually drops accuracy. Aim to raise one without sinking the other.
          </p>
          <ScoreBar
            label="Overall"
            accuracy={score.overallAccuracy}
            qpm={score.overallQpm}
            correct={score.totalCorrect}
            total={score.totalAnswered}
          />
        </section>

        {/* Per-subtest */}
        {score.perSubtest.length > 1 ? (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
              By subtest
            </h2>
            <div className="space-y-3">
              {score.perSubtest.map((s, i) => (
                <ScoreBar
                  key={`${s.subtest}-${i}`}
                  label={SUBTESTS[s.subtest].label}
                  accuracy={s.accuracy}
                  qpm={s.questionsPerMinute}
                  correct={s.correct}
                  total={s.total}
                />
              ))}
            </div>
          </section>
        ) : null}

        {/* Item review */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Item review
          </h2>
          {result.runs.map((run, ri) => (
            <div key={`${run.subtest}-${ri}`} className="space-y-2">
              {result.runs.length > 1 ? (
                <h3 className="text-base font-medium text-neutral-200">
                  {SUBTESTS[run.subtest].label}
                </h3>
              ) : null}
              {run.answered.length === 0 ? (
                <p className="text-sm text-neutral-500">No questions answered.</p>
              ) : (
                <ul className="space-y-2">
                  {run.answered.map((a, ai) => (
                    <ReviewRow key={ai} answered={a} />
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>

        <div className="flex gap-3">
          <Link
            to="/"
            className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-center font-semibold text-white hover:bg-indigo-500"
          >
            Practice again
          </Link>
          <Link
            to="/"
            className="flex-1 rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-center font-semibold text-neutral-200 hover:bg-neutral-800"
          >
            Back home
          </Link>
        </div>
      </div>
    </Shell>
  )
}
