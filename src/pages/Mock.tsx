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
        <p className="text-neutral-400">Mock complete.</p>
      </Shell>
    )
  }

  return (
    <Shell
      right={
        <Link
          to="/"
          className="rounded-lg px-3 py-1.5 text-sm text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100"
        >
          Quit
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Subtest {step + 1} of {MOCK_CONFIG.length}
        </div>

        {stage === 'ready' ? (
          <div className="space-y-6 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6 text-center">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold">{def.label}</h1>
              <p className="text-neutral-400">{def.instructions}</p>
            </div>
            <div className="text-lg text-neutral-200">
              {current.count} questions · {fmtMinutes(current.seconds)}
            </div>
            <button
              type="button"
              onClick={begin}
              className="w-full rounded-xl bg-indigo-600 px-4 py-3.5 text-lg font-semibold text-white transition-colors hover:bg-indigo-500"
            >
              Press Enter to begin
            </button>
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
