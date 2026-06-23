import type { SubtestId } from '../generators/types'
import type { SubtestRun, SessionResult } from './session'

export interface SubtestScore {
  subtest: SubtestId
  total: number
  correct: number
  accuracy: number // 0..1
  questionsPerMinute: number
  avgMsPerItem: number
}

export interface SessionScore {
  perSubtest: SubtestScore[]
  totalCorrect: number
  totalAnswered: number
  overallAccuracy: number
  overallQpm: number
}

export function scoreSubtestRun(run: SubtestRun): SubtestScore {
  const total = run.answered.length
  const correct = run.answered.reduce((n, a) => n + (a.correct ? 1 : 0), 0)
  const accuracy = total === 0 ? 0 : correct / total
  const minutes = run.elapsedMs / 60000
  const questionsPerMinute = minutes === 0 ? 0 : total / minutes
  const avgMsPerItem = total === 0 ? 0 : run.elapsedMs / total

  return {
    subtest: run.subtest,
    total,
    correct,
    accuracy,
    questionsPerMinute,
    avgMsPerItem,
  }
}

export function scoreSession(result: SessionResult): SessionScore {
  const perSubtest = result.runs.map(scoreSubtestRun)

  const totalAnswered = perSubtest.reduce((n, s) => n + s.total, 0)
  const totalCorrect = perSubtest.reduce((n, s) => n + s.correct, 0)
  const totalElapsedMs = result.runs.reduce((n, r) => n + r.elapsedMs, 0)

  const overallAccuracy = totalAnswered === 0 ? 0 : totalCorrect / totalAnswered
  const minutes = totalElapsedMs / 60000
  const overallQpm = minutes === 0 ? 0 : totalAnswered / minutes

  return {
    perSubtest,
    totalCorrect,
    totalAnswered,
    overallAccuracy,
    overallQpm,
  }
}
