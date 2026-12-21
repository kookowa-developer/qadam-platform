'use client'

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Download, FilterX, History as HistoryIcon, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { LevelBadge } from '@/components/LevelBadge'
import { Button } from '@/components/ui/button'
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
import { checksRepo, type CheckRecord } from '@/lib/data'
import { formatDateTime, toDateInputValue } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { digitsOnly, formatPhoneDisplay } from '@/lib/phone'
import { RISK_LEVELS, type RiskLevel } from '@/lib/risk'

type LevelFilter = 'all' | RiskLevel

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`
  }
  return value
}

export function HistoryView() {
  const { t, format } = useI18n()
  const { user } = useAuth()
  const version = useDataVersion()

  const [checks, setChecks] = useState<CheckRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [level, setLevel] = useState<LevelFilter>('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [query, setQuery] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [working, setWorking] = useState(false)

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

  const targetLabel = useCallback(
    (check: CheckRecord): string => {
      if (check.phone) return formatPhoneDisplay(check.phone)
      if (check.scenarioKey) return t.scenarios.samples[check.scenarioKey].name
      return t.history.table.liveTarget
    },
    [t],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const needleDigits = digitsOnly(needle)
    return checks.filter((check) => {
      if (level !== 'all' && check.level !== level) return false
      const day = toDateInputValue(new Date(check.createdAt))
      if (from && day < from) return false
      if (to && day > to) return false
      if (!needle) return true
      const target = targetLabel(check)
      const source = t.sources[check.source]
      const phoneHit = needleDigits.length > 0 && digitsOnly(check.phone).includes(needleDigits)
      return (
        phoneHit ||
        target.toLowerCase().includes(needle) ||
        source.toLowerCase().includes(needle) ||
        check.phone.includes(needle)
      )
    })
  }, [checks, from, level, query, t, targetLabel, to])

  const hasFilters = level !== 'all' || from !== '' || to !== '' || query.trim() !== ''

  const resetFilters = () => {
    setLevel('all')
    setFrom('')
    setTo('')
    setQuery('')
  }

  const handleDeleteOne = async (check: CheckRecord) => {
    if (!user) return
    try {
      await checksRepo.remove(user.id, check.id)
      toast.success(t.history.toast.deleted)
    } catch {
      toast.error(t.history.toast.error)
    }
  }

  const handleDeleteAll = async () => {
    if (!user) return
    setWorking(true)
    try {
      await checksRepo.clear(user.id)
      setConfirmOpen(false)
      toast.success(t.history.toast.cleared)
    } catch {
      toast.error(t.history.toast.error)
    } finally {
      setWorking(false)
    }
  }

  const handleExport = () => {
    if (filtered.length === 0) {
      toast.info(t.history.toast.exportEmpty)
      return
    }
    try {
      const header = [
        t.history.table.date,
        t.history.table.target,
        t.history.table.source,
        t.history.table.score,
        t.history.table.level,
      ]
      const rows = filtered.map((check) => [
        formatDateTime(check.createdAt, t.date),
        targetLabel(check),
        t.sources[check.source],
        String(check.score),
        t.levels[check.level],
      ])
      const csv = [header, ...rows].map((row) => row.map((cell) => escapeCsv(cell)).join(',')).join('\r\n')
      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `qadam-history-${toDateInputValue(new Date())}.csv`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      toast.success(t.history.toast.exported)
    } catch {
      toast.error(t.history.toast.error)
    }
  }

  const levelItems: Record<string, ReactNode> = {
    all: t.history.filters.allLevels,
    safe: t.levels.safe,
    caution: t.levels.caution,
    high: t.levels.high,
    dangerous: t.levels.dangerous,
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t.history.title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.history.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 border-primary/30 bg-primary/5 text-xs"
            onClick={handleExport}
          >
            <Download className="size-3.5" aria-hidden />
            {t.history.exportCsv}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={checks.length === 0}
            className="h-9 gap-1.5 border-destructive/40 bg-destructive/10 text-xs text-foreground hover:bg-destructive/20"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="size-3.5 text-destructive" aria-hidden />
            {t.history.deleteAll}
          </Button>
        </div>
      </div>

      <section className="glass-card gradient-border rounded-3xl p-4 sm:p-6">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_auto_auto_auto] lg:items-end">
          <div>
            <Label htmlFor="history-search" className="sr-only">
              {t.common.search}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id="history-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.history.searchPlaceholder}
                className="h-10 bg-input/30 pl-9 text-sm"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="history-level" className="mb-1.5 block text-xs text-muted-foreground">
              {t.history.filters.level}
            </Label>
            <Select
              items={levelItems}
              value={level}
              onValueChange={(value) => setLevel(typeof value === 'string' && value ? (value as LevelFilter) : 'all')}
            >
              <SelectTrigger id="history-level" className="h-10 w-full bg-input/30 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.history.filters.allLevels}</SelectItem>
                {RISK_LEVELS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {t.levels[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="history-from" className="mb-1.5 block text-xs text-muted-foreground">
              {t.history.filters.from}
            </Label>
            <Input
              id="history-from"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => setFrom(event.target.value)}
              className="h-10 bg-input/30 font-mono text-xs sm:w-[150px]"
            />
          </div>

          <div>
            <Label htmlFor="history-to" className="mb-1.5 block text-xs text-muted-foreground">
              {t.history.filters.to}
            </Label>
            <Input
              id="history-to"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => setTo(event.target.value)}
              className="h-10 bg-input/30 font-mono text-xs sm:w-[150px]"
            />
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            disabled={!hasFilters}
            className="h-10 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <FilterX className="size-3.5" aria-hidden />
            {t.history.filters.reset}
          </Button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>{format(t.history.count, { count: filtered.length })}</span>
        </div>

        <div className="mt-2 overflow-x-auto rounded-2xl border border-border/70">
          {loading ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-11 w-full rounded-xl" />
              ))}
            </div>
          ) : checks.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
              <span className="grid size-12 place-items-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                <HistoryIcon className="size-5" aria-hidden />
              </span>
              <p className="font-display text-base font-semibold text-foreground">{t.history.emptyTitle}</p>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{t.history.emptyText}</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
              <p className="font-display text-base font-semibold text-foreground">{t.history.noResultsTitle}</p>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{t.history.noResultsText}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="whitespace-nowrap">{t.history.table.date}</TableHead>
                  <TableHead>{t.history.table.target}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t.history.table.source}</TableHead>
                  <TableHead className="text-right">{t.history.table.score}</TableHead>
                  <TableHead>{t.history.table.level}</TableHead>
                  <TableHead className="text-right">{t.history.table.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((check) => {
                  const target = targetLabel(check)
                  return (
                    <TableRow key={check.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {formatDateTime(check.createdAt, t.date)}
                      </TableCell>
                      <TableCell>
                        <p className="font-mono text-sm text-foreground">{target}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground sm:hidden">{t.sources[check.source]}</p>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground sm:table-cell">
                        {t.sources[check.source]}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm font-semibold text-foreground">
                        {check.score}
                      </TableCell>
                      <TableCell>
                        <LevelBadge level={check.level} size="sm" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => void handleDeleteOne(check)}
                          aria-label={format(t.history.table.deleteAria, { target })}
                          className="text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </section>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="border border-border bg-popover/95 backdrop-blur-xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">{t.history.deleteAllTitle}</DialogTitle>
            <DialogDescription>{t.history.deleteAllText}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" className="h-9" onClick={() => setConfirmOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              disabled={working}
              onClick={handleDeleteAll}
              className="h-9 gap-2 bg-destructive text-white hover:bg-destructive/85"
            >
              {working ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
              {t.history.deleteAll}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
