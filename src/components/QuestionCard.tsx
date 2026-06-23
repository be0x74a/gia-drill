import type { Item } from '../generators/types'
import OptionList from './OptionList'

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
