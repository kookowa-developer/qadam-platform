'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Info,
  Loader2,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { IncomingCallOverlay } from '@/components/app/IncomingCallOverlay'
import { LevelBadge } from '@/components/LevelBadge'
import { RiskGauge } from '@/components/RiskGauge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/lib/auth/AuthProvider'
import { checksRepo, numbersRepo, reportsRepo } from '@/lib/data'
import { useI18n } from '@/lib/i18n'
import {
  DEMO_FRAUD_NUMBER,
  evaluateNumber,
  type NumberCheckOutcome,
  type NumberReason,
} from '@/lib/numberCheck'
import { formatPhoneDisplay, formatPhoneInput, isValidUzPhone, normalizePhone } from '@/lib/phone'
import { LEVEL_SOLID, isRiskyLevel, type RiskLevel } from '@/lib/risk'
import { useSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

const RECOMMENDATION_TONE: Record<RiskLevel, string> = {
  safe: 'border-risk-safe/40 bg-risk-safe/10',
  caution: 'border-risk-caution/40 bg-risk-caution/10',
  high: 'border-risk-high/45 bg-risk-high/10',
  dangerous: 'border-risk-dangerous/70 bg-risk-dangerous/20',
}

export function CheckView() {
  const { t, format } = useI18n()
  const { user } = useAuth()
  const { notifications } = useSettings()
  const router = useRouter()
  const searchParams = useSearchParams()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const lastAutoRef = useRef<string | null>(null)

  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [outcome, setOutcome] = useState<NumberCheckOutcome | null>(null)
  const [isDemo, setIsDemo] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [reported, setReported] = useState(false)
  const [trusting, setTrusting] = useState(false)
  const [showOverlay, setShowOverlay] = useState(false)

  const runCheck = useCallback(
    async (raw: string, options?: { demo?: boolean }) => {
      const userId = user?.id
      if (!userId) return
      if (!isValidUzPhone(raw)) {
        setError(t.check.invalid)
        return
      }
      const phone = normalizePhone(raw)
      setError(null)
      setChecking(true)
      setOutcome(null)
      setReported(false)
      setIsDemo(Boolean(options?.demo))
      setShowOverlay(false)

      const startedAt = Date.now()
      try {
        const [record, pending] = await Promise.all([
          numbersRepo.findByPhone(phone),
          reportsRepo.countPending(phone),
        ])
        const result = evaluateNumber(phone, record, pending)
        const elapsed = Date.now() - startedAt
        if (elapsed < 450) await delay(450 - elapsed)

        await checksRepo.add({
          userId,
          phone,
          source: 'number',
          score: result.score,
          level: result.level,
        })

        setOutcome(result)
        setChecking(false)
        if (isRiskyLevel(result.level)) {
          setShowOverlay(true)
          if (notifications) {
            toast.warning(`${t.levels[result.level]} — ${t.check.scoreLabel}: ${result.score}/100`)
          }
        }
      } catch {
        setChecking(false)
        setError(t.check.toast.error)
      }
    },
    [notifications, t, user?.id],
  )

  useEffect(() => {
    const demo = searchParams.get('demo') === '1'
    const numberParam = searchParams.get('number')
    const target = demo ? DEMO_FRAUD_NUMBER : numberParam
    if (!target || !isValidUzPhone(target)) return
    const normalized = normalizePhone(target)
    const key = demo ? `demo:${normalized}` : normalized
    if (lastAutoRef.current === key) return
    lastAutoRef.current = key
    setValue(formatPhoneInput(normalized))
    void runCheck(normalized, { demo: demo && normalized === DEMO_FRAUD_NUMBER })
  }, [runCheck, searchParams])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    lastAutoRef.current = null
    void runCheck(value)
  }

  const handleReport = async () => {
    if (!outcome || !user || reported || reporting) return
    setReporting(true)
    try {
      await reportsRepo.create({
        phone: outcome.phone,
        note: '',
        userId: user.id,
        reporterName: user.fullName,
      })
      await numbersRepo.incrementReport(outcome.phone)
      setReported(true)
      toast.success(t.check.toast.reported)
    } catch {
      toast.error(t.check.toast.error)
    } finally {
      setReporting(false)
    }
  }

  const handleTrust = async () => {
    if (!outcome || trusting) return
    setTrusting(true)
    try {
      await numbersRepo.markTrusted(outcome.phone, { sourceKey: 'userTrusted' })
      const [record, pending] = await Promise.all([
        numbersRepo.findByPhone(outcome.phone),
        reportsRepo.countPending(outcome.phone),
      ])
      setOutcome(evaluateNumber(outcome.phone, record, pending))
      setShowOverlay(false)
      toast.success(t.check.toast.trusted)
    } catch {
      toast.error(t.check.toast.error)
    } finally {
      setTrusting(false)
    }
  }

  const handleReset = () => {
    setValue('')
    setOutcome(null)
    setError(null)
    setReported(false)
    setShowOverlay(false)
    setIsDemo(false)
    lastAutoRef.current = null
    router.replace('/app/check')
  }

  const reasonLabel = (reason: NumberReason): string => {
    if (reason.code === 'reportedByUsers') {
      return format(t.check.reasons.reportedByUsers, { count: reason.count ?? 0 })
    }
    return t.check.reasons[reason.code]
  }

  const alreadyFraud = outcome?.recommendation === 'fraud'
  const alreadyTrusted = outcome?.recommendation === 'trusted'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t.check.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{t.check.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="glass-card gradient-border rounded-3xl p-4 sm:p-6">
        <Label htmlFor={`check-phone-${uid}`} className="text-sm font-medium">
          {t.check.label}
        </Label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <div className="relative">
              <ScanSearch
                className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-primary"
                aria-hidden
              />
              <Input
                id={`check-phone-${uid}`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder={t.check.placeholder}
                value={value}
                onChange={(event) => {
                  setValue(formatPhoneInput(event.target.value))
                  if (error) setError(null)
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `check-error-${uid}` : undefined}
                className="h-12 bg-input/30 pl-11 font-mono text-base sm:text-lg"
              />
            </div>
            {error && (
              <p id={`check-error-${uid}`} className="mt-1.5 text-xs text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>
          <Button
            type="submit"
            disabled={checking}
            className="h-12 shrink-0 gap-2 px-6 text-sm font-semibold"
          >
            {checking ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ScanSearch className="size-4" aria-hidden />}
            {checking ? t.check.checking : t.check.button}
          </Button>
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
          {t.check.estimateNote}
        </p>
      </form>

      {checking && (
        <div className="glass-card rounded-3xl p-5 sm:p-7" role="status" aria-live="polite">
          <p className="flex items-center gap-2 text-sm text-cyan">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {t.check.checking}
          </p>
          <div className="mt-5 grid items-center gap-6 md:grid-cols-[auto_1fr]">
            <Skeleton className="mx-auto size-52 rounded-full" />
            <div className="space-y-3">
              <Skeleton className="h-7 w-44" />
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      )}

      {!checking && outcome && (
        <section
          aria-label={t.check.resultTitle}
          className="glass-card gradient-border rounded-3xl p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-foreground">{t.check.resultTitle}</h2>
              {isDemo && (
                <span className="rounded-full border border-cyan/35 bg-cyan/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan">
                  {t.check.demoBadge}
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {t.check.newCheck}
            </Button>
          </div>

          <div className="mt-4 grid items-center gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:gap-8">
            <div className="mx-auto flex flex-col items-center">
              <RiskGauge value={outcome.score} level={outcome.level} size={220} label={t.check.scoreLabel} animated />
              <LevelBadge level={outcome.level} className="mt-2" />
            </div>

            <div className="min-w-0 space-y-4">
              <div>
                <p className="font-mono text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {formatPhoneDisplay(outcome.phone)}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Info className="size-3.5 shrink-0 text-primary" aria-hidden />
                  {t.risk.estimateNote}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {t.check.reasonsTitle}
                </p>
                <ul className="mt-2 space-y-2">
                  {outcome.reasons.map((reason) => (
                    <li
                      key={reason.code}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5"
                    >
                      <span className="flex items-start gap-2.5 text-sm text-foreground">
                        <span
                          className="mt-1.5 size-1.5 shrink-0 rounded-full"
                          style={{ background: LEVEL_SOLID[outcome.level] }}
                          aria-hidden
                        />
                        {reasonLabel(reason)}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">+{reason.weight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={cn('rounded-2xl border p-4', RECOMMENDATION_TONE[outcome.level])}>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {t.check.recommendationTitle}
                </p>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-foreground">
                  {t.check.recommendations[outcome.recommendation]}
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  disabled={alreadyFraud || reported || reporting}
                  onClick={handleReport}
                  className="h-10 gap-2 border-risk-high/40 bg-risk-high/10 text-sm font-medium text-foreground hover:bg-risk-high/20"
                >
                  {reporting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ShieldAlert className="size-4 text-risk-high" aria-hidden />}
                  {alreadyFraud || reported ? t.check.reportedButton : t.check.reportButton}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={alreadyTrusted || trusting}
                  onClick={handleTrust}
                  className="h-10 gap-2 border-risk-safe/40 bg-risk-safe/10 text-sm font-medium text-foreground hover:bg-risk-safe/20"
                >
                  {trusting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ShieldCheck className="size-4 text-risk-safe" aria-hidden />}
                  {alreadyTrusted ? t.check.trustedButton : t.check.trustButton}
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {!checking && !outcome && (
        <div className="glass-soft flex flex-col items-center gap-3 rounded-3xl border-dashed px-6 py-12 text-center">
          <span className="grid size-14 place-items-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
            <ScanSearch className="size-6" aria-hidden />
          </span>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{t.check.subtitle}</p>
        </div>
      )}

      {outcome && (
        <IncomingCallOverlay
          open={showOverlay}
          phone={outcome.phone}
          score={outcome.score}
          level={outcome.level}
          onClose={() => setShowOverlay(false)}
          onReport={alreadyFraud ? undefined : handleReport}
          reported={reported}
        />
      )}
    </div>
  )
}
