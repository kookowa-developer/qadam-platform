'use client'

import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { Flag, Info, Loader2, Search, Send, ShieldAlert, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useDataVersion } from '@/hooks/useDataVersion'
import { useAuth } from '@/lib/auth/AuthProvider'
import { numbersRepo, reportsRepo, type PhoneRecord } from '@/lib/data'
import { formatDateShort } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { digitsOnly, formatPhoneDisplay, formatPhoneInput, isValidUzPhone, normalizePhone } from '@/lib/phone'
import { cn } from '@/lib/utils'

type DatabaseTab = 'all' | 'fraud' | 'trusted'

export function DatabaseView() {
  const { t } = useI18n()
  const { user } = useAuth()
  const version = useDataVersion()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')

  const [records, setRecords] = useState<PhoneRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<DatabaseTab>('all')
  const [query, setQuery] = useState('')
  const [phone, setPhone] = useState('')
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    numbersRepo
      .list()
      .then((list) => {
        if (active) {
          setRecords(list)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [version])

  const labelOf = useCallback(
    (record: PhoneRecord): string => {
      if (record.labelKey) return t.database.labels[record.labelKey]
      if (record.label) return record.label
      return t.database.status[record.status]
    },
    [t],
  )

  const descriptionOf = useCallback(
    (record: PhoneRecord): string => {
      if (record.labelKey) return t.database.descriptions[record.labelKey]
      return record.description
    },
    [t],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const needleDigits = digitsOnly(needle)
    return records.filter((record) => {
      if (tab !== 'all' && record.status !== tab) return false
      if (!needle) return true
      const label = labelOf(record).toLowerCase()
      const description = descriptionOf(record).toLowerCase()
      const source = t.database.sources[record.sourceKey].toLowerCase()
      const phoneHit = needleDigits.length > 0 && record.phone.includes(needleDigits)
      return phoneHit || label.includes(needle) || description.includes(needle) || source.includes(needle)
    })
  }, [descriptionOf, labelOf, query, records, t, tab])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    if (!isValidUzPhone(phone)) {
      setFormError(t.database.report.invalidPhone)
      return
    }
    setFormError(null)
    setSubmitting(true)
    try {
      const normalized = normalizePhone(phone)
      const pending = await reportsRepo.countPending(normalized)
      if (pending > 0) {
        toast.info(t.database.report.existsPending)
        return
      }
      await reportsRepo.create({
        phone: normalized,
        note: note.trim(),
        userId: user.id,
        reporterName: user.fullName,
      })
      toast.success(t.database.report.success)
      setPhone('')
      setNote('')
    } catch {
      toast.error(t.database.report.error)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t.database.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{t.database.subtitle}</p>
        <p className="mt-2 inline-flex items-start gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-[11px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3 shrink-0 text-primary" aria-hidden />
          {t.database.demoNote}
        </p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.55fr)]">
        <section className="glass-card gradient-border rounded-3xl p-4 sm:p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Label htmlFor={`db-search-${uid}`} className="sr-only">
                {t.common.search}
              </Label>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id={`db-search-${uid}`}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.database.searchPlaceholder}
                className="h-10 bg-input/30 pl-9 text-sm"
              />
            </div>
            <Tabs value={tab} onValueChange={(value) => setTab(value as DatabaseTab)}>
              <TabsList className="grid w-full grid-cols-3 lg:w-auto">
                <TabsTrigger value="all">{t.database.tabs.all}</TabsTrigger>
                <TabsTrigger value="fraud">{t.database.tabs.fraud}</TabsTrigger>
                <TabsTrigger value="trusted">{t.database.tabs.trusted}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {loading ? (
            <div className="mt-5 space-y-3">
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-24 w-full rounded-2xl" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-5 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <p className="font-display text-base font-semibold text-foreground">{t.database.emptyTitle}</p>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{t.database.emptyText}</p>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {filtered.map((record) => {
                const fraud = record.status === 'fraud'
                const description = descriptionOf(record)
                return (
                  <li
                    key={record.id}
                    className={cn(
                      'rounded-2xl border p-4 transition-colors',
                      fraud
                        ? 'border-risk-dangerous/35 bg-risk-dangerous/5 hover:border-risk-dangerous/55'
                        : 'border-risk-safe/25 bg-risk-safe/5 hover:border-risk-safe/45',
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          fraud
                            ? 'bg-risk-dangerous text-white'
                            : 'border border-risk-safe/40 bg-risk-safe/10 text-risk-safe',
                        )}
                      >
                        {fraud ? <ShieldAlert className="size-3" aria-hidden /> : <ShieldCheck className="size-3" aria-hidden />}
                        {t.database.status[record.status]}
                      </span>
                      <span className="font-mono text-sm font-semibold tracking-tight text-foreground sm:text-base">
                        {formatPhoneDisplay(record.phone)}
                      </span>
                      <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                        {t.database.category[record.category]}
                      </span>
                      <span
                        className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                        title={t.database.meta.reports}
                      >
                        <Flag className="size-3.5" aria-hidden />
                        <span className="font-mono">{record.reportCount}</span>
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-medium leading-snug text-foreground">{labelOf(record)}</p>
                    {description && (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span>
                        {t.database.meta.source}: {t.database.sources[record.sourceKey]}
                      </span>
                      <span>
                        {t.database.meta.added}: {formatDateShort(record.addedAt, t.date)}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <aside className="glass-card gradient-border rounded-3xl p-5 sm:p-6 lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <Flag className="size-5 text-primary" aria-hidden />
            {t.database.report.title}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t.database.report.subtitle}</p>

          <form noValidate onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`report-phone-${uid}`}>{t.database.report.phoneLabel}</Label>
              <Input
                id={`report-phone-${uid}`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(formatPhoneInput(event.target.value))
                  if (formError) setFormError(null)
                }}
                placeholder={t.database.report.phonePlaceholder}
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? `report-phone-error-${uid}` : undefined}
                className="h-11 bg-input/30 font-mono text-base"
              />
              {formError && (
                <p id={`report-phone-error-${uid}`} className="text-xs text-destructive" role="alert">
                  {formError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`report-note-${uid}`}>{t.database.report.noteLabel}</Label>
              <Textarea
                id={`report-note-${uid}`}
                value={note}
                onChange={(event) => setNote(event.target.value.slice(0, 400))}
                placeholder={t.database.report.notePlaceholder}
                className="min-h-24 bg-input/30 text-sm"
              />
            </div>

            <Button type="submit" disabled={submitting} className="h-11 w-full text-sm font-semibold">
              {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
              {t.database.report.submit}
            </Button>
          </form>

          <p className="mt-4 flex items-start gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
            {t.landing.privacy.badges[1].text}
          </p>
        </aside>
      </div>
    </div>
  )
}
