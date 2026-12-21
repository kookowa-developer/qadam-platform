export const STORAGE_PREFIX = 'qadam.'

export const STORAGE_KEYS = {
  numbers: 'numbers',
  reports: 'reports',
  checks: 'checks',
  users: 'users',
  session: 'session',
  lang: 'lang',
  settings: 'settings',
} as const

export const DATA_CHANGE_EVENT = 'qadam:datachange'

function isBrowser(): boolean {
  return typeof window !== 'undefined'
}

export function hasStorageKey(key: string): boolean {
  if (!isBrowser()) return false
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + key) !== null
  } catch {
    return false
  }
}

export function readStorage<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeStorage<T>(key: string, value: T): void {
  if (!isBrowser()) return
  try {
    window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage can be full or blocked (private mode). The app keeps working in memory for this session.
  }
}

export function removeStorage(key: string): void {
  if (!isBrowser()) return
  try {
    window.localStorage.removeItem(STORAGE_PREFIX + key)
  } catch {
    // Ignore unavailable storage.
  }
}

export function readSessionStorage<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback
  try {
    const raw = window.sessionStorage.getItem(STORAGE_PREFIX + key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeSessionStorage<T>(key: string, value: T): void {
  if (!isBrowser()) return
  try {
    window.sessionStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value))
  } catch {
    // Ignore unavailable storage.
  }
}

export function removeSessionStorage(key: string): void {
  if (!isBrowser()) return
  try {
    window.sessionStorage.removeItem(STORAGE_PREFIX + key)
  } catch {
    // Ignore unavailable storage.
  }
}

/** Removes every QADAM key. Used by "delete all local data" in settings. */
export function clearAppStorage(): void {
  if (!isBrowser()) return
  try {
    const keys: string[] = []
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (key && key.startsWith(STORAGE_PREFIX)) keys.push(key)
    }
    keys.forEach((key) => window.localStorage.removeItem(key))

    const sessionKeys: string[] = []
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index)
      if (key && key.startsWith(STORAGE_PREFIX)) sessionKeys.push(key)
    }
    sessionKeys.forEach((key) => window.sessionStorage.removeItem(key))
  } catch {
    // Ignore unavailable storage.
  }
}

export function notifyDataChange(): void {
  if (!isBrowser()) return
  window.dispatchEvent(new Event(DATA_CHANGE_EVENT))
}

export function createId(prefix: string): string {
  if (isBrowser() && typeof window.crypto?.randomUUID === 'function') {
    return `${prefix}_${window.crypto.randomUUID()}`
  }
  const random = Math.random().toString(36).slice(2, 10)
  return `${prefix}_${Date.now().toString(36)}${random}`
}
