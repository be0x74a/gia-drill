import type { SessionResult } from '../engine/session'
import { HISTORY_KEY } from '../constants'

function getStore(): Storage | null {
  try {
    if (typeof localStorage === 'undefined' || localStorage === null) return null
    // Some environments expose a `localStorage` global whose methods are
    // missing/non-functional. Feature-detect the methods we rely on.
    if (
      typeof localStorage.getItem !== 'function' ||
      typeof localStorage.setItem !== 'function' ||
      typeof localStorage.removeItem !== 'function'
    ) {
      return null
    }
    return localStorage
  } catch {
    return null
  }
}

/**
 * Validate that a parsed value looks like a SessionResult: an object with a
 * `runs` array, where each run is an object with an `answered` array and a
 * `subtest`. Guards History/Review against corrupt or old-schema data.
 */
function isValidSessionResult(value: unknown): value is SessionResult {
  if (typeof value !== 'object' || value === null) return false
  const obj = value as Record<string, unknown>
  if (!Array.isArray(obj.runs)) return false
  return obj.runs.every((run) => {
    if (typeof run !== 'object' || run === null) return false
    const r = run as Record<string, unknown>
    return Array.isArray(r.answered) && r.subtest !== undefined
  })
}

export function loadHistory(): SessionResult[] {
  const store = getStore()
  if (!store) return []
  try {
    const raw = store.getItem(HISTORY_KEY)
    if (raw === null) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    // Drop any entries that don't look like valid SessionResults (corrupt /
    // old-schema). Keep the valid ones; never throw.
    return parsed.filter(isValidSessionResult)
  } catch {
    return []
  }
}

export function saveSession(result: SessionResult): void {
  const store = getStore()
  if (!store) {
    console.warn('saveSession: localStorage unavailable; session not persisted')
    return
  }
  try {
    const history = loadHistory()
    history.push(result)
    store.setItem(HISTORY_KEY, JSON.stringify(history))
  } catch (err) {
    console.warn('saveSession: failed to persist session', err)
  }
}

export function clearHistory(): void {
  const store = getStore()
  if (!store) return
  try {
    store.removeItem(HISTORY_KEY)
  } catch (err) {
    console.warn('clearHistory: failed to clear history', err)
  }
}
