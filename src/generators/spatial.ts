import type { Difficulty, Item, RNG, SvgSpec } from './types'
import { isChiral, pathFromPoints, type Point } from './spatialGeom'

const VIEWBOX = '0 0 100 100'
const CX = 50
const CY = 50

// Visible colors on a near-black (bg-neutral-950) background.
const STIMULUS_FILL = '#818cf8' // indigo-400 accent for the reference shape
const CANDIDATE_FILL = '#cbd5e1' // slate-300, light so it shows on dark buttons
const CANDIDATE_STROKE = '#475569' // slate-600 subtle outline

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

function stimulusSpec(d: string): SvgSpec {
  return { viewBox: VIEWBOX, paths: [{ d, fill: STIMULUS_FILL, stroke: CANDIDATE_STROKE }] }
}

function rotationSpec(d: string, angle: number): SvgSpec {
  return {
    viewBox: VIEWBOX,
    paths: [
      {
        d,
        transform: `rotate(${angle} ${CX} ${CY})`,
        fill: CANDIDATE_FILL,
        stroke: CANDIDATE_STROKE,
      },
    ],
  }
}

function reflectionSpec(d: string, rng: RNG): SvgSpec {
  // mirror across vertical axis through center, optionally then rotate.
  const angle = rng.pick([0, ...ROTATION_ANGLES])
  const mirror = `translate(${2 * CX} 0) scale(-1 1)`
  const transform = angle === 0 ? mirror : `rotate(${angle} ${CX} ${CY}) ${mirror}`
  return { viewBox: VIEWBOX, paths: [{ d, transform, fill: CANDIDATE_FILL, stroke: CANDIDATE_STROKE }] }
}

export function generate(difficulty: Difficulty, rng: RNG): Item {
  const pts = makeChiralPolygon(rng)
  const d = pathFromPoints(pts)
  const stimulusSvg = stimulusSpec(d)

  const numCandidates = difficulty === 1 ? 4 : difficulty === 2 ? (rng.bool() ? 4 : 5) : 5

  // Mode A (single): exactly one rotation; pick it.
  // Mode B (multi): select all rotations (at least one of each kind).
  const mode: 'single' | 'multi' = rng.bool() ? 'single' : 'multi'

  let numRotations: number
  if (mode === 'single') {
    numRotations = 1
  } else {
    // between 1 and numCandidates-1 so there's at least one of each kind.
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
      prompt: 'Which shape is the same as the original, just rotated (not a mirror image)?',
      options,
      optionSvgs,
      stimulusSvg,
      correctIndex,
      explanation:
        'Only one candidate is a pure rotation of the original; the others are mirror images.',
      meta: { mode, kinds: shuffledKinds },
    }
  }

  // multi mode: select all rotations
  const rotationIndices = shuffledKinds
    .map((k, i) => (k === 'rotation' ? i : -1))
    .filter((i) => i >= 0)
  const correctLabels = rotationIndices.map((i) => options[i]).join(' and ')

  return {
    subtest: 'spatial',
    prompt: 'Select all the shapes that are rotations of the original (not mirror images).',
    options,
    optionSvgs,
    stimulusSvg,
    correctSet: rotationIndices,
    explanation: `${correctLabels} ${
      rotationIndices.length === 1 ? 'is a rotation' : 'are rotations'
    } of the original; the rest are mirror images.`,
    meta: { mode, kinds: shuffledKinds },
  }
}
