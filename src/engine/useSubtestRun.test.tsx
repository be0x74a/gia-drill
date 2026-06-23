import { act, render } from '@testing-library/react'
import { useEffect } from 'react'
import { describe, expect, test, vi } from 'vitest'
import type { SubtestRun } from './session'
import { useSubtestRun } from './useSubtestRun'

// Harness that answers each item as it appears, driven by an effect keyed on the
// current index/phase. This avoids capturing a callback reference across render
// boundaries (which races under load), so the run completes deterministically.
function AutoAnswerHarness({ onFinish }: { onFinish: (run: SubtestRun) => void }) {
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
    // numberSpeed is single-answer: selecting commits and advances.
    if (state.phase === 'answering') {
      state.setSelected([0])
    }
  }, [state.index, state.phase, state.setSelected])
  return null
}

describe('useSubtestRun', () => {
  test('count mode finishes after `count` answered items with no feedback', () => {
    const onFinish = vi.fn()
    act(() => {
      render(<AutoAnswerHarness onFinish={onFinish} />)
    })

    expect(onFinish).toHaveBeenCalledTimes(1)
    const run = onFinish.mock.calls[0][0] as SubtestRun
    expect(run.subtest).toBe('numberSpeed')
    expect(run.answered).toHaveLength(3)
    expect(run.answered.every((a) => a.selected !== null)).toBe(true)
    expect(typeof run.elapsedMs).toBe('number')
  })
})
