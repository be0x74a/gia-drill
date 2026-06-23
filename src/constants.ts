import type { SubtestId } from './generators/types'

export const PRACTICE_DEFAULTS = {
  mode: 'count' as 'count' | 'timed',
  count: 20,
  seconds: 120, // for timed mode
  difficulty: 2 as 1 | 2 | 3,
  instantFeedback: true,
}

// Per-subtest mock config. Counts ~30, a few minutes each. Easily editable.
export const MOCK_CONFIG: { subtest: SubtestId; count: number; seconds: number }[] = [
  { subtest: 'reasoning', count: 30, seconds: 300 },
  { subtest: 'perceptual', count: 30, seconds: 150 },
  { subtest: 'numberSpeed', count: 30, seconds: 180 },
  { subtest: 'wordMeaning', count: 30, seconds: 240 },
  { subtest: 'spatial', count: 24, seconds: 240 },
]

export const MOCK_DIFFICULTY_DEFAULT = 2 as 1 | 2 | 3

export const HISTORY_KEY = 'gia-drill.history.v1'
