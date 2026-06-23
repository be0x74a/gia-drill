import { useEffect } from 'react'
import type { SvgSpec } from '../generators/types'
import ShapeSvg from './ShapeSvg'

interface OptionListProps {
  options: string[]
  optionSvgs?: SvgSpec[]
  mode: 'single' | 'multi'
  selected: number[]
  onSelect: (indices: number[]) => void
  feedback?: { correctIndices: number[] } | null
  disabled?: boolean
  /** Render option text large + mono (number-speed data). */
  variant?: 'numeric'
}

const LETTERS = 'ABCDEFGHI'

export default function OptionList({
  options,
  optionSvgs,
  mode,
  selected,
  onSelect,
  feedback,
  disabled,
  variant,
}: OptionListProps) {
  const locked = disabled || !!feedback

  useEffect(() => {
    if (locked) return

    const toggle = (i: number) => {
      if (i < 0 || i >= options.length) return
      if (mode === 'single') {
        onSelect([i])
      } else {
        const set = new Set(selected)
        if (set.has(i)) set.delete(i)
        else set.add(i)
        onSelect([...set].sort((a, b) => a - b))
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const key = e.key
      let idx = -1
      if (key >= '1' && key <= '9') {
        idx = Number(key) - 1
      } else if (key.length === 1) {
        const letterIdx = LETTERS.indexOf(key.toUpperCase())
        if (letterIdx >= 0) idx = letterIdx
      }
      if (idx >= 0 && idx < options.length) {
        e.preventDefault()
        toggle(idx)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [locked, options.length, mode, selected, onSelect])

  const handleClick = (i: number) => {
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

  const correctSet = feedback ? new Set(feedback.correctIndices) : null
  const isSvg = !!optionSvgs && optionSvgs.length === options.length
  const gridCols = isSvg ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'

  return (
    <div className={`grid gap-3 ${gridCols}`} role="group">
      {options.map((label, i) => {
        const isSelected = selected.includes(i)
        const isCorrect = correctSet?.has(i)
        const isWrongPick = feedback && isSelected && !isCorrect

        let stateClasses =
          'border-border bg-surface hover:border-accent/60'
        if (feedback) {
          if (isCorrect) {
            stateClasses = 'border-correct bg-correct-soft text-ink'
          } else if (isWrongPick) {
            stateClasses = 'border-incorrect bg-incorrect-soft text-ink'
          } else {
            stateClasses = 'border-border bg-surface/60 text-faint'
          }
        } else if (isSelected) {
          stateClasses = 'border-accent bg-accent-soft'
        }

        return (
          <button
            key={i}
            type="button"
            onClick={() => handleClick(i)}
            disabled={locked}
            aria-pressed={isSelected}
            className={`relative flex min-h-[3rem] w-full items-center gap-3 rounded-xl border p-4 text-left shadow-soft transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default ${stateClasses}`}
          >
            <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-bg px-1.5 font-mono text-xs text-muted">
              {LETTERS[i] ?? i + 1}
            </span>
            <span className="flex-1">
              {isSvg ? (
                <ShapeSvg spec={optionSvgs![i]} />
              ) : variant === 'numeric' ? (
                <span className="font-mono text-2xl tabular-nums">{label}</span>
              ) : (
                <span className="text-lg">{label}</span>
              )}
            </span>
            {feedback && (isCorrect || isWrongPick) ? (
              <span
                className={`text-xl font-bold ${
                  isCorrect ? 'text-correct' : 'text-incorrect'
                }`}
                aria-hidden="true"
              >
                {isCorrect ? '✓' : '✗'}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
