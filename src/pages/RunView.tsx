import QuestionCard from '../components/QuestionCard'
import Timer from '../components/Timer'
import { SUBTESTS } from '../generators'
import type { Difficulty, SubtestId } from '../generators/types'
import type { SubtestRun } from '../engine/session'
import { useSubtestRun } from '../engine/useSubtestRun'

interface RunViewProps {
  subtest: SubtestId
  difficulty: Difficulty
  mode: 'count' | 'timed'
  count: number
  seconds: number
  instantFeedback: boolean
  seed: number
  onFinish: (run: SubtestRun) => void
  /** Stable key so internal hook state resets between subtests in a mock. */
  runKey: string | number
}

/**
 * Renders a single live subtest run: question, progress / timer, and the
 * feedback continue hint. Pure presentation around useSubtestRun.
 */
export default function RunView(props: RunViewProps) {
  const run = useSubtestRun({
    subtest: props.subtest,
    difficulty: props.difficulty,
    mode: props.mode,
    count: props.count,
    seconds: props.seconds,
    instantFeedback: props.instantFeedback,
    seed: props.seed,
    onFinish: props.onFinish,
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-lg text-ink">
            {SUBTESTS[props.subtest].label}
          </span>
          {props.mode === 'count' ? (
            <span className="font-mono text-sm text-muted tabular-nums">
              {Math.min(run.index + 1, run.count)} / {run.count}
            </span>
          ) : (
            <span className="font-mono text-sm text-muted tabular-nums">
              {run.answeredCount} answered
            </span>
          )}
        </div>
        {props.mode === 'timed' ? (
          <Timer
            seconds={props.seconds}
            running
            onExpire={run.finish}
            resetKey={props.runKey}
          />
        ) : null}
      </div>

      <QuestionCard
        item={run.item}
        selected={run.selected}
        onSelect={run.setSelected}
        feedback={run.feedback}
      />

      <div className="space-y-2">
        {run.phase === 'feedback' ? (
          <>
            <button
              type="button"
              onClick={run.advance}
              className="flex min-h-[3rem] w-full items-center justify-center rounded-xl bg-accent px-4 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Next →
            </button>
            <p className="text-center text-xs text-faint">or press Enter</p>
          </>
        ) : run.isMulti ? (
          <>
            <button
              type="button"
              onClick={run.submit}
              disabled={run.selected.length === 0}
              className="flex min-h-[3rem] w-full items-center justify-center rounded-xl bg-accent px-4 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default disabled:opacity-40"
            >
              Submit
            </button>
            <p className="text-center text-xs text-faint">
              Select all that apply, then submit (or press Enter)
            </p>
          </>
        ) : null}
      </div>
    </div>
  )
}
