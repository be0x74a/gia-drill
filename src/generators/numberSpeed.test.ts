import { makeRng } from './rng'
import { generate } from './numberSpeed'
import type { Difficulty } from './types'

const DIFFS: Difficulty[] = [1, 2, 3]

function sumDist(x: number, others: number[]): number {
  return others.reduce((acc, o) => acc + Math.abs(x - o), 0)
}

describe('number speed generator', () => {
  it('marks the strictly-furthest outlier, unambiguously, across seeds and difficulties', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const d of DIFFS) {
        const rng = makeRng(seed * 19 + d)
        const item = generate(d, rng)

        expect(item.subtest).toBe('numberSpeed')
        expect(item.explanation.length).toBeGreaterThan(0)
        expect(item.options).toHaveLength(3)
        expect(item.correctIndex).toBeTypeOf('number')

        const nums = (item.meta.numbers as number[]).slice()
        expect(nums).toHaveLength(3)
        for (const n of nums) {
          expect(n).toBeGreaterThanOrEqual(10)
          expect(n).toBeLessThanOrEqual(99)
        }

        // outlier per meta
        const outlier = item.meta.outlier as number
        expect(item.options[item.correctIndex!]).toBe(String(outlier))

        // compute sum-of-distances for each number
        const dists = nums.map((n) => sumDist(n, nums.filter((m, i) => nums.indexOf(n) !== i || m !== n)))
        // safer recompute using indices
        const sd = nums.map((_, i) => {
          const others = nums.filter((_v, j) => j !== i)
          return sumDist(nums[i], others)
        })
        const max = Math.max(...sd)
        const maxIdxs = sd.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0)
        // strictly largest => exactly one index achieves the max
        expect(maxIdxs.length).toBe(1)
        const outlierIdx = nums.indexOf(outlier)
        expect(maxIdxs[0]).toBe(outlierIdx)

        // the two non-outliers are closer to each other than either is to the outlier
        const nonOutliers = nums.filter((n) => n !== outlier)
        expect(nonOutliers).toHaveLength(2)
        const between = Math.abs(nonOutliers[0] - nonOutliers[1])
        expect(between).toBeLessThan(Math.abs(nonOutliers[0] - outlier))
        expect(between).toBeLessThan(Math.abs(nonOutliers[1] - outlier))

        // options correspond to the three numbers
        expect(item.options.slice().sort()).toEqual(nums.map(String).slice().sort())
        // (suppress unused)
        void dists
      }
    }
  })
})
