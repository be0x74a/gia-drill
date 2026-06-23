import { makeRng } from './rng'
import { generate } from './wordMeaning'
import lexicon from './lexicon.json'
import type { Difficulty } from './types'

const DIFFS: Difficulty[] = [1, 2, 3]

// Build lookup helpers from the lexicon.
const clusterOf = new Map<string, string>()
for (const c of lexicon.clusters) {
  for (const w of c.words) clusterOf.set(w, c.meaning)
}
const antonymsOf = new Map<string, Set<string>>()
for (const [a, b] of lexicon.antonyms) {
  if (!antonymsOf.has(a)) antonymsOf.set(a, new Set())
  if (!antonymsOf.has(b)) antonymsOf.set(b, new Set())
  antonymsOf.get(a)!.add(b)
  antonymsOf.get(b)!.add(a)
}

describe('lexicon integrity', () => {
  it('meets count minimums and has no cross-cluster word duplication', () => {
    expect(lexicon.clusters.length).toBeGreaterThanOrEqual(40)
    expect(lexicon.antonyms.length).toBeGreaterThanOrEqual(30)
    for (const c of lexicon.clusters) {
      expect(c.words.length).toBeGreaterThanOrEqual(3)
    }
    const seen = new Map<string, string>()
    for (const c of lexicon.clusters) {
      for (const w of c.words) {
        expect(seen.has(w)).toBe(false)
        seen.set(w, c.meaning)
      }
    }
    const all = new Set<string>(seen.keys())
    for (const [a, b] of lexicon.antonyms) {
      all.add(a)
      all.add(b)
    }
    expect(all.size).toBeGreaterThanOrEqual(300)
  })
})

describe('word meaning generator', () => {
  it('produces sound, unambiguous items across seeds and difficulties', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const d of DIFFS) {
        const rng = makeRng(seed * 23 + d)
        const item = generate(d, rng)

        expect(item.subtest).toBe('wordMeaning')
        expect(item.explanation.length).toBeGreaterThan(0)
        const mode = item.meta.mode as string

        if (mode === 'synonyms') {
          // correctSet = indices of the two synonyms; they share a cluster and no
          // other option shares it.
          expect(item.correctSet).toBeDefined()
          expect(item.correctSet!.length).toBe(2)
          const [i, j] = item.correctSet!
          const wi = item.options[i]
          const wj = item.options[j]
          expect(clusterOf.get(wi)).toBeDefined()
          expect(clusterOf.get(wi)).toBe(clusterOf.get(wj))
          const sharedCluster = clusterOf.get(wi)
          // every OTHER option must not be in the shared cluster
          item.options.forEach((w, idx) => {
            if (idx === i || idx === j) return
            expect(clusterOf.get(w)).not.toBe(sharedCluster)
          })
          // correctSet sorted ascending
          expect(item.correctSet!.slice().sort((a, b) => a - b)).toEqual(item.correctSet)
        } else if (mode === 'odd') {
          expect(item.correctIndex).toBeTypeOf('number')
          const outsider = item.options[item.correctIndex!]
          // exactly one option is outside the shared cluster
          const clusters = item.options.map((w) => clusterOf.get(w))
          // determine the majority cluster (the shared one)
          const counts = new Map<string | undefined, number>()
          for (const c of clusters) counts.set(c, (counts.get(c) ?? 0) + 1)
          // shared cluster is the one with >=2 (actually n-1)
          let shared: string | undefined
          for (const [c, n] of counts) if (n >= 2) shared = c
          expect(shared).toBeDefined()
          const outside = item.options.filter((w) => clusterOf.get(w) !== shared)
          expect(outside.length).toBe(1)
          expect(outside[0]).toBe(outsider)
        } else if (mode === 'opposite') {
          expect(item.correctIndex).toBeTypeOf('number')
          const target = item.meta.target as string
          const answer = item.options[item.correctIndex!]
          // answer is a listed antonym of target
          expect(antonymsOf.get(target)?.has(answer)).toBe(true)
          const aCluster = clusterOf.get(answer)
          // no distractor is also an antonym OR synonym of target
          item.options.forEach((w, idx) => {
            if (idx === item.correctIndex) return
            // not an antonym
            expect(antonymsOf.get(target)?.has(w) ?? false).toBe(false)
            // not a synonym (same cluster as target, if target is in a cluster)
            const tCluster = clusterOf.get(target)
            if (tCluster !== undefined) {
              expect(clusterOf.get(w)).not.toBe(tCluster)
            }
            // not a synonym of the ANSWER either: a word in the answer's cluster
            // would itself be a valid opposite of the target, creating a second
            // correct answer. (The generator forbids the answer's cluster.)
            if (aCluster !== undefined) {
              expect(clusterOf.get(w)).not.toBe(aCluster)
            }
            // also the distractor itself isn't the target
            expect(w).not.toBe(target)
          })
          // exactly one correct antonym among options
          const antCount = item.options.filter((w) => antonymsOf.get(target)?.has(w)).length
          expect(antCount).toBe(1)
        } else {
          throw new Error('unknown mode: ' + mode)
        }

        // options distinct
        expect(new Set(item.options).size).toBe(item.options.length)
      }
    }
  })

  it('exercises all three modes', () => {
    const modes = new Set<string>()
    for (let seed = 0; seed < 300; seed++) {
      modes.add(generate(2, makeRng(seed)).meta.mode as string)
    }
    expect(modes.has('synonyms')).toBe(true)
    expect(modes.has('odd')).toBe(true)
    expect(modes.has('opposite')).toBe(true)
  })
})
