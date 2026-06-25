import type { SvgSpec } from '../generators/types'
import ShapeSvg from './ShapeSvg'

interface ExamAnswerBoxesProps {
  options: string[]
  optionSvgs?: SvgSpec[]
  mode: 'single' | 'multi'
  selected: number[]
  onSelect: (indices: number[]) => void
  feedback?: { correctIndices: number[] } | null
  disabled?: boolean
}

/**
 * The booklet's answer mechanic: a row of plain bordered boxes you point and
 * click. No keyboard hints or letter labels — the real assessment is mouse /
 * touch only ("you will not have to use a keyboard"). Boxes wrap to stay usable
 * on a phone while keeping the clean, even spacing of the printed page.
 */
export default function ExamAnswerBoxes({
  options,
  optionSvgs,
  mode,
  selected,
  onSelect,
  feedback,
  disabled,
}: ExamAnswerBoxesProps) {
  const locked = disabled || !!feedback
  const isSvg = !!optionSvgs && optionSvgs.length === options.length
  const correctSet = feedback ? new Set(feedback.correctIndices) : null

  const toggle = (i: number) => {
    if (locked) return
    if (mode === 'single') {
      onSelect([i])
    } else {
      const set = new Set(selected)
      if (set.has(i)) set.delete(i)
      else set.add(i)
      onSelect([...set].sort((a, b) => a - b))
    }
  }

  return (
    <div className="flex flex-wrap items-stretch justify-center gap-3 sm:gap-4">
      {options.map((label, i) => {
        const isSelected = selected.includes(i)
        const isCorrect = correctSet?.has(i)
        const isWrongPick = feedback && isSelected && !isCorrect

        let stateClasses =
          'border-border bg-raised text-ink hover:border-accent hover:-translate-y-0.5'
        if (feedback) {
          if (isCorrect) {
            stateClasses = 'border-correct bg-correct-soft text-ink'
          } else if (isWrongPick) {
            stateClasses = 'border-incorrect bg-incorrect-soft text-ink'
          } else {
            stateClasses = 'border-border bg-raised/50 text-faint'
          }
        } else if (isSelected) {
          stateClasses = 'border-accent bg-accent-soft text-ink'
        }

        return (
          <button
            key={i}
            type="button"
            onClick={() => toggle(i)}
            disabled={locked}
            aria-pressed={isSelected}
            className={`flex items-center justify-center rounded-lg border-2 shadow-soft transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default ${
              isSvg ? 'aspect-square w-24 p-2 sm:w-28' : 'min-h-[3.5rem] min-w-[3.5rem] px-5 py-3'
            } ${stateClasses}`}
          >
            {isSvg ? (
              <ShapeSvg spec={optionSvgs![i]} className="h-full w-full" />
            ) : (
              <span className="font-display text-2xl leading-none sm:text-3xl">{label}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
