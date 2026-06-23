import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Difficulty, Item, SubtestId } from '../generators/types'
import { SUBTESTS } from '../generators'
import { makeRng } from '../generators/rng'
import type { AnsweredItem, SubtestRun } from './session'
import { isAnswerCorrect } from './session'

export interface UseSubtestRunOpts {
  subtest: SubtestId
  difficulty: Difficulty
  mode: 'count' | 'timed'
  count: number // target items (count mode) / safety cap (timed mode)
  seconds: number // time limit (timed mode)
  instantFeedback: boolean
  seed: number
  onFinish: (run: SubtestRun) => void
}

export type RunPhase = 'answering' | 'feedback'

export interface UseSubtestRunState {
  item: Item
  index: number // zero-based index of current item
  answeredCount: number
  count: number
  mode: 'count' | 'timed'
  seconds: number
  phase: RunPhase
  selected: number[]
  isMulti: boolean
  feedback: { correctIndices: number[] } | null
  setSelected: (indices: number[]) => void
  submit: () => void // submit current selection (multi) / used by Enter
  advance: () => void // move past feedback to next item
  finish: () => void // force-finish (timed expiry)
  runStart: number
}

function correctIndicesOf(item: Item): number[] {
  if (item.correctSet !== undefined) return item.correctSet
  if (item.correctIndex !== undefined) return [item.correctIndex]
  return []
}

/**
 * Runs ONE subtest stream and reports a finished SubtestRun via onFinish.
 * Generates items lazily, one per index, with a different rng seed per item.
 */
export function useSubtestRun(opts: UseSubtestRunOpts): UseSubtestRunState {
  const { subtest, difficulty, mode, count, seconds, instantFeedback, seed, onFinish } = opts

  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number[]>([])
  const [phase, setPhaseState] = useState<RunPhase>('answering')
  const answeredRef = useRef<AnsweredItem[]>([])
  const itemStartRef = useRef<number>(Date.now())
  const runStartRef = useRef<number>(Date.now())
  const finishedRef = useRef(false)
  // Tracks the phase via a ref so re-entrant advance() calls (keyboard
  // auto-repeat firing multiple keydowns before React re-renders) see the
  // up-to-date phase rather than a stale captured closure value.
  const phaseRef = useRef<RunPhase>('answering')

  // Lazily generate the item for the current index. Memoized so the same item
  // object is stable across re-renders within an index.
  const item = useMemo<Item>(() => {
    const def = SUBTESTS[subtest]
    return def.generate(difficulty, makeRng(seed + index))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtest, difficulty, seed, index])

  const isMulti = item.correctSet !== undefined

  // Set phase state and keep phaseRef synchronized for re-entrancy guards.
  const setPhase = useCallback((p: RunPhase) => {
    phaseRef.current = p
    setPhaseState(p)
  }, [])

  // Reset the per-item timer whenever we move to a fresh item to answer.
  useEffect(() => {
    if (phase === 'answering') {
      itemStartRef.current = Date.now()
    }
  }, [index, phase])

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    const run: SubtestRun = {
      subtest,
      difficulty,
      answered: answeredRef.current,
      elapsedMs: Date.now() - runStartRef.current,
    }
    onFinishRef.current(run)
  }, [subtest, difficulty])

  // Advance to the next item or finish (count mode reaching target / cap).
  const advance = useCallback(() => {
    // Re-entrancy guard: only advance from the feedback phase. Keyboard
    // auto-repeat can fire multiple keydowns before React re-renders and the
    // stale submit closure can call advance() again; checking phaseRef (not a
    // captured value) makes the second rapid call a no-op so we never skip an
    // item. Setting phaseRef synchronously below closes the window.
    if (finishedRef.current) return
    if (phaseRef.current !== 'feedback') return
    phaseRef.current = 'answering'
    const target = count // count is the cap in both count and timed modes
    if (answeredRef.current.length >= target) {
      finish()
      return
    }
    setSelected([])
    setPhase('answering')
    setIndex((i) => i + 1)
  }, [count, finish, setPhase])

  // Record the current selection as an answered item.
  const recordAnswer = useCallback(
    (sel: number[]) => {
      const normalized = sel.length === 0 ? null : sel
      const correct = isAnswerCorrect(item, normalized)
      const entry: AnsweredItem = {
        item,
        selected: normalized,
        correct,
        msTaken: Date.now() - itemStartRef.current,
      }
      answeredRef.current = [...answeredRef.current, entry]
    },
    [item],
  )

  // Commit an answer (selection) then either show feedback or auto-advance.
  const commit = useCallback(
    (sel: number[]) => {
      if (phase !== 'answering' || finishedRef.current) return
      recordAnswer(sel)
      if (instantFeedback) {
        setPhase('feedback')
      } else {
        // record() updated the ref; check cap / target then advance.
        if (answeredRef.current.length >= count) {
          finish()
        } else {
          setSelected([])
          setIndex((i) => i + 1)
        }
      }
    },
    [phase, recordAnswer, instantFeedback, count, finish, setPhase],
  )

  // Single-answer: selecting an option commits immediately.
  // Multi-answer: selecting toggles; commit happens on submit (Enter).
  const handleSelect = useCallback(
    (indices: number[]) => {
      if (phase !== 'answering' || finishedRef.current) return
      if (isMulti) {
        setSelected(indices)
      } else {
        setSelected(indices)
        commit(indices)
      }
    },
    [phase, isMulti, commit],
  )

  // Enter handler: submit (multi) during answering, or advance during feedback.
  const submit = useCallback(() => {
    if (finishedRef.current) return
    if (phase === 'feedback') {
      advance()
      return
    }
    if (isMulti) {
      // Pressing Enter with nothing selected is ignored: the user must pick at
      // least one option before Enter submits a multi-select item. (Single-
      // answer items commit on selection, not Enter, so are unaffected.)
      if (selected.length === 0) return
      commit(selected)
    }
  }, [phase, isMulti, commit, selected, advance])

  // Global Enter key: handle feedback-advance and multi-submit.
  // (OptionList owns number/letter keys.)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      submit()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [submit])

  const feedback =
    phase === 'feedback' ? { correctIndices: correctIndicesOf(item) } : null

  return {
    item,
    index,
    answeredCount: answeredRef.current.length,
    count,
    mode,
    seconds,
    phase,
    selected,
    isMulti,
    feedback,
    setSelected: handleSelect,
    submit,
    advance,
    finish,
    runStart: runStartRef.current,
  }
}
