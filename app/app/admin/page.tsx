import type { Metadata } from 'next'
import { AdminView } from '@/components/app/AdminView'
import { uz } from '@/lib/i18n/uz'

export const metadata: Metadata = {
  title: uz.nav.admin,
  description: uz.admin.subtitle,
}

export default function AdminPage() {
  return <AdminView />
}
