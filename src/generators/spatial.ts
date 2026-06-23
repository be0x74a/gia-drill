import type { Difficulty, Item, RNG, SvgSpec } from './types'
import { isChiral, pathFromPoints, type Point } from './spatialGeom'

const VIEWBOX = '0 0 100 100'
const CX = 50
const CY = 50

const ROTATION_ANGLES = [45, 90, 135, 180, 225, 270, 315] // 0 excluded (trivial identity)

/**
 * Build a chiral (asymmetric) polygon. We jitter points on a circle and add a
 * deliberate notch so reflective symmetry is essentially impossible, then verify
 * chirality and regenerate if needed.
 */
function makeChiralPolygon(rng: RNG): Point[] {
  let guard = 0
  for (;;) {
    guard++
    const n = rng.int(5, 7)
    const pts: Point[] = []
    for (let i = 0; i < n; i++) {
      const baseAngle = (i / n) * Math.PI * 2
      const jitterA = (rng.next() - 0.5) * 0.6
      const radius = 18 + rng.int(0, 18) // 18..36
      const angle = baseAngle + jitterA
      pts.push([CX + Math.cos(angle) * radius, CY + Math.sin(angle) * radius])
    }
    // ensure it's a simple-enough, non-degenerate, and chiral polygon
    if (isChiral(pts)) return pts
    if (guard > 2000) {
      // deterministic chiral fallback (an L-ish / notched shape)
      return [
        [30, 25],
        [70, 30],
        [72, 55],
        [50, 52],
        [55, 75],
        [32, 70],
      ]
    }
  }
}

function rotationSpec(d: string, angle: number): SvgSpec {
  return { viewBox: VIEWBOX, paths: [{ d, transform: `rotate(${angle} ${CX} ${CY})`, fill: '#334155' }] }
}

function reflectionSpec(d: string, rng: RNG): SvgSpec {
  // mirror across vertical axis through center, optionally then rotate.
  const angle = rng.pick([0, ...ROTATION_ANGLES])
  const mirror = `translate(${2 * CX} 0) scale(-1 1)`
  const transform = angle === 0 ? mirror : `rotate(${angle} ${CX} ${CY}) ${mirror}`
  return { viewBox: VIEWBOX, paths: [{ d, transform, fill: '#334155' }] }
}

export function generate(difficulty: Difficulty, rng: RNG): Item {
  const pts = makeChiralPolygon(rng)
  const d = pathFromPoints(pts)
  const baseSvg: SvgSpec = { viewBox: VIEWBOX, paths: [{ d, fill: '#0f172a' }] }

  const numCandidates = difficulty === 1 ? 4 : difficulty === 2 ? (rng.bool() ? 4 : 5) : 5

  // Mode A: exactly one rotation. Mode B: count rotations.
  const mode: 'single' | 'count' = rng.bool() ? 'single' : 'count'

  let numRotations: number
  if (mode === 'single') {
    numRotations = 1
  } else {
    // between 1 and numCandidates-1 so the count is non-trivial and there's at
    // least one of each kind.
    numRotations = rng.int(1, numCandidates - 1)
  }

  const kinds: ('rotation' | 'reflection')[] = []
  for (let i = 0; i < numRotations; i++) kinds.push('rotation')
  for (let i = numRotations; i < numCandidates; i++) kinds.push('reflection')
  const shuffledKinds = rng.shuffle(kinds)

  const optionSvgs: SvgSpec[] = []
  const options: string[] = []
  shuffledKinds.forEach((kind, i) => {
    options.push(`Shape ${String.fromCharCode(65 + i)}`)
    if (kind === 'rotation') {
      const angle = rng.pick(ROTATION_ANGLES)
      optionSvgs.push(rotationSpec(d, angle))
    } else {
      optionSvgs.push(reflectionSpec(d, rng))
    }
  })

  if (mode === 'single') {
    const correctIndex = shuffledKinds.indexOf('rotation')
    return {
      subtest: 'spatial',
      prompt:
        'Which shape is the same as the original, just rotated (not a mirror image)?',
      options,
      optionSvgs,
      correctIndex,
      explanation:
        'Only one candidate is a pure rotation of the original; the others are mirror images.',
      meta: { mode, kinds: shuffledKinds, base: baseSvg },
    }
  }

  // count mode
  const rotationIndices = shuffledKinds
    .map((k, i) => (k === 'rotation' ? i : -1))
    .filter((i) => i >= 0)
  const trueCount = rotationIndices.length
  const countOptions = buildCountOptions(rng, trueCount, numCandidates)
  const correctIndex = countOptions.indexOf(trueCount)

  return {
    subtest: 'spatial',
    // options are count choices; the candidate shapes live in meta.candidateSvgs
    // since they don't correspond 1:1 to the count options.
    prompt: 'How many of these are rotations of the original (not mirror images)?',
    options: countOptions.map(String),
    correctIndex,
    correctSet: rotationIndices, // for review: which candidates are rotations
    explanation: `${trueCount} of ${numCandidates} candidates are rotations; the rest are mirror images.`,
    meta: { mode, kinds: shuffledKinds, base: baseSvg, candidateSvgs: optionSvgs },
  }
}

function buildCountOptions(rng: RNG, trueCount: number, numCandidates: number): number[] {
  const set = new Set<number>([trueCount])
  let guard = 0
  while (set.size < 4 && guard < 200) {
    guard++
    const cand = trueCount + rng.int(-2, 2)
    if (cand >= 0 && cand <= numCandidates) set.add(cand)
  }
  for (let v = 0; v <= numCandidates && set.size < 4; v++) set.add(v)
  return rng.shuffle(Array.from(set))
}
