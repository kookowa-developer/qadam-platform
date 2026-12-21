'use client'

import { useSyncExternalStore } from 'react'
import { STORAGE_KEYS, STORAGE_PREFIX, readStorage, removeStorage, writeStorage } from '@/lib/data/storage'

export interface AppSettings {
  voiceEnabled: boolean
  serverAnalysis: boolean
  notifications: boolean
}

export const DEFAULT_SETTINGS: AppSettings = {
  voiceEnabled: true,
  serverAnalysis: false,
  notifications: true,
}

const listeners = new Set<() => void>()
let cachedRaw: string | null = null
let cachedSettings: AppSettings = DEFAULT_SETTINGS

function sanitize(value: unknown): AppSettings {
  if (typeof value !== 'object' || value === null) return DEFAULT_SETTINGS
  const candidate = value as Partial<AppSettings>
  return {
    voiceEnabled: typeof candidate.voiceEnabled === 'boolean' ? candidate.voiceEnabled : DEFAULT_SETTINGS.voiceEnabled,
    serverAnalysis:
      typeof candidate.serverAnalysis === 'boolean' ? candidate.serverAnalysis : DEFAULT_SETTINGS.serverAnalysis,
    notifications:
      typeof candidate.notifications === 'boolean' ? candidate.notifications : DEFAULT_SETTINGS.notifications,
  }
}

/** Stable snapshot for useSyncExternalStore: the reference only changes when stored JSON changes. */
export function getSettingsSnapshot(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_PREFIX + STORAGE_KEYS.settings)
  } catch {
    return DEFAULT_SETTINGS
  }
  if (raw === cachedRaw) return cachedSettings
  cachedRaw = raw
  cachedSettings = raw === null ? DEFAULT_SETTINGS : sanitize(readStorage<unknown>(STORAGE_KEYS.settings, DEFAULT_SETTINGS))
  return cachedSettings
}

export function subscribeSettings(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function emit(): void {
  cachedRaw = null
  listeners.forEach((listener) => listener())
}

export function updateSettings(patch: Partial<AppSettings>): void {
  const next = { ...getSettingsSnapshot(), ...patch }
  writeStorage(STORAGE_KEYS.settings, next)
  emit()
}

export function resetSettings(): void {
  removeStorage(STORAGE_KEYS.settings)
  emit()
}

export function useSettings(): AppSettings {
  return useSyncExternalStore(subscribeSettings, getSettingsSnapshot, () => DEFAULT_SETTINGS)
}
