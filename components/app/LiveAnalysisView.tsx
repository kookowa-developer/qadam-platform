'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AudioLines,
  CheckCircle2,
  FileText,
  Lightbulb,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Send,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { LevelBadge } from '@/components/LevelBadge'
import { RiskGauge } from '@/components/RiskGauge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useVoiceControl } from '@/hooks/useVoiceControl'
import { useAuth } from '@/lib/auth/AuthProvider'
import { classify, type HighlightSpan } from '@/lib/classifier'
import { checksRepo } from '@/lib/data'
import { useI18n } from '@/lib/i18n'
import { SPEECH_LANGS } from '@/lib/i18n'
import type { DetailedReport } from '@/lib/serverAnalysis'
import { useSettings } from '@/lib/settings'
import { subscribeVoiceCommands } from '@/lib/voiceEvents'
import { cn } from '@/lib/utils'

type ScenarioKey = 'safe' | 'caution' | 'high' | 'dangerous'
const SCENARIO_KEYS: readonly ScenarioKey[] = ['safe', 'caution', 'high', 'dangerous']
const MAX_TEXT_LENGTH = 5000

function isScenarioKey(value: string): value is ScenarioKey {
  return (SCENARIO_KEYS as readonly string[]).includes(value)
}

function MetricBar({ label, value }: { label: string; value: number }) {
  const safeValue = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono text-foreground">{safeValue}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safeValue}
        className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-cyan transition-[width] duration-500 ease-out"
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  )
}

function buildHighlightedNodes(text: string, highlights: HighlightSpan[]): ReactNode[] {
  if (!text) return []
  const merged: { start: number; end: number }[] = []
  const sorted = [...highlights].sort((a, b) => a.start - b.start || b.weight - a.weight)
  for (const span of sorted) {
    const last = merged[merged.length - 1]
    if (last && span.start <= last.end) {
      last.end = Math.max(last.end, span.end)
    } else {
      merged.push({ start: span.start, end: span.end })
    }
  }

  const nodes: ReactNode[] = []
  let cursor = 0
  merged.forEach((span, index) => {
    if (span.start > cursor) {
      nodes.push(<span key={`plain-${index}`}>{text.slice(cursor, span.start)}</span>)
    }
    nodes.push(
      <mark
        key={`mark-${index}`}
        className="rounded bg-risk-high/25 px-0.5 text-foreground shadow-[inset_0_-2px_0_rgba(255,90,79,0.75)]"
      >
        {text.slice(span.start, span.end)}
      </mark>,
    )
    cursor = span.end
  })
  if (cursor < text.length) {
    nodes.push(<span key="plain-tail">{text.slice(cursor)}</span>)
  }
  return nodes
}

