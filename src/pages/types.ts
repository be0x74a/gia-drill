import type { Difficulty, SubtestId } from '../generators/types'

export interface PracticeConfig {
  subtest: SubtestId
  difficulty: Difficulty
  mode: 'count' | 'timed'
  count: number
  seconds: number
  instantFeedback: boolean
}

export interface MockConfigState {
  difficulty: Difficulty
}
