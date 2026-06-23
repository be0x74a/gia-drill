import { act, render } from '@testing-library/react'
import { useEffect } from 'react'
import { describe, expect, test, vi } from 'vitest'
import type { SubtestRun } from './session'
import { useSubtestRun } from './useSubtestRun'

// Minimal harness component that drives the hook programmatically.
function Harness({
  onReady,
  onFinish,
}: {
  onReady: (state: ReturnType<typeof useSubtestRun>) => void
  onFinish: (run: SubtestRun) => void
}) {
  const state = useSubtestRun({
    subtest: 'numberSpeed',
    difficulty: 1,
    mode: 'count',
    count: 3,
    seconds: 60,
    instantFeedback: false,
    seed: 42,
    onFinish,
  })
  useEffect(() => {
    onReady(state)
  })
  return null
}

describe('useSubtestRun', () => {
  test('count mode finishes after `count` answered items with no feedback', () => {
    const onFinish = vi.fn()
    let latest: ReturnType<typeof useSubtestRun> | null = null
    render(<Harness onReady={(s) => (latest = s)} onFinish={onFinish} />)

    // Answer 3 single-answer items by selecting option 0 each time.
    for (let i = 0; i < 3; i++) {
      expect(latest).not.toBeNull()
      act(() => {
        latest!.setSelected([0])
      })
    }

    expect(onFinish).toHaveBeenCalledTimes(1)
    const run = onFinish.mock.calls[0][0] as SubtestRun
    expect(run.subtest).toBe('numberSpeed')
    expect(run.answered).toHaveLength(3)
    expect(typeof run.elapsedMs).toBe('number')
  })
})
