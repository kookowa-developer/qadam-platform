import type { Metadata } from 'next'
import { DatabaseView } from '@/components/app/DatabaseView'
import { getServerDictionary } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary()
  return {
    title: dict.nav.database,
    description: dict.database.subtitle,
  }
}

export default function DatabasePage() {
  return <DatabaseView />
}
