import type { Metadata } from 'next'
import { DashboardView } from '@/components/app/DashboardView'
import { getServerDictionary } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary()
  return {
    title: dict.nav.dashboard,
    description: dict.dashboard.subtitle,
  }
}

export default function DashboardPage() {
  return <DashboardView />
}
