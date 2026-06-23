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

export function loadHistory(): SessionResult[] {
  const store = getStore()
  if (!store) return []
  try {
    const raw = store.getItem(HISTORY_KEY)
    if (raw === null) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as SessionResult[]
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
