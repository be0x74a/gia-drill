export type Difficulty = 1 | 2 | 3
export type SubtestId = 'reasoning' | 'perceptual' | 'numberSpeed' | 'wordMeaning' | 'spatial'

export interface SvgSpec {
  viewBox: string
  paths: { d: string; transform?: string; fill?: string; stroke?: string }[]
}

export interface Item {
  subtest: SubtestId
  prompt: string
  options: string[] // text labels for each option (always present, even for SVG items)
  optionSvgs?: SvgSpec[] // present for spatial; same length as options
  stimulus?: string // isolated test data (letter pairs, target word) shown apart from the instruction
  stimulusSvg?: SvgSpec // reference shape shown above the question (spatial)
  correctIndex?: number // single-answer items
  correctSet?: number[] // multi-answer items ("how many ..."), sorted ascending
  explanation: string // one-line rationale for the review screen
  meta: Record<string, unknown>
}

export interface RNG {
  next(): number // [0,1)
  int(min: number, max: number): number // inclusive both ends
  pick<T>(arr: T[]): T
  shuffle<T>(arr: T[]): T[] // returns a NEW shuffled array
  bool(): boolean
}

export type Generator = (difficulty: Difficulty, rng: RNG) => Item
