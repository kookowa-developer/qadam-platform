'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { STORAGE_KEYS, readStorage, writeStorage } from '@/lib/data/storage'
import { en } from './en'
import { ru } from './ru'
import { uz, type Dictionary } from './uz'

export type Language = 'uz' | 'ru' | 'en'

export const LANGUAGES: readonly Language[] = ['uz', 'ru', 'en']

export const LANGUAGE_LABELS: Record<Language, string> = {
  uz: "O'zbekcha",
  ru: 'Русский',
  en: 'English',
}

export const LANGUAGE_SHORT: Record<Language, string> = {
  uz: 'UZ',
  ru: 'RU',
  en: 'EN',
}

export const SPEECH_LANGS: Record<Language, string> = {
  uz: 'uz-UZ',
  ru: 'ru-RU',
  en: 'en-US',
}

export const dictionaries: Record<Language, Dictionary> = { uz, ru, en }

export function isLanguage(value: unknown): value is Language {
  return value === 'uz' || value === 'ru' || value === 'en'
}

export function formatMessage(template: string, params: Record<string, string | number>): string {
  return Object.entries(params).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
    template,
  )
}

interface I18nContextValue {
  lang: Language
  t: Dictionary
  setLang: (lang: Language) => void
  format: (template: string, params: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>('uz')

  useEffect(() => {
    const stored = readStorage<unknown>(STORAGE_KEYS.lang, 'uz')
    if (isLanguage(stored) && stored !== 'uz') {
      setLangState(stored)
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Language) => {
    setLangState(next)
    writeStorage(STORAGE_KEYS.lang, next)
    document.documentElement.lang = next
  }, [])

  const value = useMemo<I18nContextValue>(
    () => ({ lang, t: dictionaries[lang], setLang, format: formatMessage }),
    [lang, setLang],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error('useI18n must be used inside I18nProvider')
  }
  return context
}
