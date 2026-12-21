import { Suspense } from 'react'
import type { Metadata } from 'next'
import { CheckView } from '@/components/app/CheckView'
import { Skeleton } from '@/components/ui/skeleton'
import { getServerDictionary } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary()
  return {
    title: dict.nav.check,
    description: dict.check.subtitle,
  }
}

export default function CheckPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-40 w-full rounded-3xl" />
        </div>
      }
    >
      <CheckView />
    </Suspense>
  )
}
