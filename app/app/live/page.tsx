import { Suspense } from 'react'
import type { Metadata } from 'next'
import { LiveAnalysisView } from '@/components/app/LiveAnalysisView'
import { Skeleton } from '@/components/ui/skeleton'
import { getServerDictionary } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary()
  return {
    title: dict.nav.live,
    description: dict.live.subtitle,
  }
}

export default function LivePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-9 w-56" />
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-96 w-full rounded-3xl" />
            <Skeleton className="h-96 w-full rounded-3xl" />
          </div>
        </div>
      }
    >
      <LiveAnalysisView />
    </Suspense>
  )
}
