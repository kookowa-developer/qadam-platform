import { NextResponse } from 'next/server'
import { z } from 'zod'
import { buildDetailedReport } from '@/lib/serverAnalysis'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const requestSchema = z.object({
  transcript: z.string().trim().min(1).max(5000),
  lang: z.enum(['uz', 'ru', 'en']).optional(),
})

const WINDOW_MS = 60_000
const MAX_REQUESTS = 8
const buckets = new Map<string, number[]>()

function checkRateLimit(key: string): boolean {
  const now = Date.now()
  if (buckets.size > 500) {
    for (const [bucketKey, timestamps] of buckets) {
      if (timestamps.every((time) => now - time >= WINDOW_MS)) buckets.delete(bucketKey)
    }
  }
  const recent = (buckets.get(key) ?? []).filter((time) => now - time < WINDOW_MS)
  if (recent.length >= MAX_REQUESTS) {
    buckets.set(key, recent)
    return false
  }
  recent.push(now)
  buckets.set(key, recent)
  return true
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown'
  return request.headers.get('x-real-ip') ?? 'local'
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
}

/**
 * Optional server analysis. Accepts ONLY transcript text, validates it,
 * analyzes it in memory and returns a report. Nothing is logged or stored.
 */
export async function POST(request: Request) {
  if (!checkRateLimit(clientKey(request))) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429, headers: NO_STORE_HEADERS })
  }

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  const parsed = requestSchema.safeParse(payload)
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  const report = buildDetailedReport(parsed.data.transcript)
  return NextResponse.json(report, { status: 200, headers: NO_STORE_HEADERS })
}

export function GET() {
  return NextResponse.json({ error: 'method_not_allowed' }, { status: 405, headers: NO_STORE_HEADERS })
}
