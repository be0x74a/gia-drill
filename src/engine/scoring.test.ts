import { describe, it, expect } from 'vitest'
import type { Item } from '../generators/types'
import { isAnswerCorrect } from './session'
import type { SubtestRun, SessionResult } from './session'
import { scoreSubtestRun, scoreSession } from './scoring'

function singleItem(correctIndex: number): Item {
  return {
    subtest: 'reasoning',
    prompt: 'p',
    options: ['a', 'b', 'c', 'd'],
    correctIndex,
    explanation: 'e',
    meta: {},
  }
}

function multiItem(correctSet: number[]): Item {
  return {
    subtest: 'perceptual',
    prompt: 'p',
    options: ['a', 'b', 'c', 'd'],
    correctSet,
    explanation: 'e',
    meta: {},
  }
}

describe('isAnswerCorrect', () => {
  it('single-answer: correct when selected single index matches correctIndex', () => {
    expect(isAnswerCorrect(singleItem(2), [2])).toBe(true)
  })
  it('single-answer: incorrect when selected index differs', () => {
    expect(isAnswerCorrect(singleItem(2), [1])).toBe(false)
  })
  it('single-answer: incorrect when more than one selected', () => {
    expect(isAnswerCorrect(singleItem(2), [2, 3])).toBe(false)
  })
  it('single-answer: incorrect when null (timed-out/skipped)', () => {
    expect(isAnswerCorrect(singleItem(2), null)).toBe(false)
  })

  it('correctSet: correct on exact match', () => {
    expect(isAnswerCorrect(multiItem([0, 2]), [0, 2])).toBe(true)
  })
  it('correctSet: order-independent', () => {
    expect(isAnswerCorrect(multiItem([0, 2]), [2, 0])).toBe(true)
  })
  it('correctSet: incorrect on subset', () => {
    expect(isAnswerCorrect(multiItem([0, 2]), [0])).toBe(false)
  })
  it('correctSet: incorrect on superset', () => {
    expect(isAnswerCorrect(multiItem([0, 2]), [0, 2, 3])).toBe(false)
  })
  it('correctSet: incorrect on wrong elements', () => {
    expect(isAnswerCorrect(multiItem([0, 2]), [1, 3])).toBe(false)
  })
  it('correctSet: incorrect on null', () => {
    expect(isAnswerCorrect(multiItem([0, 2]), null)).toBe(false)
  })
  it('correctSet: ignores duplicate selections (set semantics)', () => {
    expect(isAnswerCorrect(multiItem([0, 2]), [0, 0, 2])).toBe(true)
  })
})

function makeRun(
  results: boolean[],
  elapsedMs: number,
  subtest: SubtestRun['subtest'] = 'reasoning',
): SubtestRun {
  return {
    subtest,
    difficulty: 2,
    elapsedMs,
    answered: results.map((correct) => ({
      item: singleItem(0),
      selected: correct ? [0] : [1],
      correct,
      msTaken: 1000,
    })),
  }
}

describe('scoreSubtestRun', () => {
  it('computes accuracy, qpm and avgMs for a known run', () => {
    const run = makeRun([true, true, true, false], 120000)
    const s = scoreSubtestRun(run)
    expect(s.subtest).toBe('reasoning')
    expect(s.total).toBe(4)
    expect(s.correct).toBe(3)
    expect(s.accuracy).toBe(0.75)
    expect(s.questionsPerMinute).toBe(2)
    expect(s.avgMsPerItem).toBe(30000)
  })

  it('guards divide-by-zero when elapsedMs is 0', () => {
    const run = makeRun([true, false], 0)
    const s = scoreSubtestRun(run)
    expect(s.questionsPerMinute).toBe(0)
    expect(s.avgMsPerItem).toBe(0)
    expect(Number.isFinite(s.questionsPerMinute)).toBe(true)
    expect(Number.isFinite(s.avgMsPerItem)).toBe(true)
  })

  it('guards divide-by-zero when total is 0', () => {
    const run = makeRun([], 120000)
    const s = scoreSubtestRun(run)
    expect(s.total).toBe(0)
    expect(s.correct).toBe(0)
    expect(s.accuracy).toBe(0)
    expect(s.questionsPerMinute).toBe(0)
    expect(s.avgMsPerItem).toBe(0)
    expect(Number.isNaN(s.accuracy)).toBe(false)
  })
})

describe('scoreSession', () => {
  it('aggregates multiple runs', () => {
    const result: SessionResult = {
      kind: 'mock',
      startedAt: 1000,
      runs: [
        makeRun([true, true, true, false], 120000, 'reasoning'), // 3/4
        makeRun([true, false], 60000, 'perceptual'), // 1/2
      ],
    }
    const s = scoreSession(result)
    expect(s.perSubtest).toHaveLength(2)
    expect(s.totalAnswered).toBe(6)
    expect(s.totalCorrect).toBe(4)
    expect(s.overallAccuracy).toBeCloseTo(4 / 6)
    // total elapsed = 180000ms = 3min, 6 answered => 2 qpm
    expect(s.overallQpm).toBe(2)
  })

  it('guards divide-by-zero for empty/zero-elapsed session', () => {
    const result: SessionResult = {
      kind: 'practice',
      startedAt: 0,
      runs: [makeRun([], 0)],
    }
    const s = scoreSession(result)
    expect(s.totalAnswered).toBe(0)
    expect(s.totalCorrect).toBe(0)
    expect(s.overallAccuracy).toBe(0)
    expect(s.overallQpm).toBe(0)
    expect(Number.isFinite(s.overallQpm)).toBe(true)
  })
})