function ReportPanel({ report }: { report: DetailedReport }) {
  const { t } = useI18n()
  const reduced = useReducedMotion()

  return (
    <div className="mt-4 space-y-4 border-t border-border/70 pt-4" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t.server.summaryTitle}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-foreground">{t.server.summary[report.summary]}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="font-mono text-2xl font-bold text-foreground">{report.riskScore}</span>
          <LevelBadge level={report.level} size="sm" />
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {t.server.categoriesTitle}
        </p>
        <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
          <MetricBar label={t.server.categories.urgency} value={report.categories.urgency} />
          <MetricBar label={t.server.categories.impersonation} value={report.categories.impersonation} />
          <MetricBar label={t.server.categories.secretRequest} value={report.categories.secretRequest} />
          <MetricBar label={t.server.categories.financial} value={report.categories.financial} />
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {t.server.matchedTitle}
        </p>
        {report.matchedRules.length === 0 ? (
          <p className="mt-1.5 text-sm text-muted-foreground">{t.server.noMatched}</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {report.matchedRules.map((rule) => (
              <li
                key={rule.code}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-xs text-foreground"
              >
                {t.classifier.reasons[rule.code]}
                <span className="font-mono text-[10px] text-muted-foreground">+{rule.weight}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {t.server.recommendationsTitle}
        </p>
        <ul className="mt-2 space-y-1.5">
          {report.recommendations.map((key) => (
            <li key={key} className="flex items-start gap-2 text-sm leading-relaxed text-foreground">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-risk-safe" aria-hidden />
              {t.server.recs[key]}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {t.server.tipsTitle}
        </p>
        <ul className="mt-2 space-y-1.5">
          {report.tips.map((key) => (
            <li key={key} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-risk-caution" aria-hidden />
              {t.server.tips[key]}
            </li>
          ))}
        </ul>
      </div>

      <AnimatePresence>
        <motion.div
          key="deleted-record"
          initial={reduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: reduced ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-start gap-3 rounded-2xl border border-risk-safe/35 bg-risk-safe/10 px-3.5 py-3"
          role="status"
        >
          <motion.span
            initial={reduced ? false : { rotate: -8, scale: 1.15 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ duration: reduced ? 0 : 0.45 }}
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-risk-safe/35 bg-background/60 text-risk-safe"
            aria-hidden
          >
            <Trash2 className="size-4" />
          </motion.span>
          <div>
            <p className="text-sm font-semibold text-foreground">{t.server.deletedTitle}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t.server.deletedText}</p>
          </div>
        </motion.div>
      </AnimatePresence>

      <p className="text-[11px] leading-relaxed text-muted-foreground">{t.server.privacyNote}</p>
    </div>
  )
}

export function LiveAnalysisView() {
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const { serverAnalysis } = useSettings()
  const searchParams = useSearchParams()
  const autoStartedRef = useRef(false)

  const [activeTab, setActiveTab] = useState<'mic' | 'text'>('mic')
  const [text, setText] = useState('')
  const [demoKey, setDemoKey] = useState<ScenarioKey | ''>('')
  const [serverLoading, setServerLoading] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [serverReport, setServerReport] = useState<DetailedReport | null>(null)

  const resetServer = useCallback(() => {
    setServerReport(null)
    setServerError(null)
  }, [])

  const { state: micState, start: startMic, stop: stopMic, clearTranscript } = useVoiceControl({
    lang: SPEECH_LANGS[lang],
    mode: 'dictation',
    onTranscript: (combined) => {
      setText(combined)
      setServerReport(null)
      setServerError(null)
    },
    onError: (code) => toast.error(t.voice.errors[code]),
  })
  const listening = micState === 'listening'

  const result = useMemo(() => (text.trim().length > 0 ? classify(text) : null), [text])

  const startAnalysis = useCallback(() => {
    if (micState === 'unsupported') {
      toast.error(t.voice.errors.unsupported)
      return
    }
    setDemoKey('')
    setText('')
    resetServer()
    setActiveTab('mic')
    startMic()
  }, [micState, resetServer, startMic, t])

  useEffect(() => {
    return subscribeVoiceCommands((command) => {
      if (command.type !== 'analysis') return
      if (command.action === 'stop') stopMic()
      else startAnalysis()
    })
  }, [startAnalysis, stopMic])

  useEffect(() => {
    if (autoStartedRef.current) return
    if (searchParams.get('autostart') !== '1') return
    autoStartedRef.current = true
    startAnalysis()
  }, [searchParams, startAnalysis])

  const handleScenario = (value: string) => {
    if (!isScenarioKey(value)) {
      setDemoKey('')
      return
    }
    if (listening) stopMic()
    clearTranscript()
    setDemoKey(value)
    setText(t.scenarios.samples[value].text)
    resetServer()
  }

  const handleClear = () => {
    if (listening) stopMic()
    clearTranscript()
    setText('')
    setDemoKey('')
    resetServer()
  }

  const handleManualText = (value: string) => {
    setText(value.slice(0, MAX_TEXT_LENGTH))
    if (demoKey) setDemoKey('')
    if (serverReport || serverError) resetServer()
  }

  const runServerAnalysis = async () => {
    const transcript = text.trim()
    if (!transcript) {
      toast.info(t.server.empty)
      return
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setServerError(t.server.offline)
      return
    }
    setServerLoading(true)
    setServerError(null)
    setServerReport(null)
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: transcript.slice(0, MAX_TEXT_LENGTH), lang }),
      })
      if (response.status === 429) {
        setServerError(t.server.rateLimited)
        return
      }
      if (!response.ok) {
        setServerError(t.server.error)
        return
      }
      const report = (await response.json()) as DetailedReport
      setServerReport(report)
      if (user && result) {
        await checksRepo.add({
          userId: user.id,
          phone: '',
          source: activeTab === 'mic' ? 'live' : 'text',
          scenarioKey: demoKey === '' ? undefined : demoKey,
          score: result.score,
          level: result.level,
        })
      }
    } catch {
      setServerError(t.server.offline)
    } finally {
      setServerLoading(false)
    }
  }

  const scenarioItems: Record<string, ReactNode> = {
    safe: t.scenarios.samples.safe.name,
    caution: t.scenarios.samples.caution.name,
    high: t.scenarios.samples.high.name,
    dangerous: t.scenarios.samples.dangerous.name,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t.live.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{t.live.subtitle}</p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
        <section className="glass-card gradient-border rounded-3xl p-4 sm:p-6" aria-label={t.live.transcriptTitle}>
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'mic' | 'text')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="mic" className="gap-1.5">
                <AudioLines className="size-4" aria-hidden />
                {t.live.tabs.mic}
              </TabsTrigger>
              <TabsTrigger value="text" className="gap-1.5">
                <FileText className="size-4" aria-hidden />
                {t.live.tabs.text}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="mic" className="mt-5 space-y-4">
              <div className="flex flex-col items-center gap-3 py-1 text-center">
                <button
                  type="button"
                  onClick={() => {
                    if (listening) stopMic()
                    else startAnalysis()
                  }}
                  aria-label={listening ? t.live.mic.stop : t.live.mic.start}
                  aria-pressed={listening}
                  className={cn(
                    'relative grid size-20 place-items-center rounded-full border transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    listening
                      ? 'border-primary bg-primary text-primary-foreground shadow-[0_0_50px_rgba(43,143,230,0.65)]'
                      : 'border-primary/40 bg-primary/10 text-primary hover:border-primary/70 hover:bg-primary/20',
                  )}
                >
                  {listening && (
                    <>
                      <span className="animate-pulse-ring absolute inset-0 rounded-full border border-primary/60" aria-hidden />
                      <span
                        className="animate-pulse-ring absolute inset-0 rounded-full border border-primary/40"
                        style={{ animationDelay: '0.7s' }}
                        aria-hidden
                      />
                    </>
                  )}
                  {listening ? <MicOff className="size-8" aria-hidden /> : <Mic className="size-8" aria-hidden />}
                </button>
                <p className="flex items-center gap-2 text-sm font-medium text-foreground" aria-live="polite">
                  {listening && <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden />}
                  {listening ? t.live.mic.listening : t.live.mic.idle}
                </p>
                <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                  {t.landing.privacy.badges[0].text}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <Label className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {t.live.transcriptTitle}
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClear}
                    disabled={!text && !listening}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    {t.live.clear}
                  </Button>
                </div>
                <div className="mt-2 min-h-44 max-h-72 overflow-y-auto rounded-2xl border border-border bg-background/45 p-4 text-sm leading-relaxed text-foreground">
                  {text ? (
                    <p className="whitespace-pre-wrap break-words">
                      {buildHighlightedNodes(text, result?.highlights ?? [])}
                    </p>
                  ) : (
                    <p className="text-muted-foreground">{t.live.transcriptEmpty}</p>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="text" className="mt-5 space-y-3">
              <Label htmlFor="live-textarea" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {t.live.transcriptTitle}
              </Label>
              <Textarea
                id="live-textarea"
                value={text}
                onChange={(event) => handleManualText(event.target.value)}
                placeholder={t.live.textPlaceholder}
                maxLength={MAX_TEXT_LENGTH}
                className="min-h-56 resize-y bg-input/30 text-sm leading-relaxed"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  {t.live.transcriptTitle}: {text.length} / {MAX_TEXT_LENGTH}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClear}
                  disabled={!text}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  {t.live.clear}
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          <div className="mt-5 border-t border-border/70 pt-4">
            <Label htmlFor="live-scenario" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t.live.demoLabel}
            </Label>
            <Select
              items={scenarioItems}
              value={demoKey === '' ? null : demoKey}
              onValueChange={(value) => handleScenario(typeof value === 'string' ? value : '')}
            >
              <SelectTrigger id="live-scenario" className="mt-2 h-11 w-full bg-input/30 text-sm">
                <SelectValue placeholder={t.live.demoPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {SCENARIO_KEYS.map((key) => (
                  <SelectItem key={key} value={key}>
                    {t.scenarios.samples[key].name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>

        <div className="space-y-5">
          <section className="glass-card rounded-3xl p-5 sm:p-6" aria-label={t.live.analysisTitle}>
            <h2 className="font-display text-lg font-semibold text-foreground">{t.live.analysisTitle}</h2>

            {!result ? (
              <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
                <span className="grid size-12 place-items-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                  <AudioLines className="size-5" aria-hidden />
                </span>
                <p className="text-sm leading-relaxed text-muted-foreground">{t.live.waiting}</p>
              </div>
            ) : (
              <div className="mt-3 space-y-5">
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
                  <RiskGauge
                    value={result.score}
                    level={result.level}
                    size={168}
                    compact
                    animated
                    label={t.risk.gaugeLabel}
                  />
                  <div className="min-w-0 flex-1">
                    <LevelBadge level={result.level} />
                    <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {t.live.detectedType}
                    </p>
                    {result.fraudTypes.length === 0 ? (
                      <p className="mt-1.5 text-sm text-muted-foreground">{t.live.noType}</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5">
                        {result.fraudTypes.map((type) => (
                          <li
                            key={type.type}
                            className="flex items-center justify-between gap-2 rounded-xl border border-risk-high/30 bg-risk-high/10 px-3 py-2 text-sm font-medium text-foreground"
                          >
                            <span className="min-w-0 truncate">{t.classifier.types[type.type]}</span>
                            <span className="shrink-0 font-mono text-xs text-muted-foreground">{type.score}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-border/70 bg-muted/25 p-4">
                  <MetricBar label={t.live.bars.keywords} value={result.metrics.keywords} />
                  <MetricBar label={t.live.bars.pressure} value={result.metrics.pressure} />
                  <MetricBar label={t.live.bars.patterns} value={result.metrics.patterns} />
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {t.live.keywordsTitle}
                  </p>
                  {result.keywordTerms.length === 0 ? (
                    <p className="mt-1.5 text-sm text-muted-foreground">{t.live.noKeywords}</p>
                  ) : (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {result.keywordTerms.map((term) => (
                        <li
                          key={term}
                          className="rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-1 font-mono text-[11px] text-foreground"
                        >
                          {term}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {result.reasons.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {t.server.matchedTitle}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {result.reasons.map((reason) => (
                        <li
                          key={reason.code}
                          className="flex items-start justify-between gap-3 text-sm leading-relaxed text-foreground"
                        >
                          <span className="flex items-start gap-2">
                            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-risk-high" aria-hidden />
                            {t.classifier.reasons[reason.code]}
                          </span>
                          <span className="shrink-0 font-mono text-xs text-muted-foreground">+{reason.weight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="rounded-2xl border border-primary/25 bg-primary/10 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {t.live.recommendationTitle}
                  </p>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-foreground">
                    {t.live.recommendations[result.level]}
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="glass-card rounded-3xl p-5 sm:p-6" aria-label={t.server.sectionTitle}>
            <h2 className="font-display text-lg font-semibold text-foreground">{t.server.sectionTitle}</h2>

            {!serverAnalysis ? (
              <div className="mt-3 rounded-2xl border border-dashed border-border px-4 py-4">
                <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                  <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {t.server.disabledHint}
                </p>
                <Link
                  href="/app/settings"
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-3 h-8 border-primary/30 text-xs')}
                >
                  {t.server.settingsLink}
                </Link>
              </div>
            ) : (
              <>
                <p className="mt-1.5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <Lock className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                  {t.server.onlyText}
                </p>
                <Button
                  type="button"
                  disabled={serverLoading || !text.trim()}
                  onClick={runServerAnalysis}
                  className="mt-3 h-10 w-full gap-2 text-sm font-semibold"
                >
                  {serverLoading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
                  {serverLoading ? t.server.sending : t.server.button}
                </Button>

                {serverError && (
                  <p
                    role="alert"
                    className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-foreground"
                  >
                    {serverError}
                  </p>
                )}

                {serverReport && <ReportPanel report={serverReport} />}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
