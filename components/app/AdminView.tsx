'use client'

import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import {
  Check,
  Database,
  Flag,
  Loader2,
  Plus,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useDataVersion } from '@/hooks/useDataVersion'
import { useAuth } from '@/lib/auth/AuthProvider'
import {
  checksRepo,
  numbersRepo,
  reportsRepo,
  type CheckRecord,
  type PhoneRecord,
  type PhoneStatus,
  type ReportRecord,
} from '@/lib/data'
import { formatDateTime } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { formatPhoneDisplay, formatPhoneInput, isValidUzPhone, normalizePhone } from '@/lib/phone'
import { cn } from '@/lib/utils'

export function AdminView() {
  const { t } = useI18n()
  const { user } = useAuth()
  const version = useDataVersion()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')

  const [numbers, setNumbers] = useState<PhoneRecord[]>([])
  const [reports, setReports] = useState<ReportRecord[]>([])
  const [checks, setChecks] = useState<CheckRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [workingId, setWorkingId] = useState<string | null>(null)

  const [addPhone, setAddPhone] = useState('')
  const [addStatus, setAddStatus] = useState<PhoneStatus>('fraud')
  const [addLabel, setAddLabel] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  const [removeTarget, setRemoveTarget] = useState<PhoneRecord | null>(null)
  const [removing, setRemoving] = useState(false)

  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!isAdmin) return
    let active = true
    setLoading(true)
    Promise.all([numbersRepo.list(), reportsRepo.list(), checksRepo.listAll()])
      .then(([numberList, reportList, checkList]) => {
        if (!active) return
        setNumbers(numberList)
        setReports(reportList)
        setChecks(checkList)
        setLoading(false)
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isAdmin, version])

  const pending = useMemo(() => reports.filter((report) => report.status === 'pending'), [reports])
  const reviewed = useMemo(() => reports.filter((report) => report.status !== 'pending'), [reports])
  const fraudCount = numbers.filter((record) => record.status === 'fraud').length
  const trustedCount = numbers.filter((record) => record.status === 'trusted').length

  const approveReport = useCallback(
    async (report: ReportRecord) => {
      setWorkingId(report.id)
      try {
        await reportsRepo.updateStatus(report.id, 'approved')
        await numbersRepo.upsertFraud(report.phone, {
          label: report.note.trim() ? report.note.trim() : undefined,
          sourceKey: 'userReport',
        })
        toast.success(t.admin.pending.approveSuccess)
      } catch {
        toast.error(t.admin.pending.error)
      } finally {
        setWorkingId(null)
      }
    },
    [t],
  )

  const rejectReport = useCallback(
    async (report: ReportRecord) => {
      setWorkingId(report.id)
      try {
        await reportsRepo.updateStatus(report.id, 'rejected')
        toast.success(t.admin.pending.rejectSuccess)
      } catch {
        toast.error(t.admin.pending.error)
      } finally {
        setWorkingId(null)
      }
    },
    [t],
  )

  const handleAdd = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isValidUzPhone(addPhone)) {
      setAddError(t.admin.add.invalidPhone)
      return
    }
    setAddError(null)
    setAdding(true)
    try {
      await numbersRepo.add({
        phone: normalizePhone(addPhone),
        status: addStatus,
        category: 'other',
        label: addLabel.trim(),
        sourceKey: 'admin',
      })
      toast.success(t.admin.add.success)
      setAddPhone('')
      setAddLabel('')
    } catch {
      toast.error(t.admin.add.error)
    } finally {
      setAdding(false)
    }
  }

  const handleRemove = async () => {
    if (!removeTarget) return
    setRemoving(true)
    try {
      await numbersRepo.remove(removeTarget.id)
      toast.success(t.admin.manage.removed)
      setRemoveTarget(null)
    } catch {
      toast.error(t.common.errorGeneric)
    } finally {
      setRemoving(false)
    }
  }

  if (!isAdmin) {
    return (
      <div className="glass-card mx-auto flex max-w-lg flex-col items-center gap-3 rounded-3xl p-8 text-center">
        <span className="grid size-14 place-items-center rounded-2xl border border-risk-high/40 bg-risk-high/10 text-risk-high">
          <ShieldAlert className="size-6" aria-hidden />
        </span>
        <h1 className="font-display text-xl font-bold text-foreground">{t.admin.deniedTitle}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{t.admin.deniedText}</p>
        <Link href="/app" className={cn(buttonVariants({ variant: 'outline' }), 'mt-2 h-10 px-4 text-sm')}>
          {t.admin.deniedCta}
        </Link>
      </div>
    )
  }

  const statCards = [
    { label: t.admin.stats.fraudNumbers, value: fraudCount, icon: ShieldAlert, tone: 'text-risk-high', bg: 'border-risk-high/30 bg-risk-high/10' },
    { label: t.admin.stats.trustedNumbers, value: trustedCount, icon: ShieldCheck, tone: 'text-risk-safe', bg: 'border-risk-safe/30 bg-risk-safe/10' },
    { label: t.admin.stats.pendingReports, value: pending.length, icon: Flag, tone: 'text-risk-caution', bg: 'border-risk-caution/30 bg-risk-caution/10' },
    { label: t.admin.stats.totalChecks, value: checks.length, icon: ScanSearch, tone: 'text-primary', bg: 'border-primary/30 bg-primary/10' },
  ]

  const statusItems: Record<string, ReactNode> = {
    fraud: t.admin.add.statusFraud,
    trusted: t.admin.add.statusTrusted,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t.admin.title}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.admin.subtitle}</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <div key={card.label} className="glass-card rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">{card.label}</p>
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl border', card.bg, card.tone)}>
                <card.icon className="size-4" aria-hidden />
              </span>
            </div>
            {loading ? (
              <Skeleton className="mt-3 h-9 w-16" />
            ) : (
              <p className="mt-2 font-mono text-4xl font-bold leading-none text-foreground">{card.value}</p>
            )}
          </div>
        ))}
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <section className="glass-card rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-foreground">{t.admin.pending.title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.admin.pending.subtitle}</p>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1].map((item) => (
                <Skeleton key={item} className="h-28 w-full rounded-2xl" />
              ))}
            </div>
          ) : pending.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">
              {t.admin.pending.empty}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {pending.map((report) => {
                const busy = workingId === report.id
                return (
                  <li key={report.id} className="rounded-2xl border border-border/70 bg-card/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-foreground">
                        {formatPhoneDisplay(report.phone)}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {formatDateTime(report.createdAt, t.date)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-foreground">
                      {report.note.trim() ? report.note : t.admin.pending.noteEmpty}
                    </p>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {t.admin.pending.reportedBy}: {report.reporterName}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy}
                        onClick={() => void approveReport(report)}
                        className="h-9 gap-1.5 bg-risk-safe px-3.5 text-sm font-semibold text-background hover:bg-risk-safe/85"
                      >
                        {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Check className="size-3.5" aria-hidden />}
                        {t.admin.pending.approve}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void rejectReport(report)}
                        className="h-9 gap-1.5 border-border bg-card/50 px-3.5 text-sm"
                      >
                        <X className="size-3.5" aria-hidden />
                        {t.admin.pending.reject}
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {!loading && reviewed.length > 0 && (
            <div className="mt-6 border-t border-border/70 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {t.admin.pending.historyTitle}
              </h3>
              <ul className="mt-3 space-y-2">
                {reviewed.map((report) => (
                  <li
                    key={report.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5"
                  >
                    <span className="font-mono text-sm text-foreground">{formatPhoneDisplay(report.phone)}</span>
                    <span className="flex items-center gap-2.5 text-xs text-muted-foreground">
                      {formatDateTime(report.createdAt, t.date)}
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          report.status === 'approved'
                            ? 'border border-risk-safe/40 bg-risk-safe/10 text-risk-safe'
                            : 'border border-border bg-muted/60 text-muted-foreground',
                        )}
                      >
                        {report.status === 'approved'
                          ? t.admin.pending.statusApproved
                          : t.admin.pending.statusRejected}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <aside className="glass-card gradient-border rounded-3xl p-5 sm:p-6 lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <Plus className="size-5 text-primary" aria-hidden />
            {t.admin.add.title}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t.admin.add.subtitle}</p>

          <form noValidate onSubmit={handleAdd} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`admin-phone-${uid}`}>{t.admin.add.phoneLabel}</Label>
              <Input
                id={`admin-phone-${uid}`}
                type="tel"
                inputMode="tel"
                value={addPhone}
                onChange={(event) => {
                  setAddPhone(formatPhoneInput(event.target.value))
                  if (addError) setAddError(null)
                }}
                placeholder={t.admin.add.phonePlaceholder}
                aria-invalid={Boolean(addError)}
                aria-describedby={addError ? `admin-phone-error-${uid}` : undefined}
                className="h-11 bg-input/30 font-mono text-base"
              />
              {addError && (
                <p id={`admin-phone-error-${uid}`} className="text-xs text-destructive" role="alert">
                  {addError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`admin-status-${uid}`}>{t.admin.add.statusLabel}</Label>
              <Select
                items={statusItems}
                value={addStatus}
                onValueChange={(value) => setAddStatus(value === 'trusted' ? 'trusted' : 'fraud')}
              >
                <SelectTrigger id={`admin-status-${uid}`} className="h-11 w-full bg-input/30 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fraud">{t.admin.add.statusFraud}</SelectItem>
                  <SelectItem value="trusted">{t.admin.add.statusTrusted}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`admin-label-${uid}`}>{t.admin.add.labelLabel}</Label>
              <Input
                id={`admin-label-${uid}`}
                type="text"
                value={addLabel}
                onChange={(event) => setAddLabel(event.target.value.slice(0, 120))}
                placeholder={t.admin.add.labelPlaceholder}
                className="h-11 bg-input/30 text-sm"
              />
            </div>

            <Button type="submit" disabled={adding} className="h-11 w-full text-sm font-semibold">
              {adding ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
              {t.admin.add.submit}
            </Button>
          </form>
        </aside>
      </div>

      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
          <Database className="size-5 text-primary" aria-hidden />
          {t.admin.manage.title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.admin.manage.subtitle}</p>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-border/70">
          {loading ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} className="h-11 w-full rounded-xl" />
              ))}
            </div>
          ) : numbers.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t.admin.manage.empty}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t.admin.manage.number}</TableHead>
                  <TableHead>{t.admin.manage.status}</TableHead>
                  <TableHead className="text-right">{t.admin.manage.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {numbers.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>
                      <p className="font-mono text-sm text-foreground">{formatPhoneDisplay(record.phone)}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {record.labelKey
                          ? t.database.labels[record.labelKey]
                          : record.label || t.database.status[record.status]}
                      </p>
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          record.status === 'fraud'
                            ? 'bg-risk-dangerous text-white'
                            : 'border border-risk-safe/40 bg-risk-safe/10 text-risk-safe',
                        )}
                      >
                        {t.database.status[record.status]}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setRemoveTarget(record)}
                        aria-label={`${t.admin.manage.remove}: ${formatPhoneDisplay(record.phone)}`}
                        className="text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </section>

      <Dialog open={removeTarget !== null} onOpenChange={(open) => (!open ? setRemoveTarget(null) : undefined)}>
        <DialogContent className="border border-border bg-popover/95 backdrop-blur-xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">{t.admin.manage.removeTitle}</DialogTitle>
            <DialogDescription>
              {t.admin.manage.removeText}
              {removeTarget && (
                <>
                  {' '}
                  <span className="font-mono text-foreground">{formatPhoneDisplay(removeTarget.phone)}</span>
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" className="h-9" onClick={() => setRemoveTarget(null)}>
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              disabled={removing}
              onClick={handleRemove}
              className="h-9 gap-2 bg-destructive text-white hover:bg-destructive/85"
            >
              {removing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
              {t.admin.manage.remove}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
