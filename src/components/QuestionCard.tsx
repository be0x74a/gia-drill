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

function StimulusCard({ item }: { item: Item }) {
  if (!item.stimulus) return null

  let inner
  if (item.subtest === 'perceptual') {
    inner = (
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 font-mono text-xl tracking-[0.3em] text-ink sm:text-2xl md:text-3xl">
        {item.stimulus.split(/\s+/).map((tok, i) => (
          <span key={i}>{tok}</span>
        ))}
      </div>
    )
  } else if (item.subtest === 'wordMeaning') {
    inner = (
      <div className="font-display text-3xl italic text-accent-strong md:text-4xl">
        {item.stimulus}
      </div>
    )
  } else {
    inner = (
      <div className="font-mono text-2xl tracking-wide text-ink">{item.stimulus}</div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-stimulus px-4 py-6 text-center shadow-soft">
      {inner}
    </div>
  )
}

export default function QuestionCard({
  item,
  selected,
  onSelect,
  feedback,
  disabled,
}: QuestionCardProps) {
  const mode = item.correctSet ? 'multi' : 'single'

  return (
    <div className="space-y-6">
      {item.stimulusSvg ? (
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-faint">
            Original
          </span>
          <div className="rounded-2xl border border-border bg-stimulus p-4 text-ink shadow-soft">
            <ShapeSvg
              spec={item.stimulusSvg}
              className="aspect-square h-32 w-32 max-w-[40vw]"
            />
          </div>
        </div>
      ) : null}

      <h2 className="font-display text-2xl leading-snug text-ink md:text-3xl">
        {item.prompt}
      </h2>

      <StimulusCard item={item} />

      {mode === 'multi' ? (
        <p className="text-sm text-muted">Select all that apply.</p>
      ) : null}

      <OptionList
        options={item.options}
        optionSvgs={item.optionSvgs}
        mode={mode}
        selected={selected}
        onSelect={onSelect}
        feedback={feedback}
        disabled={disabled}
        variant={item.subtest === 'numberSpeed' ? 'numeric' : undefined}
      />
    </div>
  )
}
