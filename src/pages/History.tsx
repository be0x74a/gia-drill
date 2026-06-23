import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Shell from '../components/Shell'
import Sparkline from '../components/Sparkline'
import { SUBTESTS, SUBTEST_ORDER } from '../generators'
import type { SubtestId } from '../generators/types'
import type { SessionResult } from '../engine/session'
import { scoreSession, scoreSubtestRun } from '../engine/scoring'
import { clearHistory, loadHistory } from '../lib/storage'

function fmtDate(ts: number): string {
  return new Date(ts).toLocaleString()
}

export default function History() {
  const [version, setVersion] = useState(0)
  const history = useMemo(() => loadHistory(), [version])

  const handleClear = () => {
    if (window.confirm('Clear all saved history? This cannot be undone.')) {
      clearHistory()
      setVersion((v) => v + 1)
    }
  }

  // Most recent first for the session list.
  const recent = [...history].reverse()

  // Per-subtest accuracy trend in chronological order.
  const trends = useMemo(() => {
    const map = new Map<SubtestId, number[]>()
    for (const session of history) {
      for (const run of session.runs) {
        const s = scoreSubtestRun(run)
        if (s.total === 0) continue
        const arr = map.get(run.subtest) ?? []
        arr.push(s.accuracy)
        map.set(run.subtest, arr)
      }
    }
    return map
  }, [history])

  return (
    <Shell
      right={
        <Link
          to="/"
          className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-accent-soft hover:text-ink"
        >
          Home
        </Link>
      }
    >
      <div className="space-y-10">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-3xl text-ink">History</h1>
          {history.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted transition-colors hover:border-incorrect hover:text-incorrect"
            >
              Clear history
            </button>
          ) : null}
        </div>

        {history.length === 0 ? (
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-8 text-center shadow-soft">
            <p className="text-muted">
              No sessions yet. Finish a practice or mock to start tracking your progress.
            </p>
            <Link
              to="/"
              className="inline-block rounded-xl bg-accent px-4 py-2.5 font-semibold text-white hover:bg-accent-strong"
            >
              Start drilling
            </Link>
          </div>
        ) : (
          <>
            {/* Per-subtest trends */}
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">
                Accuracy trend
              </h2>
              <div className="space-y-2">
                {SUBTEST_ORDER.filter((id) => (trends.get(id)?.length ?? 0) > 0).map(
                  (id) => {
                    const values = trends.get(id)!
                    const latest = Math.round(values[values.length - 1] * 100)
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-3 shadow-soft"
                      >
                        <span className="text-sm font-medium text-ink">
                          {SUBTESTS[id].label}
                        </span>
                        <div className="flex items-center gap-3">
                          <Sparkline values={values} />
                          <span className="w-12 text-right text-sm font-semibold tabular-nums text-ink">
                            {latest}%
                          </span>
                        </div>
                      </div>
                    )
                  },
                )}
              </div>
            </section>

            {/* Session list */}
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">
                Sessions
              </h2>
              <ul className="space-y-2">
                {recent.map((session, i) => (
                  <SessionRow key={`${session.startedAt}-${i}`} session={session} />
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </Shell>
  )
}

function SessionRow({ session }: { session: SessionResult }) {
  const score = scoreSession(session)
  const pct = Math.round(score.overallAccuracy * 100)
  const subtitle =
    session.kind === 'practice' && session.runs.length === 1
      ? SUBTESTS[session.runs[0].subtest].label
      : `${session.runs.length} subtests`

  return (
    <li className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-3 shadow-soft">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-medium uppercase ${
              session.kind === 'mock'
                ? 'bg-accent-soft text-accent-strong'
                : 'bg-bg text-muted'
            }`}
          >
            {session.kind}
          </span>
          <span className="truncate text-sm text-ink">{subtitle}</span>
        </div>
        <div className="text-xs text-faint">{fmtDate(session.startedAt)}</div>
      </div>
      <div className="shrink-0 text-right">
        <div className="text-sm font-semibold tabular-nums text-ink">{pct}%</div>
        <div className="text-xs text-faint tabular-nums">
          {score.overallQpm.toFixed(1)} q/min
        </div>
      </div>
    </li>
  )
}
