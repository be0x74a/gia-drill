import { makeRng } from './rng'

describe('makeRng', () => {
  it('is deterministic: same seed produces identical next() sequence', () => {
    const a = makeRng(12345)
    const b = makeRng(12345)
    const seqA = Array.from({ length: 100 }, () => a.next())
    const seqB = Array.from({ length: 100 }, () => b.next())
    expect(seqA).toEqual(seqB)
  })

  it('produces different sequences for different seeds', () => {
    const a = makeRng(1)
    const b = makeRng(2)
    const seqA = Array.from({ length: 50 }, () => a.next())
    const seqB = Array.from({ length: 50 }, () => b.next())
    expect(seqA).not.toEqual(seqB)
  })

  it('next() always in [0,1)', () => {
    const r = makeRng(99)
    // Accumulate violations and assert once — calling expect() inside a tight
    // loop is slow enough to time out under parallel CPU load.
    let outOfRange = 0
    for (let i = 0; i < 10000; i++) {
      const v = r.next()
      if (!(v >= 0 && v < 1)) outOfRange++
    }
    expect(outOfRange).toBe(0)
  })

  it('int(min,max) always within inclusive range and hits both ends', () => {
    const r = makeRng(7)
    let sawMin = false
    let sawMax = false
    let invalid = 0
    for (let i = 0; i < 20000; i++) {
      const v = r.int(3, 8)
      if (v < 3 || v > 8 || !Number.isInteger(v)) invalid++
      if (v === 3) sawMin = true
      if (v === 8) sawMax = true
    }
    expect(invalid).toBe(0)
    expect(sawMin).toBe(true)
    expect(sawMax).toBe(true)
  })

  it('int with min===max always returns that value', () => {
    const r = makeRng(5)
    for (let i = 0; i < 100; i++) {
      expect(r.int(4, 4)).toBe(4)
    }
  })

  it('shuffle returns a permutation (same multiset) and does not mutate input', () => {
    const r = makeRng(42)
    const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    const before = input.slice()
    let sawDifferentOrder = false
    for (let i = 0; i < 50; i++) {
      const out = r.shuffle(input)
      expect(out).not.toBe(input) // new array
      expect(input).toEqual(before) // no mutation
      expect(out.slice().sort((x, y) => x - y)).toEqual(before)
      if (JSON.stringify(out) !== JSON.stringify(before)) sawDifferentOrder = true
    }
    expect(sawDifferentOrder).toBe(true)
  })

  it('pick returns an element from the array', () => {
    const r = makeRng(3)
    const arr = ['a', 'b', 'c']
    for (let i = 0; i < 100; i++) {
      expect(arr).toContain(r.pick(arr))
    }
  })

  it('bool returns both true and false', () => {
    const r = makeRng(11)
    let t = false
    let f = false
    for (let i = 0; i < 1000; i++) {
      if (r.bool()) t = true
      else f = true
    }
    expect(t).toBe(true)
    expect(f).toBe(true)
  })
})
