import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Shell from '../components/Shell'
import RunView from './RunView'
import { SUBTESTS } from '../generators'
import { MOCK_CONFIG, MOCK_DIFFICULTY_DEFAULT } from '../constants'
import type { Difficulty } from '../generators/types'
import type { SessionResult, SubtestRun } from '../engine/session'
import { saveSession } from '../lib/storage'
import type { MockConfigState } from './types'

function fmtMinutes(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (s === 0) return `${m} min`
  return `${m}m ${s}s`
}

type Stage = 'ready' | 'running'

export default function Mock() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as MockConfigState | null
  const difficulty: Difficulty = state?.difficulty ?? MOCK_DIFFICULTY_DEFAULT

  const [step, setStep] = useState(0) // index into MOCK_CONFIG
  const [stage, setStage] = useState<Stage>('ready')
  const runsRef = useRef<SubtestRun[]>([])
  const startedAt = useRef(Date.now())
  // One stable base seed for the whole session; each subtest offsets from it.
  const baseSeed = useMemo(() => Date.now(), [])

  const current = MOCK_CONFIG[step]
  const def = current ? SUBTESTS[current.subtest] : null

  const begin = useCallback(() => {
    setStage('running')
  }, [])

  const onFinish = useCallback(
    (run: SubtestRun) => {
      runsRef.current = [...runsRef.current, run]
      const isLast = step >= MOCK_CONFIG.length - 1
      if (isLast) {
        const result: SessionResult = {
          kind: 'mock',
          startedAt: startedAt.current,
          runs: runsRef.current,
        }
        saveSession(result)
        navigate('/review', { state: result })
      } else {
        setStep((s) => s + 1)
        setStage('ready')
      }
    },
    [step, navigate],
  )

  // Enter begins the next subtest from the interstitial.
  useEffect(() => {
    if (stage !== 'ready') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      begin()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stage, begin])

  if (!current || !def) {
    return (
      <Shell>
        <p className="text-muted">Mock complete.</p>
      </Shell>
    )
  }

  return (
    <Shell
      right={
        <Link
          to="/"
          className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-accent-soft hover:text-ink"
        >
          Quit
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="text-xs font-semibold uppercase tracking-wide text-faint">
          Subtest {step + 1} of {MOCK_CONFIG.length}
        </div>

        {stage === 'ready' ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-8 text-center shadow-soft">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-faint">Next up</p>
              <h1 className="font-display text-3xl text-ink">{def.label}</h1>
              <p className="mx-auto max-w-prose text-muted">{def.instructions}</p>
            </div>
            <div className="font-mono text-lg text-ink tabular-nums">
              {current.count} questions · {fmtMinutes(current.seconds)}
            </div>
            <button
              type="button"
              onClick={begin}
              className="min-h-[3rem] w-full rounded-xl bg-accent px-4 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Begin
            </button>
            <p className="text-xs text-faint">or press Enter</p>
          </div>
        ) : (
          <RunView
            key={current.subtest}
            subtest={current.subtest}
            difficulty={difficulty}
            mode="timed"
            count={current.count}
            seconds={current.seconds}
            instantFeedback={false}
            seed={baseSeed + step * 100000}
            onFinish={onFinish}
            runKey={current.subtest}
          />
        )}
      </div>
    </Shell>
  )
}
