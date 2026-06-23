// Geometry helpers for the spatial generator, kept separate so tests can verify
// the chirality (asymmetry) check independently.

export type Point = [number, number]

export function centroid(pts: Point[]): Point {
  let x = 0
  let y = 0
  for (const [px, py] of pts) {
    x += px
    y += py
  }
  return [x / pts.length, y / pts.length]
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}

interface VertexTuple {
  t: number // signed exterior turn angle at the vertex
  inE: number // length of the incoming edge (prev -> cur)
  outE: number // length of the outgoing edge (cur -> next)
}

// Build a per-vertex, rotation/translation-invariant description of a closed
// polygon. Each vertex records its turn angle and the two adjacent edge lengths.
function vertexTuples(pts: Point[]): VertexTuple[] {
  const n = pts.length
  const out: VertexTuple[] = []
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n]
    const cur = pts[i]
    const next = pts[(i + 1) % n]
    const v1: Point = [cur[0] - prev[0], cur[1] - prev[1]]
    const v2: Point = [next[0] - cur[0], next[1] - cur[1]]
    const cross = v1[0] * v2[1] - v1[1] * v2[0]
    const dot = v1[0] * v2[0] + v1[1] * v2[1]
    out.push({
      t: Math.atan2(cross, dot),
      inE: dist(prev, cur),
      outE: dist(cur, next),
    })
  }
  return out
}

const TURN_EPS = 1e-4
const LEN_EPS = 1e-3

function eqTuple(a: VertexTuple, b: VertexTuple): boolean {
  return (
    Math.abs(a.t - b.t) < TURN_EPS &&
    Math.abs(a.inE - b.inE) < LEN_EPS &&
    Math.abs(a.outE - b.outE) < LEN_EPS
  )
}

// Two vertex-tuple lists describe rotation/translation-congruent polygons iff one
// is a cyclic shift of the other (same traversal direction).
function congruentByRotation(a: VertexTuple[], b: VertexTuple[]): boolean {
  const n = a.length
  if (b.length !== n) return false
  for (let k = 0; k < n; k++) {
    let ok = true
    for (let i = 0; i < n; i++) {
      if (!eqTuple(a[i], b[(i + k) % n])) {
        ok = false
        break
      }
    }
    if (ok) return true
  }
  return false
}

// Reflect polygon across a vertical axis through its centroid (x -> -x). This
// reverses orientation (winding).
export function reflectX(pts: Point[]): Point[] {
  const [cx] = centroid(pts)
  return pts.map(([x, y]): Point => [2 * cx - x, y])
}

/**
 * Returns true if the polygon is CHIRAL — i.e. its mirror image cannot be
 * obtained by any rotation + translation. This guarantees rotations and
 * reflections of the shape are visually distinguishable.
 *
 * Method: reflect the polygon, traverse it in reverse order (restoring winding),
 * and test whether the result is rotation-congruent to the base.
 *
 * Note: the converse safety property — symmetric (achiral) shapes are reliably
 * reported as NOT chiral — is what matters for soundness here (we must never call
 * a symmetric shape chiral). The generator only emits 5–7 vertex polygons, for
 * which this test is exact in practice.
 */
export function isChiral(pts: Point[]): boolean {
  const base = vertexTuples(pts)
  const mirrorRestored = reflectX(pts).slice().reverse()
  const mirror = vertexTuples(mirrorRestored)
  return !congruentByRotation(base, mirror)
}

export function pathFromPoints(pts: Point[]): string {
  return (
    pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${round(x)} ${round(y)}`).join(' ') + ' Z'
  )
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000
}
