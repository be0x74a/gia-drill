import type { Generator, SubtestId } from './types'
import { generate as reasoning } from './reasoning'
import { generate as perceptual } from './perceptual'
import { generate as numberSpeed } from './numberSpeed'
import { generate as wordMeaning } from './wordMeaning'
import { generate as spatial } from './spatial'

export interface SubtestDef {
  id: SubtestId
  label: string
  instructions: string
  generate: Generator
}

export const SUBTESTS: Record<SubtestId, SubtestDef> = {
  reasoning: {
    id: 'reasoning',
    label: 'Reasoning',
    instructions:
      'Read the statements and work out the order, then answer who is the most/least or whether a comparison is true.',
    generate: reasoning,
  },
  perceptual: {
    id: 'perceptual',
    label: 'Perceptual Speed',
    instructions:
      'Scan the letter pairs quickly and count how many are the same letter (ignoring upper/lower case).',
    generate: perceptual,
  },
  numberSpeed: {
    id: 'numberSpeed',
    label: 'Number Speed & Accuracy',
    instructions: 'Pick the number that is furthest away from the other two.',
    generate: numberSpeed,
  },
  wordMeaning: {
    id: 'wordMeaning',
    label: 'Word Meaning',
    instructions:
      'Find the words that match in meaning, the odd one out, or the opposite, as the question asks.',
    generate: wordMeaning,
  },
  spatial: {
    id: 'spatial',
    label: 'Spatial Visualization',
    instructions:
      'Compare the shapes: a rotated shape is the same as the original; a mirror image is different.',
    generate: spatial,
  },
}

export const SUBTEST_ORDER: SubtestId[] = [
  'reasoning',
  'perceptual',
  'numberSpeed',
  'wordMeaning',
  'spatial',
]

export type { Difficulty, SubtestId, Item, RNG, Generator, SvgSpec } from './types'
export { makeRng } from './rng'
