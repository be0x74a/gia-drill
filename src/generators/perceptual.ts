import type { Difficulty, Item, RNG } from './types'

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('')

// Groups of visually confusable letters used to make scanning harder at higher
// difficulty. Digits are deliberately avoided.
const CONFUSABLE_GROUPS: string[][] = [
  ['b', 'd', 'p', 'q'],
  ['m', 'n'],
  ['i', 'l'],
  ['o', 'c', 'e'],
  ['u', 'v'],
  ['f', 't'],
  ['g', 'y'],
]

function randomCase(rng: RNG, letter: string): string {
  return rng.bool() ? letter.toUpperCase() : letter.toLowerCase()
}

function confusablePartner(rng: RNG, letter: string): string {
  const lower = letter.toLowerCase()
  const group = CONFUSABLE_GROUPS.find((g) => g.includes(lower))
  if (!group) return letter
  const others = group.filter((c) => c !== lower)
  if (others.length === 0) return letter
  return rng.pick(others)
}

export function generate(difficulty: Difficulty, rng: RNG): Item {
  const numPairs = difficulty === 1 ? 4 : difficulty === 2 ? 6 : 8
  const biasConfusable = difficulty >= 2

  const pairs: [string, string][] = []
  for (let i = 0; i < numPairs; i++) {
    const shouldMatch = rng.bool()
    if (shouldMatch) {
      const base = rng.pick(ALPHABET)
      pairs.push([randomCase(rng, base), randomCase(rng, base)])
    } else {
      // non-matching pair: two different letters.
      let base = rng.pick(ALPHABET)
      let other: string
      if (biasConfusable && rng.next() < 0.7) {
        other = confusablePartner(rng, base)
        // confusablePartner may return same letter if no group; ensure difference
        if (other.toLowerCase() === base.toLowerCase()) {
          do {
            other = rng.pick(ALPHABET)
          } while (other === base)
        }
      } else {
        do {
          other = rng.pick(ALPHABET)
        } while (other === base)
      }
      // randomize which side is which and casing
      let a = base
      let b = other
      if (rng.bool()) {
        const t = a
        a = b
        b = t
      }
      pairs.push([randomCase(rng, a), randomCase(rng, b)])
    }
  }

  const trueCount = pairs.filter(([x, y]) => x.toLowerCase() === y.toLowerCase()).length
  const pairsText = pairs.map(([x, y]) => `${x} ${y}`).join('   ')

  // Decide mode. ~70% count, ~30% single-pair same/different.
  const mode: 'count' | 'single' = rng.next() < 0.7 ? 'count' : 'single'

  if (mode === 'single') {
    const idx = rng.int(0, numPairs - 1)
    const [x, y] = pairs[idx]
    const isSame = x.toLowerCase() === y.toLowerCase()
    const options = ['Same', 'Different']
    const correctIndex = isSame ? 0 : 1
    const prompt = `Look at the highlighted pair (#${idx + 1}): ${x} ${y}. Are the two letters the same letter (ignoring case)?\nRow: ${pairsText}`
    return {
      subtest: 'perceptual',
      prompt,
      options,
      correctIndex,
      explanation: `Pair "${x} ${y}" is ${isSame ? 'the same letter' : 'different letters'} (ignoring case).`,
      meta: { mode, pairs, singleIndex: idx },
    }
  }

  // count mode: build a window of candidate counts including the truth.
  const candidates = buildCountOptions(rng, trueCount, numPairs)
  const optionStrings = candidates.map((n) => String(n))
  const correctIndex = candidates.indexOf(trueCount)
  const prompt = `How many of these letter pairs match (the same letter, ignoring case)?\n${pairsText}`

  return {
    subtest: 'perceptual',
    prompt,
    options: optionStrings,
    correctIndex,
    explanation: `${trueCount} of ${numPairs} pairs match (same letter ignoring case).`,
    meta: { mode, pairs, trueCount },
  }
}

function buildCountOptions(rng: RNG, trueCount: number, numPairs: number): number[] {
  // produce 4 distinct candidate counts in [0, numPairs], including trueCount.
  const set = new Set<number>([trueCount])
  // Prefer values clustered around the truth to make it a real discrimination.
  let guard = 0
  while (set.size < 4 && guard < 200) {
    guard++
    const delta = rng.int(-2, 2)
    const cand = trueCount + delta
    if (cand >= 0 && cand <= numPairs) set.add(cand)
  }
  // fallback fill if range too small
  for (let v = 0; v <= numPairs && set.size < 4; v++) set.add(v)
  const arr = Array.from(set)
  return rng.shuffle(arr)
}
