import type { SubtestId } from '../generators/types'

/**
 * Booklet-faithful exam definition. Mirrors the five tasks in the Thomas GIA
 * "Aptitude Example Booklet": each task is introduced, then 8 practice items are
 * offered, then the real task runs timed with no feedback — exactly the order
 * the booklet describes ("8 practice items to complete before you start each
 * task").
 *
 * The `blurb` / `how` copy is paraphrased from the booklet so the on-screen
 * instructions read the way the real assessment does.
 */
export interface ExamTask {
  subtest: SubtestId
  /** "Task 1: Reasoning" — booklet heading. */
  title: string
  /** One-line description of what the task measures. */
  blurb: string
  /** Step-by-step "how to answer" lines shown on the instruction screen. */
  how: string[]
  /** Timed main-task settings (counts mirror the existing full mock). */
  count: number
  seconds: number
}

/** Practice items offered before every task, per the booklet. */
export const PRACTICE_COUNT = 8

export const EXAM_TASKS: ExamTask[] = [
  {
    subtest: 'reasoning',
    title: 'Task 1: Reasoning',
    blurb:
      'A problem-solving task. Each question compares people — for example who is heavier or lighter, stronger or weaker than another.',
    how: [
      'Study the statement for as long as you need to understand it fully.',
      'When you are ready, click to reveal the question — the statement then disappears.',
      'Click the box that contains the correct answer.',
    ],
    count: 30,
    seconds: 300,
  },
  {
    subtest: 'perceptual',
    title: 'Task 2: Perceptual Speed',
    blurb:
      'Measures how fast and accurately you can check things in your head. You will see pairs of letters, each in its own box.',
    how: [
      'Decide how many pairs contain letters that are the same.',
      'A capital letter (like F) is the same as a small letter (like f).',
      'Click the box with the number of matching pairs.',
    ],
    count: 30,
    seconds: 150,
  },
  {
    subtest: 'numberSpeed',
    title: 'Task 3: Number Speed & Accuracy',
    blurb:
      'Measures your speed and accuracy carrying out number tasks in your head. Three numbers are shown.',
    how: [
      'Find the highest and the lowest of the three numbers.',
      'Decide which of those two is numerically further from the remaining number.',
      'Click the box with that number.',
    ],
    count: 30,
    seconds: 180,
  },
  {
    subtest: 'wordMeaning',
    title: 'Task 4: Word Meaning',
    blurb:
      'See how quickly you can spot how words relate. You will be given a small group of words.',
    how: [
      'Read the words and work out how they relate in meaning.',
      'Find the odd one out, the closest in meaning, or the opposite — as the question asks.',
      'Click the box with the word that answers the question.',
    ],
    count: 30,
    seconds: 240,
  },
  {
    subtest: 'spatial',
    title: 'Task 5: Spatial Visualisation',
    blurb:
      'See how quickly you can rotate shapes in your head. A rotated shape is the same; a mirror image is different no matter how it is turned.',
    how: [
      'Compare each shape with the original shown above it.',
      'A shape that is only rotated matches; a mirror image never matches.',
      'Click the matching shape, or select all matches when the question asks for them.',
    ],
    count: 24,
    seconds: 240,
  },
]
