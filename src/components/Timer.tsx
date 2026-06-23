import { useEffect, useRef, useState } from 'react'

interface TimerProps {
  seconds: number
  running: boolean
  onExpire: () => void
  resetKey?: string | number
}

function format(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds)
  const m = Math.floor(clamped / 60)
  const s = clamped % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function Timer({ seconds, running, onExpire, resetKey }: TimerProps) {
  const [remaining, setRemaining] = useState(seconds)
  const expiredRef = useRef(false)
  const onExpireRef = useRef(onExpire)
  onExpireRef.current = onExpire

  // Reset whenever the configured duration or resetKey changes.
  useEffect(() => {
    setRemaining(seconds)
    expiredRef.current = false
  }, [seconds, resetKey])

  useEffect(() => {
    if (!running) return

    // Recompute from a start timestamp so backgrounded tabs stay roughly correct.
    const startedAt = Date.now()
    const startRemaining = remaining

    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000)
      const next = Math.max(0, startRemaining - elapsed)
      setRemaining(next)
      if (next <= 0 && !expiredRef.current) {
        expiredRef.current = true
        onExpireRef.current()
      }
    }

    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
    // We intentionally restart the interval only when running toggles or the timer
    // is reset (seconds/resetKey). startRemaining is captured at that point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, seconds, resetKey])

  const urgent = remaining <= 10

  return (
    <div
      role="timer"
      aria-live="off"
      className={`font-mono tabular-nums text-2xl font-semibold tracking-wider ${
        urgent ? 'text-amber-400' : 'text-neutral-200'
      } ${remaining <= 5 ? 'text-red-500' : ''}`}
    >
      {format(remaining)}
    </div>
  )
}
