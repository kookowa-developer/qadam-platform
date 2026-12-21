import type { Metadata } from 'next'
import { DatabaseView } from '@/components/app/DatabaseView'
import { uz } from '@/lib/i18n/uz'

export const metadata: Metadata = {
  title: uz.nav.database,
  description: uz.database.subtitle,
}

export default function DatabasePage() {
  return <DatabaseView />
}
