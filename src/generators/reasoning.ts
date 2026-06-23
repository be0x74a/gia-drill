import type { Difficulty, Item, RNG } from './types'

const NAMES = [
  'Alice',
  'Bob',
  'Carol',
  'David',
  'Emma',
  'Frank',
  'Grace',
  'Henry',
  'Iris',
  'Jack',
  'Kara',
  'Liam',
]

interface Relation {
  // adjective root used for explanation, e.g. "tall"
  comparative: string // e.g. "taller"
  superlativeMost: string // e.g. "tallest"
  superlativeLeast: string // e.g. "shortest"
  // opposite comparative for the "least" pole, used for negation phrasing
  oppComparative: string // e.g. "shorter"
}

const RELATIONS: Relation[] = [
  { comparative: 'taller', superlativeMost: 'tallest', superlativeLeast: 'shortest', oppComparative: 'shorter' },
  { comparative: 'faster', superlativeMost: 'fastest', superlativeLeast: 'slowest', oppComparative: 'slower' },
  { comparative: 'older', superlativeMost: 'oldest', superlativeLeast: 'youngest', oppComparative: 'younger' },
  { comparative: 'stronger', superlativeMost: 'strongest', superlativeLeast: 'weakest', oppComparative: 'weaker' },
  { comparative: 'richer', superlativeMost: 'richest', superlativeLeast: 'poorest', oppComparative: 'poorer' },
  { comparative: 'heavier', superlativeMost: 'heaviest', superlativeLeast: 'lightest', oppComparative: 'lighter' },
]

interface StmtMeta {
  a: string
  b: string
  aMoreExtreme: boolean // true means a is ranked above (more extreme than) b
}

function pickDistinct(rng: RNG, pool: string[], n: number): string[] {
  return rng.shuffle(pool).slice(0, n)
}

export function generate(difficulty: Difficulty, rng: RNG): Item {
  const numActors = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4
  const actors = pickDistinct(rng, NAMES, numActors)
  const rel = rng.pick(RELATIONS)

  // order[0] = most extreme (e.g. tallest); last = least extreme
  const order = rng.shuffle(actors)
  const rank = new Map<string, number>()
  order.forEach((a, i) => rank.set(a, i))

  // Build statements between adjacent pairs in the ordering so that the chain
  // fully determines every relationship via transitivity. This keeps every item
  // SOUND and DETERMINABLE (so "Can't tell" is never needed).
  const stmtMetas: StmtMeta[] = []
  const sentences: string[] = []
  const allowNegation = difficulty >= 2

  for (let i = 0; i < order.length - 1; i++) {
    const hi = order[i] // more extreme
    const lo = order[i + 1] // less extreme
    // Each adjacent statement: hi is more extreme than lo. We can phrase it in
    // multiple sound ways, but the semantic content is always hi > lo.
    const phrasing = allowNegation ? rng.int(0, 2) : rng.int(0, 1)
    let sentence: string
    if (phrasing === 0) {
      // direct comparative: "hi is taller than lo"
      sentence = `${hi} is ${rel.comparative} than ${lo}.`
    } else if (phrasing === 1) {
      // opposite comparative reversed: "lo is shorter than hi"
      sentence = `${lo} is ${rel.oppComparative} than ${hi}.`
    } else {
      // negation: "lo is not as tall as hi" meaning lo < hi
      // root adjective derived from oppComparative is awkward; use base form via comparative.
      sentence = `${lo} is not as ${baseAdj(rel)} as ${hi}.`
    }
    sentences.push(sentence)
    stmtMetas.push({ a: hi, b: lo, aMoreExtreme: true })
  }

  // At difficulty 3, optionally shuffle the order in which statements are
  // presented so the chain isn't trivially sequential (requires reading).
  const presented = difficulty === 3 ? rng.shuffle(sentences.slice()) : sentences

  // Decide question type.
  const askSuperlative = rng.bool()

  if (askSuperlative) {
    const which: 'most' | 'least' = rng.bool() ? 'most' : 'least'
    const targetActor = which === 'most' ? order[0] : order[order.length - 1]
    const superlativeWord = which === 'most' ? rel.superlativeMost : rel.superlativeLeast
    const options = rng.shuffle(actors)
    const correctIndex = options.indexOf(targetActor)
    const prompt = `${presented.join(' ')} Who is the ${superlativeWord}?`
    return {
      subtest: 'reasoning',
      prompt,
      options,
      correctIndex,
      explanation: explain(order, rel),
      meta: {
        order,
        qType: 'superlative',
        superlativeWhich: which,
        statements: stmtMetas,
        comparativeHigher: true,
        rel: {
          comparative: rel.comparative,
          oppComparative: rel.oppComparative,
          baseAdj: baseAdj(rel),
          superlativeMost: rel.superlativeMost,
          superlativeLeast: rel.superlativeLeast,
        },
      },
    }
  }

  // Relational yes/no. Pick two distinct actors (often non-adjacent at higher
  // difficulty to force transitivity). The relationship is always determinable
  // from the complete chain.
  let ai = rng.int(0, order.length - 1)
  let bi = rng.int(0, order.length - 1)
  while (bi === ai) bi = rng.int(0, order.length - 1)
  // Bias toward non-adjacent pairs at difficulty 3 when possible.
  if (difficulty === 3 && Math.abs(ai - bi) === 1 && order.length >= 3) {
    ai = 0
    bi = order.length - 1
    if (rng.bool()) {
      const t = ai
      ai = bi
      bi = t
    }
  }
  const subjectA = order[ai]
  const subjectB = order[bi]
  // Question asks: "Is A <comparative> than B?" (comparative => more extreme = true)
  const queriedTruth = rank.get(subjectA)! < rank.get(subjectB)!
  const options = ['Yes', 'No']
  const correctIndex = queriedTruth ? 0 : 1
  const prompt = `${presented.join(' ')} Is ${subjectA} ${rel.comparative} than ${subjectB}?`

  return {
    subtest: 'reasoning',
    prompt,
    options,
    correctIndex,
    explanation: explain(order, rel),
    meta: {
      order,
      qType: 'relational',
      relA: subjectA,
      relB: subjectB,
      queriedTruth,
      comparativeHigher: true,
      statements: stmtMetas,
      rel: {
        comparative: rel.comparative,
        oppComparative: rel.oppComparative,
        baseAdj: baseAdj(rel),
        superlativeMost: rel.superlativeMost,
        superlativeLeast: rel.superlativeLeast,
      },
    },
  }
}

function baseAdj(rel: Relation): string {
  // crude base adjective from the comparative for "not as ___ as" phrasing.
  const map: Record<string, string> = {
    taller: 'tall',
    faster: 'fast',
    older: 'old',
    stronger: 'strong',
    richer: 'rich',
    heavier: 'heavy',
  }
  return map[rel.comparative] ?? rel.comparative
}

function explain(order: string[], rel: Relation): string {
  return `Order (${rel.superlativeMost}→${rel.superlativeLeast}): ${order.join(' > ')}, so ${order[0]} is ${rel.superlativeMost}.`
}
