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
    <div className="rounded-2xl border border-border bg-raised p-5 shadow-soft">
      <div className="mb-4 flex items-baseline justify-between">
        <span className="font-display text-lg text-ink">{label}</span>
        <span className="text-sm text-muted tabular-nums">
          {correct}/{total} correct
        </span>
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Accuracy */}
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-wide text-faint">Accuracy</span>
            <span className="text-sm font-semibold text-ink tabular-nums">{pct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Speed */}
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-wide text-faint">Speed</span>
            <span className="text-sm font-semibold text-ink tabular-nums">
              {qpm.toFixed(1)}
            </span>
          </div>
          <div className="text-xs text-faint">questions / min</div>
        </div>
      </div>
    </div>
  )
}
