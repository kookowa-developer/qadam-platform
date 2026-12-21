import type { Metadata } from 'next'
import { HistoryView } from '@/components/app/HistoryView'
import { uz } from '@/lib/i18n/uz'

export const metadata: Metadata = {
  title: uz.nav.history,
  description: uz.history.subtitle,
}

export default function HistoryPage() {
  return <HistoryView />
}
