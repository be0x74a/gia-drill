interface ScoreBarProps {
  label: string
  accuracy: number // 0..1
  qpm: number
  correct: number
  total: number
}

export default function ScoreBar({ label, accuracy, qpm, correct, total }: ScoreBarProps) {
  const pct = Math.round(accuracy * 100)

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <span className="font-medium text-neutral-100">{label}</span>
        <span className="text-sm text-neutral-400">
          {correct}/{total} correct
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Accuracy */}
        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-wide text-neutral-500">Accuracy</span>
            <span className="text-sm font-semibold text-neutral-200">{pct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-800">
            <div
              className="h-full rounded-full bg-indigo-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Speed */}
        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-wide text-neutral-500">Speed</span>
            <span className="text-sm font-semibold text-neutral-200">
              {qpm.toFixed(1)}
            </span>
          </div>
          <div className="text-xs text-neutral-500">questions / min</div>
        </div>
      </div>
    </div>
  )
}
