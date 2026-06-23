import { useEffect } from 'react'
import type { SvgSpec } from '../generators/types'

interface OptionListProps {
  options: string[]
  optionSvgs?: SvgSpec[]
  mode: 'single' | 'multi'
  selected: number[]
  onSelect: (indices: number[]) => void
  feedback?: { correctIndices: number[] } | null
  disabled?: boolean
}

const LETTERS = 'ABCDEFGHI'

function hotkeyLabel(i: number): string {
  return `${i + 1} / ${LETTERS[i] ?? ''}`.trim()
}

function OptionSvg({ spec }: { spec: SvgSpec }) {
  return (
    <svg
      viewBox={spec.viewBox}
      className="w-full max-w-[140px] aspect-square mx-auto"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {spec.paths.map((p, i) => (
        <path key={i} d={p.d} transform={p.transform} fill={p.fill ?? 'none'} />
      ))}
    </svg>
  )
}

export default function OptionList({
  options,
  optionSvgs,
  mode,
  selected,
  onSelect,
  feedback,
  disabled,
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
          'border-neutral-700 bg-neutral-900 hover:bg-neutral-800 hover:border-neutral-600'
        if (feedback) {
          if (isCorrect) {
            stateClasses = 'border-green-500 bg-green-950/40 text-green-200'
          } else if (isWrongPick) {
            stateClasses = 'border-red-500 bg-red-950/40 text-red-200'
          } else {
            stateClasses = 'border-neutral-800 bg-neutral-900/60 text-neutral-400'
          }
        } else if (isSelected) {
          stateClasses = 'border-indigo-500 bg-indigo-950/50 ring-1 ring-indigo-500'
        }

        return (
          <button
            key={i}
            type="button"
            onClick={() => handleClick(i)}
            disabled={locked}
            aria-pressed={isSelected}
            className={`relative flex min-h-[44px] w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-default ${stateClasses}`}
          >
            <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-md border border-neutral-700 bg-neutral-950 px-1.5 text-xs font-mono text-neutral-400">
              {hotkeyLabel(i)}
            </span>
            <span className="flex-1">
              {isSvg ? (
                <OptionSvg spec={optionSvgs![i]} />
              ) : (
                <span className="text-lg">{label}</span>
              )}
            </span>
            {feedback && (isCorrect || isWrongPick) ? (
              <span className="text-xl font-bold" aria-hidden="true">
                {isCorrect ? '✓' : '✗'}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
