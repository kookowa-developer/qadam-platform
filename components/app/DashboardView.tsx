'use client'

import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  CalendarCheck2,
  Gauge,
  Loader2,
  ScanSearch,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { LevelBadge, LevelDot } from '@/components/LevelBadge'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useDataVersion } from '@/hooks/useDataVersion'
import { useAuth } from '@/lib/auth/AuthProvider'
import { checksRepo, type CheckRecord } from '@/lib/data'
import { formatDateTime, formatWeekday, startOfDay } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { formatPhoneDisplay, formatPhoneInput, isValidUzPhone, normalizePhone } from '@/lib/phone'
import { LEVEL_SOLID, RISK_LEVELS, type RiskLevel } from '@/lib/risk'
import { cn } from '@/lib/utils'

const CHART_TOOLTIP_STYLE = {
  background: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  color: 'var(--foreground)',
  fontSize: 12,
  boxShadow: '0 18px 40px -18px rgba(0,0,0,0.8)',
}

interface TrendPoint {
  label: string
  value: number | null
}

export function DashboardView() {
  const { t, format } = useI18n()
  const { user } = useAuth()
  const router = useRouter()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const version = useDataVersion()

  const [checks, setChecks] = useState<CheckRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)
  const [quickValue, setQuickValue] = useState('')
  const [quickError, setQuickError] = useState<string | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const userId = user?.id
    if (!userId) return
    let active = true
    setLoading(true)
    checksRepo
      .list(userId)
      .then((list) => {
        if (active) {
          setChecks(list)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user?.id, version])

  const stats = useMemo(() => {
    const todayStart = startOfDay(new Date()).getTime()
    const todayCount = checks.filter((item) => new Date(item.createdAt).getTime() >= todayStart).length
    const flagged = checks.filter((item) => item.level === 'high' || item.level === 'dangerous').length
    const avg = checks.length > 0 ? Math.round(checks.reduce((sum, item) => sum + item.score, 0) / checks.length) : 0
    return { todayCount, flagged, avg }
  }, [checks])

  const trend = useMemo<TrendPoint[]>(() => {
    const points: TrendPoint[] = []
    const today = startOfDay(new Date())
    for (let offset = 6; offset >= 0; offset -= 1) {
      const start = new Date(today)
      start.setDate(start.getDate() - offset)
      const end = new Date(start)
      end.setDate(end.getDate() + 1)
      const dayChecks = checks.filter((item) => {
        const time = new Date(item.createdAt).getTime()
        return time >= start.getTime() && time < end.getTime()
      })
      const value =
        dayChecks.length > 0
          ? Math.round(dayChecks.reduce((sum, item) => sum + item.score, 0) / dayChecks.length)
          : null
      points.push({ label: formatWeekday(start, t.date), value })
    }
    return points
  }, [checks, t])

  const donutData = useMemo(
    () =>
      RISK_LEVELS.map((level) => ({
        level: level as RiskLevel,
        name: t.levels[level],
        value: checks.filter((item) => item.level === level).length,
        color: LEVEL_SOLID[level],
      })),
    [checks, t],
  )

  const isEmpty = !loading && checks.length === 0

  const handleQuickCheck = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (!isValidUzPhone(quickValue)) {
        setQuickError(t.dashboard.quick.invalid)
        return
      }
      setQuickError(null)
      router.push(`/app/check?number=${encodeURIComponent(normalizePhone(quickValue))}`)
    },
    [quickValue, router, t],
  )

  const firstName = user?.fullName.split(/\s+/)[0] ?? ''

  const statCards = [
    {
      label: t.dashboard.stats.checksToday,
      hint: t.dashboard.stats.checksTodayHint,
      value: String(stats.todayCount),
      icon: CalendarCheck2,
      tone: 'text-primary',
      bg: 'border-primary/30 bg-primary/10',
    },
    {
      label: t.dashboard.stats.flagged,
      hint: t.dashboard.stats.flaggedHint,
      value: String(stats.flagged),
      icon: ShieldAlert,
      tone: 'text-risk-high',
      bg: 'border-risk-high/30 bg-risk-high/10',
    },
    {
      label: t.dashboard.stats.avgRisk,
      hint: t.dashboard.stats.avgRiskHint,
      value: String(stats.avg),
      suffix: '/ 100',
      icon: Gauge,
      tone: 'text-cyan',
      bg: 'border-cyan/30 bg-cyan/10',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {format(t.dashboard.greeting, { name: firstName })}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.dashboard.subtitle}</p>
        </div>
        <Link
          href="/app/check"
          className={cn(buttonVariants(), 'h-10 shrink-0 gap-2 px-4 text-sm font-semibold')}
        >
          <ScanSearch className="size-4" aria-hidden />
          {t.check.title}
        </Link>
      </div>

      <section aria-label={t.dashboard.quick.title} className="glass-card gradient-border rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <p className="font-display text-sm font-semibold text-foreground">{t.dashboard.quick.title}</p>
          </div>
          <form onSubmit={handleQuickCheck} noValidate className="flex flex-1 flex-col gap-2 sm:flex-row lg:max-w-xl">
            <div className="flex-1">
              <label htmlFor={`quick-${uid}`} className="sr-only">
                {t.dashboard.quick.title}
              </label>
              <Input
                id={`quick-${uid}`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder={t.dashboard.quick.placeholder}
                value={quickValue}
                onChange={(event) => {
                  setQuickValue(formatPhoneInput(event.target.value))
                  if (quickError) setQuickError(null)
                }}
                aria-invalid={Boolean(quickError)}
                aria-describedby={quickError ? `quick-error-${uid}` : undefined}
                className="h-11 bg-input/30 font-mono text-base"
              />
              {quickError && (
                <p id={`quick-error-${uid}`} className="mt-1.5 text-xs text-destructive">
                  {quickError}
                </p>
              )}
            </div>
            <button
              type="submit"
              className={cn(buttonVariants(), 'h-11 shrink-0 gap-2 px-5 text-sm font-semibold')}
            >
              {t.dashboard.quick.button}
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </form>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3" aria-label={t.nav.dashboard}>
        {statCards.map((card) => (
          <div key={card.label} className="glass-card rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">{card.label}</p>
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl border', card.bg, card.tone)}>
                <card.icon className="size-4" aria-hidden />
              </span>
            </div>
            {loading ? (
              <Skeleton className="mt-3 h-9 w-24" />
            ) : (
              <p className="mt-2 font-mono text-4xl font-bold leading-none text-foreground">
                {card.value}
                {card.suffix && (
                  <span className="ml-1.5 font-mono text-sm font-normal text-muted-foreground">{card.suffix}</span>
                )}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">{card.hint}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">{t.dashboard.trend.title}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{t.dashboard.trend.subtitle}</p>
            </div>
            <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
              7d
            </span>
          </div>

          <div className="mt-4">
            {loading ? (
              <Skeleton className="h-[260px] w-full rounded-2xl" />
            ) : isEmpty ? (
              <p className="grid h-[260px] place-items-center rounded-2xl border border-dashed border-border px-6 text-center text-sm text-muted-foreground">
                {t.dashboard.trend.empty}
              </p>
            ) : mounted ? (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="qadamRiskFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.48} />
                        <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      tickLine={false}
                      axisLine={false}
                      width={40}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      labelStyle={{ color: 'var(--muted-foreground)' }}
                      cursor={{ stroke: 'var(--border)' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      name={t.dashboard.trend.tooltip}
                      stroke="var(--primary)"
                      strokeWidth={2.2}
                      fill="url(#qadamRiskFill)"
                      connectNulls={false}
                      dot={{ r: 2.6, fill: 'var(--primary)', strokeWidth: 0 }}
                      activeDot={{ r: 4.5, fill: 'var(--primary)', stroke: 'var(--background)', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Skeleton className="h-[260px] w-full rounded-2xl" />
            )}
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-foreground">{t.dashboard.donut.title}</h2>

          {loading ? (
            <Skeleton className="mx-auto mt-6 size-44 rounded-full" />
          ) : isEmpty ? (
            <p className="grid h-[220px] place-items-center rounded-2xl border border-dashed border-border px-6 text-center text-sm text-muted-foreground">
              {t.dashboard.donut.empty}
            </p>
          ) : mounted ? (
            <div className="relative mt-2">
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={80}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.level} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-1">
                <span className="font-mono text-2xl font-bold text-foreground">{checks.length}</span>
                <span className="text-[11px] text-muted-foreground">{t.dashboard.donut.total}</span>
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                {donutData.map((entry) => (
                  <li key={entry.level} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className="size-2 rounded-full" style={{ background: entry.color }} aria-hidden />
                      {entry.name}
                    </span>
                    <span className="font-mono text-foreground">{entry.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Skeleton className="mx-auto mt-6 size-44 rounded-full" />
          )}
        </div>
      </section>

      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-foreground">{t.dashboard.recent.title}</h2>
          <Link
            href="/app/history"
            className="inline-flex items-center gap-1 rounded text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t.dashboard.recent.all}
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        {loading ? (
          <div className="mt-4 space-y-2.5">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-14 w-full rounded-2xl" />
            ))}
          </div>
        ) : checks.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
            {t.dashboard.recent.empty}
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border/70">
            {checks.slice(0, 6).map((check) => (
              <li key={check.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3">
                <LevelDot level={check.level} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-sm text-foreground">
                    {check.phone
                      ? formatPhoneDisplay(check.phone)
                      : check.scenarioKey
                        ? t.scenarios.samples[check.scenarioKey].name
                        : t.history.table.liveTarget}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {t.sources[check.source]} · {formatDateTime(check.createdAt, t.date)}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-semibold text-foreground">{check.score}</span>
                  <LevelBadge level={check.level} size="sm" withDot={false} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {loading && (
        <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground" role="status">
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          {t.common.loading}
        </p>
      )}
    </div>
  )
}
