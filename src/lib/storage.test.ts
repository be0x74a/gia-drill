import { describe, it, expect, beforeEach } from 'vitest'
import type { SessionResult } from '../engine/session'
import { loadHistory, saveSession, clearHistory } from './storage'
import { HISTORY_KEY } from '../constants'

function sampleSession(startedAt: number): SessionResult {
  return {
    kind: 'practice',
    startedAt,
    runs: [
      {
        subtest: 'reasoning',
        difficulty: 2,
        elapsedMs: 60000,
        answered: [
          {
            item: {
              subtest: 'reasoning',
              prompt: 'p',
              options: ['a', 'b'],
              correctIndex: 0,
              explanation: 'e',
              meta: {},
            },
            selected: [0],
            correct: true,
            msTaken: 1000,
          },
        ],
      },
    ],
  }
}

// NOTE: The configured jsdom env does not always expose a *functional*
// localStorage (its methods can be undefined). We feature-detect a working
// implementation; when absent these tests are skipped (storage.ts itself
// stays robust and no-ops gracefully — see getStore()).
const hasWorkingLocalStorage = (() => {
  try {
    if (typeof localStorage === 'undefined' || localStorage === null) return false
    return (
      typeof localStorage.getItem === 'function' &&
      typeof localStorage.setItem === 'function' &&
      typeof localStorage.removeItem === 'function' &&
      typeof localStorage.clear === 'function'
    )
  } catch {
    return false
  }
})()

describe.runIf(hasWorkingLocalStorage)('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns [] when key is absent', () => {
    expect(loadHistory()).toEqual([])
  })

  it('round-trips a saved session', () => {
    const s = sampleSession(123)
    saveSession(s)
    const loaded = loadHistory()
    expect(loaded).toHaveLength(1)
    expect(loaded[0]).toEqual(s)
  })

  it('appends multiple sessions', () => {
    saveSession(sampleSession(1))
    saveSession(sampleSession(2))
    const loaded = loadHistory()
    expect(loaded).toHaveLength(2)
    expect(loaded.map((s) => s.startedAt)).toEqual([1, 2])
  })

  it('clearHistory empties storage', () => {
    saveSession(sampleSession(1))
    clearHistory()
    expect(loadHistory()).toEqual([])
    expect(localStorage.getItem(HISTORY_KEY)).toBeNull()
  })

  it('returns [] on corrupt JSON', () => {
    localStorage.setItem(HISTORY_KEY, '{not valid json')
    expect(loadHistory()).toEqual([])
  })

  it('returns [] when stored value is not an array', () => {
    localStorage.setItem(HISTORY_KEY, '{"foo":1}')
    expect(loadHistory()).toEqual([])
  })

  it('drops corrupt/old-schema entries and keeps valid ones', () => {
    const valid = sampleSession(1)
    const stored = [
      valid,
      null, // not an object
      { kind: 'practice', startedAt: 2 }, // missing runs
      { kind: 'practice', startedAt: 3, runs: 'nope' }, // runs not an array
      { kind: 'practice', startedAt: 4, runs: [{ subtest: 'x' }] }, // run missing answered
      { kind: 'practice', startedAt: 5, runs: [{ answered: [] }] }, // run missing subtest
    ]
    localStorage.setItem(HISTORY_KEY, JSON.stringify(stored))
    const loaded = loadHistory()
    expect(loaded).toHaveLength(1)
    expect(loaded[0]).toEqual(valid)
  })
})

// Always-on smoke tests: storage must never throw, even with no/broken
// localStorage. When localStorage works these still hold.
describe('storage is robust regardless of environment', () => {
  it('loadHistory never throws and returns an array', () => {
    expect(Array.isArray(loadHistory())).toBe(true)
  })

  it('saveSession never throws', () => {
    expect(() => saveSession(sampleSession(99))).not.toThrow()
  })

  it('clearHistory never throws', () => {
    expect(() => clearHistory()).not.toThrow()
  })
})
