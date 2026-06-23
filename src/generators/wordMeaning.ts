import type { Difficulty, Item, RNG } from './types'
import lexicon from './lexicon.json'

interface Cluster {
  meaning: string
  words: string[]
}

const CLUSTERS: Cluster[] = lexicon.clusters
const ANTONYM_PAIRS: [string, string][] = lexicon.antonyms as [string, string][]

// word -> cluster meaning
const CLUSTER_OF = new Map<string, string>()
for (const c of CLUSTERS) for (const w of c.words) CLUSTER_OF.set(w, c.meaning)

// word -> set of antonyms
const ANTONYMS_OF = new Map<string, Set<string>>()
for (const [a, b] of ANTONYM_PAIRS) {
  if (!ANTONYMS_OF.has(a)) ANTONYMS_OF.set(a, new Set())
  if (!ANTONYMS_OF.has(b)) ANTONYMS_OF.set(b, new Set())
  ANTONYMS_OF.get(a)!.add(b)
  ANTONYMS_OF.get(b)!.add(a)
}

export function generate(difficulty: Difficulty, rng: RNG): Item {
  const roll = rng.int(0, 2)
  if (roll === 0) return synonyms(difficulty, rng)
  if (roll === 1) return oddOneOut(difficulty, rng)
  return opposite(difficulty, rng)
}

function numShown(difficulty: Difficulty, rng: RNG): number {
  // 3 or 4 words shown.
  if (difficulty === 1) return 3
  if (difficulty === 2) return rng.bool() ? 3 : 4
  return 4
}

// ---- Mode A: synonyms (pick the two closest in meaning) ----
function synonyms(difficulty: Difficulty, rng: RNG): Item {
  const shown = Math.max(3, numShown(difficulty, rng))
  // pick a cluster with >=2 words for the synonym pair
  const cluster = rng.pick(CLUSTERS.filter((c) => c.words.length >= 2))
  const pair = rng.shuffle(cluster.words).slice(0, 2)

  // distractors from OTHER clusters; each from a distinct cluster to avoid
  // accidentally forming a second synonym pair among options.
  const numDistractors = shown - 2
  const distractors = pickDistractorsDistinctClusters(rng, numDistractors, [cluster.meaning])

  const optionWords = rng.shuffle([...pair, ...distractors])
  const correctSet = [optionWords.indexOf(pair[0]), optionWords.indexOf(pair[1])].sort(
    (a, b) => a - b,
  )

  return {
    subtest: 'wordMeaning',
    prompt: `Which two words are closest in meaning?\n${optionWords.join(', ')}`,
    options: optionWords,
    correctSet,
    explanation: `"${pair[0]}" and "${pair[1]}" both mean "${cluster.meaning}".`,
    meta: { mode: 'synonyms', cluster: cluster.meaning },
  }
}

// ---- Mode B: odd one out ----
function oddOneOut(difficulty: Difficulty, rng: RNG): Item {
  const shown = Math.max(3, numShown(difficulty, rng))
  const numShared = shown - 1
  const cluster = rng.pick(CLUSTERS.filter((c) => c.words.length >= numShared))
  const shared = rng.shuffle(cluster.words).slice(0, numShared)

  // outsider from another cluster. At higher difficulty draw from a related
  // cluster (different meaning) but it must NOT belong to the shared cluster.
  const outsider = pickDistractorsDistinctClusters(rng, 1, [cluster.meaning])[0]

  const optionWords = rng.shuffle([...shared, outsider])
  const correctIndex = optionWords.indexOf(outsider)

  return {
    subtest: 'wordMeaning',
    prompt: `Which word does NOT belong?\n${optionWords.join(', ')}`,
    options: optionWords,
    correctIndex,
    explanation: `"${shared[0]}", and the others mean "${cluster.meaning}"; "${outsider}" does not.`,
    meta: { mode: 'odd', cluster: cluster.meaning },
  }
}

// ---- Mode C: opposite ----
function opposite(difficulty: Difficulty, rng: RNG): Item {
  const shown = Math.max(3, numShown(difficulty, rng))
  // pick an antonym pair; target is one side, answer is the other.
  const pair = rng.pick(ANTONYM_PAIRS)
  const flip = rng.bool()
  const target = flip ? pair[1] : pair[0]
  const answer = flip ? pair[0] : pair[1]

  const targetCluster = CLUSTER_OF.get(target)
  const answerCluster = CLUSTER_OF.get(answer)
  const targetAntonyms = ANTONYMS_OF.get(target) ?? new Set<string>()

  // distractors: words that are NOT antonyms of target, NOT synonyms of target
  // (not in target's cluster), NOT equal to target/answer. From distinct
  // clusters to keep them unrelated. Avoid the answer's own cluster too so a
  // distractor isn't a synonym of the answer (keeps it clean, not required).
  const forbiddenClusters = new Set<string>()
  if (targetCluster) forbiddenClusters.add(targetCluster)
  if (answerCluster) forbiddenClusters.add(answerCluster)

  const numDistractors = shown - 1
  const distractors: string[] = []
  const usedClusters = new Set<string>(forbiddenClusters)
  const usedWords = new Set<string>([target, answer])

  let guard = 0
  while (distractors.length < numDistractors && guard < 5000) {
    guard++
    const c = rng.pick(CLUSTERS)
    if (usedClusters.has(c.meaning)) continue
    const w = rng.pick(c.words)
    if (usedWords.has(w)) continue
    // must not be an antonym of target
    if (targetAntonyms.has(w)) continue
    // must not be a synonym of target (same cluster) — guaranteed by cluster check
    distractors.push(w)
    usedClusters.add(c.meaning)
    usedWords.add(w)
  }

  const optionWords = rng.shuffle([answer, ...distractors])
  const correctIndex = optionWords.indexOf(answer)

  return {
    subtest: 'wordMeaning',
    prompt: `Which word means the OPPOSITE of "${target}"?\n${optionWords.join(', ')}`,
    options: optionWords,
    correctIndex,
    explanation: `The opposite of "${target}" is "${answer}".`,
    meta: { mode: 'opposite', target, answer },
  }
}

// pick `n` words, each from a distinct cluster not in `excludeClusters`.
function pickDistractorsDistinctClusters(
  rng: RNG,
  n: number,
  excludeClusters: string[],
): string[] {
  const used = new Set<string>(excludeClusters)
  const words: string[] = []
  let guard = 0
  while (words.length < n && guard < 5000) {
    guard++
    const c = rng.pick(CLUSTERS)
    if (used.has(c.meaning)) continue
    const w = rng.pick(c.words)
    words.push(w)
    used.add(c.meaning)
  }
  return words
}
