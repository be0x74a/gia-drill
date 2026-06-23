import type { Item, SubtestId, Difficulty } from '../generators/types'

export interface AnsweredItem {
  item: Item
  // For single-answer: selected index or null (timed-out/skipped). For multi (correctSet): selected indices.
  selected: number[] | null
  correct: boolean
  msTaken: number
}

export interface SubtestRun {
  subtest: SubtestId
  difficulty: Difficulty
  answered: AnsweredItem[]
  elapsedMs: number // wall-clock spent in this subtest
}

export interface SessionResult {
  kind: 'practice' | 'mock'
  startedAt: number // epoch ms (passed in, not generated inside — keep pure)
  runs: SubtestRun[]
}

/** Determine correctness of a selection against an item. */
export function isAnswerCorrect(item: Item, selected: number[] | null): boolean {
  if (selected === null) return false

  if (item.correctSet !== undefined) {
    const want = new Set(item.correctSet)
    const got = new Set(selected)
    if (want.size !== got.size) return false
    for (const v of want) {
      if (!got.has(v)) return false
    }
    return true
  }

  return selected.length === 1 && selected[0] === item.correctIndex
}
