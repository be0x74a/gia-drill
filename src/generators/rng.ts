import type { RNG } from './types'

/**
 * mulberry32 PRNG. Deterministic for a given seed.
 */
export function makeRng(seed: number): RNG {
  let a = seed >>> 0
  const next = (): number => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const int = (min: number, max: number): number => {
    // inclusive both ends
    return min + Math.floor(next() * (max - min + 1))
  }

  const pick = <T>(arr: T[]): T => {
    return arr[int(0, arr.length - 1)]
  }

  const shuffle = <T>(arr: T[]): T[] => {
    const copy = arr.slice()
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(0, i)
      const tmp = copy[i]
      copy[i] = copy[j]
      copy[j] = tmp
    }
    return copy
  }

  const bool = (): boolean => next() < 0.5

  return { next, int, pick, shuffle, bool }
}
