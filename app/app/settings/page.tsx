import type { Metadata } from 'next'
import { SettingsView } from '@/components/app/SettingsView'
import { getServerDictionary } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary()
  return {
    title: dict.nav.settings,
    description: dict.settings.subtitle,
  }
}

export default function SettingsPage() {
  return <SettingsView />
}
