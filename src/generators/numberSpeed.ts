import type { Difficulty, Item, RNG } from './types'

/**
 * Build a triple of distinct 2-digit numbers where two are clustered close
 * together and the third is the unambiguous outlier (strictly largest
 * sum-of-absolute-distances to the other two).
 */
export function generate(difficulty: Difficulty, rng: RNG): Item {
  // gap shrinks with difficulty; clusterSpread is how close the two near ones are.
  const gap = difficulty === 1 ? 20 : difficulty === 2 ? 12 : 7
  const clusterSpread = difficulty === 1 ? 4 : difficulty === 2 ? 5 : 5

  let a = 0
  let b = 0
  let c = 0

  // regenerate loop: produce a triple satisfying the gap/cluster invariants and
  // strict-outlier property.
  let guard = 0
  for (;;) {
    guard++
    if (guard > 10000) {
      // extremely unlikely fallback; well within range for d3.
      a = 30
      b = 33
      c = 60
      break
    }
    // pick cluster center and the two near numbers
    const center = rng.int(10, 99)
    const spread = rng.int(1, clusterSpread)
    a = center
    b = center + spread
    if (b > 99) continue
    if (a < 10 || b > 99) continue
    if (a === b) continue

    // outlier must be at least `gap` away from BOTH near numbers, and stay in range.
    // choose direction
    const lowOut = a - gap // furthest possible if below
    const highOut = b + gap
    const candidates: number[] = []
    // below the cluster
    for (let v = 10; v <= lowOut; v++) candidates.push(v)
    // above the cluster
    for (let v = highOut; v <= 99; v++) candidates.push(v)
    if (candidates.length === 0) continue
    c = rng.pick(candidates)

    // verify distinctness
    if (c === a || c === b) continue

    // verify strict-largest sum-of-distances and cluster property.
    const nums = [a, b, c]
    const sd = nums.map((_, i) => {
      const others = nums.filter((_v, j) => j !== i)
      return Math.abs(nums[i] - others[0]) + Math.abs(nums[i] - others[1])
    })
    const max = Math.max(...sd)
    const maxCount = sd.filter((v) => v === max).length
    if (maxCount !== 1) continue
    const outlierIdx = sd.indexOf(max)
    if (nums[outlierIdx] !== c) continue
    // two near ones closer to each other than to outlier
    if (!(Math.abs(a - b) < Math.abs(a - c) && Math.abs(a - b) < Math.abs(b - c))) continue
    break
  }

  const outlier = c
  const nums = rng.shuffle([a, b, c])
  const options = nums.map(String)
  const correctIndex = nums.indexOf(outlier)
  const near = [a, b]

  return {
    subtest: 'numberSpeed',
    prompt: `Which number is furthest from the other two?\n${nums.join('    ')}`,
    options,
    correctIndex,
    explanation: `${near[0]} and ${near[1]} are close together; ${outlier} is furthest from both.`,
    meta: { numbers: nums, outlier, near, gap },
  }
}
