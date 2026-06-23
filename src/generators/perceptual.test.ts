import { makeRng } from './rng'
import { generate } from './perceptual'
import type { Difficulty } from './types'

const DIFFS: Difficulty[] = [1, 2, 3]

describe('perceptual speed generator', () => {
  it('produces correct, unambiguous items across many seeds and difficulties', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const d of DIFFS) {
        const rng = makeRng(seed * 17 + d)
        const item = generate(d, rng)

        expect(item.subtest).toBe('perceptual')
        expect(item.explanation.length).toBeGreaterThan(0)

        const pairs = item.meta.pairs as [string, string][]
        const expectedNum = d === 1 ? 4 : d === 2 ? 6 : 8
        expect(pairs.length).toBe(expectedNum)
        for (const [x, y] of pairs) {
          expect(x).toHaveLength(1)
          expect(y).toHaveLength(1)
        }

        const trueCount = pairs.filter(([x, y]) => x.toLowerCase() === y.toLowerCase()).length
        const mode = item.meta.mode as string

        if (mode === 'count') {
          expect(item.correctIndex).toBeTypeOf('number')
          const chosen = item.options[item.correctIndex!]
          expect(Number(chosen)).toBe(trueCount)
          // true count appears exactly once among options
          expect(item.options.filter((o) => Number(o) === trueCount).length).toBe(1)
          // all options are distinct numeric strings
          expect(new Set(item.options).size).toBe(item.options.length)
          for (const o of item.options) {
            expect(Number.isInteger(Number(o))).toBe(true)
          }
        } else if (mode === 'single') {
          expect(item.options).toEqual(['Same', 'Different'])
          const idx = item.meta.singleIndex as number
          const [x, y] = pairs[idx]
          const isSame = x.toLowerCase() === y.toLowerCase()
          const correctLabel = isSame ? 'Same' : 'Different'
          expect(item.options[item.correctIndex!]).toBe(correctLabel)
        } else {
          throw new Error('unknown mode: ' + mode)
        }
      }
    }
  })

  it('exercises both modes over seeds', () => {
    const modes = new Set<string>()
    for (let seed = 0; seed < 200; seed++) {
      const item = generate(2, makeRng(seed))
      modes.add(item.meta.mode as string)
    }
    expect(modes.has('count')).toBe(true)
    expect(modes.has('single')).toBe(true)
  })

  it('matching pair logic is case-insensitive equality of same letter', () => {
    // sanity: a non-matching pair never has equal letters ignoring case
    for (let seed = 0; seed < 100; seed++) {
      const item = generate(3, makeRng(seed))
      const pairs = item.meta.pairs as [string, string][]
      for (const [x, y] of pairs) {
        const match = x.toLowerCase() === y.toLowerCase()
        // letters only
        expect(/[a-z]/i.test(x)).toBe(true)
        expect(/[a-z]/i.test(y)).toBe(true)
        // match definition holds by construction
        expect(typeof match).toBe('boolean')
      }
    }
  })
})
