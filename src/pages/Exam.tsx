import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Shell from '../components/Shell'
import ExamRunView from '../components/ExamRunView'
import { EXAM_TASKS, PRACTICE_COUNT } from '../exam/config'
import { MOCK_DIFFICULTY_DEFAULT } from '../constants'
import type { Difficulty } from '../generators/types'
import type { SessionResult, SubtestRun } from '../engine/session'
import { saveSession } from '../lib/storage'
import type { MockConfigState } from './types'

type Phase = 'welcome' | 'intro' | 'practice' | 'handoff' | 'main'

function fmtClock(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s === 0 ? `${m} min` : `${m}m ${s}s`
}

const sheet =
  'rounded-2xl border border-border bg-surface p-6 shadow-raised sm:p-9'
const primaryBtn =
  'min-h-[3rem] w-full rounded-xl bg-accent px-4 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

export default function Exam() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as MockConfigState | null
  const difficulty: Difficulty = state?.difficulty ?? MOCK_DIFFICULTY_DEFAULT

  const [taskIndex, setTaskIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('welcome')
  const runsRef = useRef<SubtestRun[]>([])
  const startedAt = useRef(Date.now())
  const baseSeed = useMemo(() => Date.now(), [])

  const task = EXAM_TASKS[taskIndex]
  const mainSeed = baseSeed + taskIndex * 200000
  const practiceSeed = mainSeed + 100000

  const onPracticeFinish = useCallback(() => {
    setPhase('handoff')
  }, [])

  const onMainFinish = useCallback(
    (run: SubtestRun) => {
      runsRef.current = [...runsRef.current, run]
      if (taskIndex >= EXAM_TASKS.length - 1) {
        const result: SessionResult = {
          kind: 'mock',
          startedAt: startedAt.current,
          runs: runsRef.current,
        }
        saveSession(result)
        navigate('/review', { state: result })
      } else {
        setTaskIndex((i) => i + 1)
        setPhase('intro')
      }
    },
    [taskIndex, navigate],
  )

  // Enter advances the reading screens (welcome / intro / handoff), matching the
  // "click when ready" pacing of the booklet without needing the mouse.
  const advanceReadingScreen = useCallback(() => {
    setPhase((p) => {
      if (p === 'welcome') return 'intro'
      if (p === 'intro') return 'practice'
      if (p === 'handoff') return 'main'
      return p
    })
  }, [])

  useEffect(() => {
    if (phase === 'practice' || phase === 'main') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      advanceReadingScreen()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, advanceReadingScreen])

  const quit = (
    <Link
      to="/"
      className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-accent-soft hover:text-ink"
    >
      Quit
    </Link>
  )

  if (phase === 'welcome') {
    return (
      <Shell right={quit}>
        <div className={`${sheet} space-y-7 text-center`}>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-faint">
              Aptitude
            </p>
            <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">
              Example Test
            </h1>
          </div>
          <p className="mx-auto max-w-prose leading-relaxed text-muted">
            Five short tasks that look at how quickly you pick up new information.
            Each task begins with instructions and {PRACTICE_COUNT} practice items, then a
            timed run. Both speed and accuracy matter — work quickly, but answer
            carefully.
          </p>
          <ol className="mx-auto max-w-sm space-y-2 text-left">
            {EXAM_TASKS.map((t) => (
              <li
                key={t.subtest}
                className="flex items-center justify-between rounded-lg border border-border bg-raised px-4 py-2.5 text-sm"
              >
                <span className="text-ink">{t.title}</span>
                <span className="font-mono text-xs text-faint tabular-nums">
                  {fmtClock(t.seconds)}
                </span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={advanceReadingScreen} className={primaryBtn}>
            Begin assessment
          </button>
          <p className="text-xs text-faint">or press Enter</p>
        </div>
      </Shell>
    )
  }

  if (phase === 'intro') {
    return (
      <Shell right={quit}>
        <div className={`${sheet} space-y-6`}>
          <div className="space-y-1 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-faint">
              {taskIndex + 1} of {EXAM_TASKS.length}
            </p>
            <h1 className="font-display text-3xl text-ink sm:text-4xl">{task.title}</h1>
          </div>
          <p className="mx-auto max-w-prose text-center leading-relaxed text-muted">
            {task.blurb}
          </p>
          <ol className="mx-auto max-w-prose space-y-2.5">
            {task.how.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-ink">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-xs font-semibold text-accent-strong">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={advanceReadingScreen} className={primaryBtn}>
            Start {PRACTICE_COUNT} practice items
          </button>
          <p className="text-center text-xs text-faint">
            Practice is untimed and shows the right answer · or press Enter
          </p>
        </div>
      </Shell>
    )
  }

  if (phase === 'handoff') {
    return (
      <Shell right={quit}>
        <div className={`${sheet} space-y-6 text-center`}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-faint">
            Practice complete
          </p>
          <h1 className="font-display text-3xl text-ink sm:text-4xl">{task.title}</h1>
          <p className="mx-auto max-w-prose leading-relaxed text-muted">
            The real task is timed and gives no feedback, just like the real
            assessment. Work as quickly and accurately as you can.
          </p>
          <p className="font-mono text-lg text-ink tabular-nums">
            up to {task.count} questions · {fmtClock(task.seconds)}
          </p>
          <button type="button" onClick={advanceReadingScreen} className={primaryBtn}>
            Begin the task
          </button>
          <p className="text-xs text-faint">or press Enter</p>
        </div>
      </Shell>
    )
  }

  // practice / main
  return (
    <Shell right={quit}>
      <ExamRunView
        key={`${task.subtest}-${phase}`}
        subtest={task.subtest}
        title={task.title}
        difficulty={difficulty}
        practice={phase === 'practice'}
        count={phase === 'practice' ? PRACTICE_COUNT : task.count}
        seconds={task.seconds}
        seed={phase === 'practice' ? practiceSeed : mainSeed}
        onFinish={phase === 'practice' ? onPracticeFinish : onMainFinish}
        runKey={`${task.subtest}-${phase}`}
      />
    </Shell>
  )
}
