import { cookies } from 'next/headers'
import type { Dictionary } from './uz'
import { en } from './en'
import { ru } from './ru'
import { uz } from './uz'

export const LANG_COOKIE = 'qadam_lang'

export type ServerLanguage = 'uz' | 'ru' | 'en'

export async function getServerLanguage(): Promise<ServerLanguage> {
  const store = await cookies()
  const value = store.get(LANG_COOKIE)?.value
  return value === 'ru' || value === 'en' ? value : 'uz'
}

export async function getServerDictionary(): Promise<{ lang: ServerLanguage; dict: Dictionary }> {
  const lang = await getServerLanguage()
  const dict = lang === 'ru' ? ru : lang === 'en' ? en : uz
  return { lang, dict }
}
