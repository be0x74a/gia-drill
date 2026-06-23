import { makeRng } from './rng'
import { generate } from './reasoning'
import type { Difficulty } from './types'

const DIFFS: Difficulty[] = [1, 2, 3]

interface RelWords {
  comparative: string
  oppComparative: string
  baseAdj: string
  superlativeMost: string
  superlativeLeast: string
}

// A directed pairwise constraint: `hi` is strictly more-extreme than `lo`
// (e.g. taller / faster / older). Both refer to the underlying ranking where
// "more extreme" === the comparative pole (e.g. tallest end).
interface Constraint {
  hi: string
  lo: string
}

/**
 * Parse a single statement sentence into a pairwise constraint WITHOUT looking
 * at any stored ordering. We only consult `rel` for the surface words (which is
 * explicitly allowed) — the directionality is reconstructed purely from the
 * sentence structure. Three forms are produced by the generator:
 *
 *   1. direct:    "X is <comparative> than Y."      => X more-extreme than Y
 *   2. reversed:  "X is <oppComparative> than Y."   => Y more-extreme than X
 *   3. negation:  "X is not as <baseAdj> as Y."     => Y more-extreme than X
 *
 * Returns null if the sentence is not a statement (e.g. the trailing question).
 */
function parseStatement(sentence: string, rel: RelWords): Constraint | null {
  const s = sentence.trim().replace(/[.?]$/, '')

  // Negation form first (it also contains "as ... as", distinct from "than").
  // "X is not as <baseAdj> as Y" means Y > X.
  const negRe = new RegExp(`^(\\w+) is not as ${escapeRe(rel.baseAdj)} as (\\w+)$`)
  const negM = negRe.exec(s)
  if (negM) {
    const [, x, y] = negM
    return { hi: y, lo: x }
  }

  // Direct comparative: "X is <comparative> than Y" => X > Y.
  const dirRe = new RegExp(`^(\\w+) is ${escapeRe(rel.comparative)} than (\\w+)$`)
  const dirM = dirRe.exec(s)
  if (dirM) {
    const [, x, y] = dirM
    return { hi: x, lo: y }
  }

  // Reversed comparative: "X is <oppComparative> than Y" => Y > X.
  const oppRe = new RegExp(`^(\\w+) is ${escapeRe(rel.oppComparative)} than (\\w+)$`)
  const oppM = oppRe.exec(s)
  if (oppM) {
    const [, x, y] = oppM
    return { hi: y, lo: x }
  }

  return null
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Split the leading run of statement sentences off from the trailing question.
// Statement sentences end in "." and the question ends in "?".
function statementSentences(prompt: string): string[] {
  // Take everything up to (and excluding) the final question sentence.
  const qIdx = prompt.lastIndexOf('?')
  const head = qIdx >= 0 ? prompt.slice(0, prompt.lastIndexOf('. ', qIdx) + 1) : prompt
  return head
    .split('.')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => s + '.')
}

// Build the transitive closure: moreExtreme.get(x) = set of actors strictly
// less-extreme than x (reachable downward through the constraint DAG).
function transitiveClosure(
  actors: string[],
  constraints: Constraint[],
): { closure: Map<string, Set<string>>; consistent: boolean } {
  const down = new Map<string, Set<string>>()
  for (const a of actors) down.set(a, new Set())
  for (const c of constraints) down.get(c.hi)!.add(c.lo)

  // Floyd-Warshall style reachability.
  let changed = true
  while (changed) {
    changed = false
    for (const x of actors) {
      const reach = down.get(x)!
      for (const mid of [...reach]) {
        for (const y of down.get(mid)!) {
          if (!reach.has(y)) {
            reach.add(y)
            changed = true
          }
        }
      }
    }
  }

  // Consistent iff acyclic: no actor reaches itself.
  let consistent = true
  for (const a of actors) {
    if (down.get(a)!.has(a)) consistent = false
  }
  return { closure: down, consistent }
}

