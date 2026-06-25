import { useState } from 'react'
import ExamAnswerBoxes from './ExamAnswerBoxes'
import ShapeSvg from './ShapeSvg'
import Timer from './Timer'
import type { Item } from '../generators/types'
import type { Difficulty, SubtestId } from '../generators/types'
import type { SubtestRun } from '../engine/session'
import { useSubtestRun } from '../engine/useSubtestRun'

interface ExamRunViewProps {
  subtest: SubtestId
  title: string
  difficulty: Difficulty
  /** Practice runs are untimed and give feedback; the real task is timed and silent. */
  practice: boolean
  count: number
  seconds: number
  seed: number
  onFinish: (run: SubtestRun) => void
  runKey: string | number
}

/**
 * Split a reasoning prompt ("…statements… Who is the tallest?") into the
 * statement block and the trailing question. The question is the final sentence
 * ending in "?" with no internal sentence breaks.
 */
function splitReasoning(prompt: string): { statements: string; question: string } {
  const m = prompt.match(/^(.*?)([^.?!]*\?)\s*$/s)
  if (!m) return { statements: '', question: prompt }
  return { statements: m[1].trim(), question: m[2].trim() }
}

/** Booklet stimulus: letter pairs / spatial reference / word-meaning target. */
function ExamStimulus({ item }: { item: Item }) {
  if (item.subtest === 'perceptual' && item.stimulus) {
    const tokens = item.stimulus.trim().split(/\s+/)
    const pairs: string[][] = []
    for (let i = 0; i < tokens.length; i += 2) pairs.push(tokens.slice(i, i + 2))
    return (
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
        {pairs.map((pair, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-md border border-border bg-stimulus px-4 py-3 font-mono text-2xl tracking-wide text-ink shadow-soft sm:text-3xl"
          >
            {pair.map((t, j) => (
              <span key={j}>{t}</span>
            ))}
          </div>
        ))}
      </div>
    )
  }

  if (item.subtest === 'spatial' && item.stimulusSvg) {
    return (
      <div className="flex flex-col items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-[0.18em] text-faint">
          Original
        </span>
        <div className="rounded-lg border-2 border-border bg-stimulus p-3 text-ink shadow-soft">
          <ShapeSvg spec={item.stimulusSvg} className="h-24 w-24 max-w-[34vw] sm:h-28 sm:w-28" />
        </div>
      </div>
    )
  }

  if (item.subtest === 'wordMeaning' && item.stimulus) {
    return (
      <div className="flex flex-col items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-[0.18em] text-faint">
          Opposite of
        </span>
        <div className="rounded-md border border-border bg-stimulus px-6 py-3 font-display text-3xl italic text-accent-strong shadow-soft sm:text-4xl">
          {item.stimulus}
        </div>
      </div>
    )
  }

  return null
}

export default function ExamRunView(props: ExamRunViewProps) {
  const run = useSubtestRun({
    subtest: props.subtest,
    difficulty: props.difficulty,
    mode: props.practice ? 'count' : 'timed',
    count: props.count,
    seconds: props.seconds,
    instantFeedback: props.practice,
    seed: props.seed,
    onFinish: props.onFinish,
  })

  // Reasoning hides its statement once you commit to the question, mirroring the
  // booklet ("the statement will disappear and a question … will be shown").
  const [revealedFor, setRevealedFor] = useState<number | null>(null)
  const isReasoning = run.item.subtest === 'reasoning'
  const revealed = !isReasoning || revealedFor === run.index || run.phase === 'feedback'

  const reasoning = isReasoning ? splitReasoning(run.item.prompt) : null
  const questionText = reasoning ? reasoning.question : run.item.prompt

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-raised sm:p-8">
      {/* Status strip */}
      <div className="mb-6 flex items-center justify-between gap-3 border-b border-border pb-4">
        <span className="min-w-0 font-display text-sm font-semibold text-ink sm:text-base">
          {props.title}
        </span>
        <div className="flex shrink-0 items-center gap-3">
          {props.practice ? (
            <span className="whitespace-nowrap rounded-full bg-accent-soft px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wide text-accent-strong">
              Practice {Math.min(run.index + 1, run.count)} / {run.count}
            </span>
          ) : (
            <>
              <span className="font-mono text-xs text-faint tabular-nums">
                {run.answeredCount} done
              </span>
              <Timer
                seconds={props.seconds}
                running
                onExpire={run.finish}
                resetKey={props.runKey}
              />
            </>
          )}
        </div>
      </div>

      {/* Reasoning study phase: statement shown alone until you click through. */}
      {isReasoning && !revealed ? (
        <div className="space-y-6 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-faint">
            Study the statement
          </p>
          <p className="mx-auto max-w-prose font-display text-2xl leading-snug text-ink sm:text-3xl">
            {reasoning!.statements}
          </p>
          <button
            type="button"
            onClick={() => setRevealedFor(run.index)}
            className="min-h-[3rem] w-full rounded-xl bg-accent px-4 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:w-auto sm:px-10"
          >
            Show the question
          </button>
          <p className="text-xs text-faint">The statement disappears when you continue.</p>
        </div>
      ) : (
        <div className="space-y-7 text-center">
          <h2 className="mx-auto max-w-prose font-display text-2xl leading-snug text-ink sm:text-3xl">
            {questionText}
          </h2>

          <ExamStimulus item={run.item} />

          {run.isMulti ? (
            <p className="text-sm text-muted">Select every box that matches, then submit.</p>
          ) : null}

          <ExamAnswerBoxes
            options={run.item.options}
            optionSvgs={run.item.optionSvgs}
            mode={run.isMulti ? 'multi' : 'single'}
            selected={run.selected}
            onSelect={run.setSelected}
            feedback={run.feedback}
          />

          {/* Practice feedback rationale + reasoning recap. */}
          {run.phase === 'feedback' ? (
            <div className="space-y-3">
              <p className="mx-auto max-w-prose text-sm text-muted">{run.item.explanation}</p>
              <button
                type="button"
                onClick={run.advance}
                className="min-h-[3rem] w-full rounded-xl bg-accent px-4 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:w-auto sm:px-10"
              >
                Next →
              </button>
            </div>
          ) : run.isMulti ? (
            <button
              type="button"
              onClick={run.submit}
              disabled={run.selected.length === 0}
              className="min-h-[3rem] w-full rounded-xl bg-accent px-4 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default disabled:opacity-40 sm:w-auto sm:px-10"
            >
              Submit
            </button>
          ) : null}
        </div>
      )}
    </div>
  )
}
