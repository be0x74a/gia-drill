import QuestionCard from '../components/QuestionCard'
import Timer from '../components/Timer'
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
        {props.mode === 'count' ? (
          <span className="font-mono text-sm tabular-nums text-neutral-400">
            {Math.min(run.answeredCount + 1, run.count)} / {run.count}
          </span>
        ) : (
          <span className="font-mono text-sm tabular-nums text-neutral-400">
            {run.answeredCount} answered
          </span>
        )}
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

      <div className="min-h-[1.5rem] text-center text-sm text-neutral-500">
        {run.phase === 'feedback' ? (
          <button
            type="button"
            onClick={run.advance}
            className="rounded-lg px-4 py-2 text-indigo-300 hover:bg-neutral-800"
          >
            Press Enter for next →
          </button>
        ) : run.isMulti ? (
          <span>Select all that apply, then press Enter to submit.</span>
        ) : null}
      </div>
    </div>
  )
}
