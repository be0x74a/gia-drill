import { useCallback, useMemo, useRef } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Shell from '../components/Shell'
import RunView from './RunView'
import { SUBTESTS } from '../generators'
import type { SubtestRun, SessionResult } from '../engine/session'
import { saveSession } from '../lib/storage'
import type { PracticeConfig } from './types'

export default function Practice() {
  const location = useLocation()
  const navigate = useNavigate()
  const config = location.state as PracticeConfig | null

  // Seed + startedAt fixed for the lifetime of this run.
  const startedAt = useRef(Date.now())
  const seed = useMemo(() => Date.now(), [])

  const onFinish = useCallback(
    (run: SubtestRun) => {
      const result: SessionResult = {
        kind: 'practice',
        startedAt: startedAt.current,
        runs: [run],
      }
      saveSession(result)
      navigate('/review', { state: result })
    },
    [navigate],
  )

  if (!config || !config.subtest || !SUBTESTS[config.subtest]) {
    return <Navigate to="/" replace />
  }

  const def = SUBTESTS[config.subtest]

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
        <header className="space-y-1">
          <h1 className="text-xl font-semibold">{def.label}</h1>
          <p className="text-sm text-neutral-400">{def.instructions}</p>
        </header>

        <RunView
          subtest={config.subtest}
          difficulty={config.difficulty}
          mode={config.mode}
          count={config.count}
          seconds={config.seconds}
          instantFeedback={config.instantFeedback}
          seed={seed}
          onFinish={onFinish}
          runKey="practice"
        />
      </div>
    </Shell>
  )
}
