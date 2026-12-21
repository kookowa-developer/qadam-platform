import type { Metadata } from 'next'
import { AdminView } from '@/components/app/AdminView'
import { getServerDictionary } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary()
  return {
    title: dict.nav.admin,
    description: dict.admin.subtitle,
  }
}

export default function AdminPage() {
  return <AdminView />
}
