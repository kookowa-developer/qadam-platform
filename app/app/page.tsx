import type { Metadata } from 'next'
import { DashboardView } from '@/components/app/DashboardView'
import { uz } from '@/lib/i18n/uz'

export const metadata: Metadata = {
  title: uz.nav.dashboard,
  description: uz.dashboard.subtitle,
}

export default function DashboardPage() {
  return <DashboardView />
}