describe('reasoning generator', () => {
  it('text phrasing independently encodes a consistent ordering that entails the answer', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const d of DIFFS) {
        const rng = makeRng(seed * 13 + d)
        const item = generate(d, rng)

        expect(item.subtest).toBe('reasoning')
        expect(item.prompt.length).toBeGreaterThan(0)
        expect(item.explanation.length).toBeGreaterThan(0)
        expect(item.options.length).toBeGreaterThanOrEqual(2)

        const expectedActors = d === 1 ? 2 : d === 2 ? 3 : 4
        // Surface words for the relation (allowed: we still reconstruct direction
        // ourselves from sentence structure).
        const rel = item.meta.rel as RelWords

        // --- INDEPENDENT PARSE of the natural-language statements ---
        const sentences = statementSentences(item.prompt)
        // exactly (n-1) chain statements, all parseable.
        expect(sentences.length).toBe(expectedActors - 1)
        const constraints: Constraint[] = []
        const actorSet = new Set<string>()
        for (const sent of sentences) {
          const c = parseStatement(sent, rel)
          expect(c, `unparseable statement: "${sent}"`).not.toBeNull()
          constraints.push(c!)
          actorSet.add(c!.hi)
          actorSet.add(c!.lo)
        }
        expect(actorSet.size).toBe(expectedActors)

        const actors = [...actorSet]
        const { closure, consistent } = transitiveClosure(actors, constraints)

        // (a) the TEXT-derived constraints are consistent (no contradiction).
        expect(consistent).toBe(true)

        // The chain must be a strict total order: for every distinct pair, exactly
        // one direction is entailed. (Proves the text fully determines ranking.)
        for (const x of actors) {
          for (const y of actors) {
            if (x === y) continue
            const xy = closure.get(x)!.has(y)
            const yx = closure.get(y)!.has(x)
            expect(xy || yx, `pair (${x},${y}) undetermined by text`).toBe(true)
            expect(xy && yx).toBe(false)
          }
        }

        const qType = item.meta.qType as string

        if (qType === 'superlative') {
          expect(item.correctIndex).toBeTypeOf('number')
          const answer = item.options[item.correctIndex!]
          const which = item.meta.superlativeWhich as 'most' | 'least'

          // The question text must use the matching superlative word.
          const expectedWord = which === 'most' ? rel.superlativeMost : rel.superlativeLeast
          expect(item.prompt).toContain(`Who is the ${expectedWord}?`)

          // (b) the answer provably follows from the TEXT-derived closure:
          //   'most'  => answer is more-extreme than every other actor.
          //   'least' => answer is less-extreme than every other actor.
          for (const other of actors) {
            if (other === answer) continue
            if (which === 'most') {
              expect(
                closure.get(answer)!.has(other),
                `text does not entail ${answer} > ${other}`,
              ).toBe(true)
            } else {
              expect(
                closure.get(other)!.has(answer),
                `text does not entail ${other} > ${answer}`,
              ).toBe(true)
            }
          }
          // answer appears exactly once among options
          expect(item.options.filter((o) => o === answer).length).toBe(1)
        } else if (qType === 'relational') {
          expect(item.options).toContain('Yes')
          expect(item.options).toContain('No')
          expect(item.options).not.toContain("Can't tell")

          // Parse the queried pair straight out of the question text:
          // "... Is A <comparative> than B?"
          const qRe = new RegExp(
            `Is (\\w+) ${escapeRe(rel.comparative)} than (\\w+)\\?\\s*$`,
          )
          const qM = qRe.exec(item.prompt)
          expect(qM, `unparseable question in: "${item.prompt}"`).not.toBeNull()
          const [, qa, qb] = qM!
          expect(actorSet.has(qa)).toBe(true)
          expect(actorSet.has(qb)).toBe(true)

          // (b) "Is A more-extreme than B?" is entailed by the text closure iff A
          // reaches B downward. The marked Yes/No must match that entailment.
          const textSaysYes = closure.get(qa)!.has(qb)
          const correctLabel = textSaysYes ? 'Yes' : 'No'
          expect(item.options[item.correctIndex!]).toBe(correctLabel)
        } else {
          throw new Error('unknown qType: ' + qType)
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
