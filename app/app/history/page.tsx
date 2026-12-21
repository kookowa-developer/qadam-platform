import type { Metadata } from 'next'
import { HistoryView } from '@/components/app/HistoryView'
import { getServerDictionary } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary()
  return {
    title: dict.nav.history,
    description: dict.history.subtitle,
  }
}

export default function HistoryPage() {
  return <HistoryView />
}
