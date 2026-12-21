import type { Metadata } from 'next'
import { SettingsView } from '@/components/app/SettingsView'
import { uz } from '@/lib/i18n/uz'

export const metadata: Metadata = {
  title: uz.nav.settings,
  description: uz.settings.subtitle,
}

export default function SettingsPage() {
  return <SettingsView />
}
