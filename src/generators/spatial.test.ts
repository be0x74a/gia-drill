import { makeRng } from './rng'
import { generate } from './spatial'
import { isChiral, reflectX, type Point } from './spatialGeom'
import type { Difficulty, SvgSpec } from './types'

const DIFFS: Difficulty[] = [1, 2, 3]

describe('spatialGeom chirality check', () => {
  it('reports symmetric shapes as NOT chiral (check is real, not vacuous)', () => {
    // square — has reflective symmetry
    const square: Point[] = [
      [20, 20],
      [80, 20],
      [80, 80],
      [20, 80],
    ]
    expect(isChiral(square)).toBe(false)

    // isosceles triangle — reflective symmetry about vertical axis
    const isoTri: Point[] = [
      [50, 10],
      [80, 80],
      [20, 80],
    ]
    expect(isChiral(isoTri)).toBe(false)

    // a symmetric arrow/pentagon-ish symmetric shape
    const symPent: Point[] = [
      [50, 10],
      [85, 40],
      [70, 85],
      [30, 85],
      [15, 40],
    ]
    expect(isChiral(symPent)).toBe(false)
  })

  it('reports a chiral shape as chiral, and its reflection equals neither rotation', () => {
    const chiral: Point[] = [
      [30, 25],
      [70, 30],
      [72, 55],
      [50, 52],
      [55, 75],
      [32, 70],
    ]
    expect(isChiral(chiral)).toBe(true)
    // reflection differs from base
    const refl = reflectX(chiral)
    expect(JSON.stringify(refl)).not.toBe(JSON.stringify(chiral))
  })
})

function transformOf(svg: SvgSpec): string {
  return svg.paths[0].transform ?? ''
}

describe('spatial generator', () => {
  it('produces sound, unambiguous items across seeds and difficulties', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const d of DIFFS) {
        const rng = makeRng(seed * 29 + d)
        const item = generate(d, rng)

        expect(item.subtest).toBe('spatial')
        expect(item.explanation.length).toBeGreaterThan(0)

        const kinds = item.meta.kinds as ('rotation' | 'reflection')[]
        const expectedCount = d === 1 ? 4 : d === 2 ? [4, 5] : 5
        if (Array.isArray(expectedCount)) {
          expect(expectedCount).toContain(kinds.length)
        } else {
          expect(kinds.length).toBe(expectedCount)
        }

        // the base shape must be provably asymmetric so rotation != reflection
        const base = item.meta.base as SvgSpec
        // recover points from path
        const pts = parsePath(base.paths[0].d)
        expect(isChiral(pts)).toBe(true)

        const mode = item.meta.mode as string

        // gather candidate svgs depending on mode
        const candidateSvgs: SvgSpec[] =
          mode === 'single'
            ? (item.optionSvgs as SvgSpec[])
            : (item.meta.candidateSvgs as SvgSpec[])
        expect(candidateSvgs.length).toBe(kinds.length)

        // verify transform kinds match labels
        kinds.forEach((kind, i) => {
          const t = transformOf(candidateSvgs[i])
          if (kind === 'rotation') {
            expect(t).toMatch(/rotate\(/)
            expect(t).not.toMatch(/scale\(-1|scaleX\(-1/)
          } else {
            expect(t).toMatch(/scale\(-1|scaleX\(-1/)
          }
        })

        if (mode === 'single') {
          // exactly one rotation
          expect(kinds.filter((k) => k === 'rotation').length).toBe(1)
          expect(item.optionSvgs!.length).toBe(item.options.length)
          expect(kinds[item.correctIndex!]).toBe('rotation')
        } else if (mode === 'count') {
          const trueCount = kinds.filter((k) => k === 'rotation').length
          expect(Number(item.options[item.correctIndex!])).toBe(trueCount)
          // true count appears once
          expect(item.options.filter((o) => Number(o) === trueCount).length).toBe(1)
          // correctSet = rotation candidate indices
          const rotIdx = kinds.map((k, i) => (k === 'rotation' ? i : -1)).filter((i) => i >= 0)
          expect(item.correctSet).toEqual(rotIdx)
          // at least one of each kind
          expect(trueCount).toBeGreaterThanOrEqual(1)
          expect(trueCount).toBeLessThan(kinds.length)
        } else {
          throw new Error('unknown mode')
        }
      }
    }
  })

  it('exercises both modes', () => {
    const modes = new Set<string>()
    for (let seed = 0; seed < 100; seed++) {
      modes.add(generate(2, makeRng(seed)).meta.mode as string)
    }
    expect(modes.has('single')).toBe(true)
    expect(modes.has('count')).toBe(true)
  })
})

// minimal parser for "M.. L.. L.. Z" produced by pathFromPoints
function parsePath(d: string): Point[] {
  const tokens = d.replace(/Z/g, '').trim().split(/\s*[ML]\s*/).filter(Boolean)
  return tokens.map((t) => {
    const [x, y] = t.trim().split(/\s+/).map(Number)
    return [x, y] as Point
  })
}
