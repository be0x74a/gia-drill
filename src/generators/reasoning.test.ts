import { makeRng } from './rng'
import { generate } from './reasoning'
import type { Difficulty } from './types'

const DIFFS: Difficulty[] = [1, 2, 3]

describe('reasoning generator', () => {
  it('produces sound, unambiguous items across many seeds and difficulties', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const d of DIFFS) {
        const rng = makeRng(seed * 13 + d)
        const item = generate(d, rng)

        expect(item.subtest).toBe('reasoning')
        expect(item.prompt.length).toBeGreaterThan(0)
        expect(item.explanation.length).toBeGreaterThan(0)
        expect(item.options.length).toBeGreaterThanOrEqual(2)

        // meta carries the ground-truth ordering: most -> least
        const order = item.meta.order as string[]
        expect(Array.isArray(order)).toBe(true)
        // strict total ordering => all distinct
        expect(new Set(order).size).toBe(order.length)

        const expectedActors = d === 1 ? 2 : d === 2 ? 3 : 4
        expect(order.length).toBe(expectedActors)

        // rank: index in order (0 = most extreme / "est")
        const rank = new Map<string, number>()
        order.forEach((a, i) => rank.set(a, i))

        const qType = item.meta.qType as string

        if (qType === 'superlative') {
          // unique extreme; options are the actors
          expect(item.correctIndex).toBeTypeOf('number')
          const which = item.meta.superlativeWhich as 'most' | 'least'
          const target = which === 'most' ? order[0] : order[order.length - 1]
          expect(item.options[item.correctIndex!]).toBe(target)
          // target appears exactly once among options
          expect(item.options.filter((o) => o === target).length).toBe(1)
        } else if (qType === 'relational') {
          // yes/no question. meta has subjectA, subjectB and whether A > B in the
          // queried relation direction.
          expect(item.options).toContain('Yes')
          expect(item.options).toContain('No')
          // We deliberately never offer "Can't tell" since the chain is complete.
          expect(item.options).not.toContain("Can't tell")
          const a = item.meta.relA as string
          const b = item.meta.relB as string
          // queriedTruth: is the statement "A is <comparative> than B" true given order?
          const queriedTruth = item.meta.queriedTruth as boolean
          // verify against ground truth ordering. comparativeHigher tells us whether
          // the comparative means "more extreme" (rank lower index) e.g. taller.
          const comparativeHigher = item.meta.comparativeHigher as boolean
          const aMoreExtreme = rank.get(a)! < rank.get(b)!
          const actualTruth = comparativeHigher ? aMoreExtreme : !aMoreExtreme
          expect(queriedTruth).toBe(actualTruth)
          const correctLabel = queriedTruth ? 'Yes' : 'No'
          expect(item.options[item.correctIndex!]).toBe(correctLabel)
        } else {
          throw new Error('unknown qType: ' + qType)
        }

        // statements must all be consistent with the ordering (no contradictions).
        const statements = item.meta.statements as {
          a: string
          b: string
          aMoreExtreme: boolean
        }[]
        for (const s of statements) {
          const truthByOrder = rank.get(s.a)! < rank.get(s.b)!
          expect(s.aMoreExtreme).toBe(truthByOrder)
        }
      }
    }
  })

  it('superlative answers are genuinely unique (one strict extreme)', () => {
    for (let seed = 0; seed < 100; seed++) {
      const rng = makeRng(seed + 1000)
      const item = generate(3, rng)
      if (item.meta.qType !== 'superlative') continue
      const order = item.meta.order as string[]
      // strict ordering already guarantees uniqueness, but assert no duplicate ranks
      expect(new Set(order).size).toBe(order.length)
      const target = item.options[item.correctIndex!]
      const which = item.meta.superlativeWhich as 'most' | 'least'
      expect(target).toBe(which === 'most' ? order[0] : order[order.length - 1])
    }
  })
})
