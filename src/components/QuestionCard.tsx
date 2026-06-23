import type { Item } from '../generators/types'
import OptionList from './OptionList'
import ShapeSvg from './ShapeSvg'

interface QuestionCardProps {
  item: Item
  selected: number[]
  onSelect: (indices: number[]) => void
  feedback?: { correctIndices: number[] } | null
  disabled?: boolean
}

export default function QuestionCard({
  item,
  selected,
  onSelect,
  feedback,
  disabled,
}: QuestionCardProps) {
  const mode = item.correctSet ? 'multi' : 'single'
  const mono = item.subtest === 'perceptual' || item.subtest === 'numberSpeed'

  return (
    <div className="space-y-6">
      {item.stimulusSvg ? (
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Original
          </span>
          <div className="rounded-xl border border-neutral-700 bg-neutral-900 p-3 text-neutral-100">
            <ShapeSvg
              spec={item.stimulusSvg}
              className="w-32 h-32 max-w-[40vw] aspect-square"
            />
          </div>
        </div>
      ) : null}

      <div
        className={
          mono
            ? 'font-mono tracking-widest text-2xl text-center text-neutral-100 select-none'
            : 'text-xl leading-relaxed text-neutral-100'
        }
      >
        {item.prompt}
      </div>

      {mode === 'multi' ? (
        <p className="text-sm text-neutral-400">Select all that apply.</p>
      ) : null}

      <OptionList
        options={item.options}
        optionSvgs={item.optionSvgs}
        mode={mode}
        selected={selected}
        onSelect={onSelect}
        feedback={feedback}
        disabled={disabled}
      />
    </div>
  )
}
