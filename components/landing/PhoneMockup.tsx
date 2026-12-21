'use client'

import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { AlertTriangle, Loader2, Phone, PhoneOff, Shield, Volume2 } from 'lucide-react'
import { RiskGauge } from '@/components/RiskGauge'
import { useI18n } from '@/lib/i18n'
import { scoreToLevel } from '@/lib/risk'
import { cn } from '@/lib/utils'

type MockPhase = 'incoming' | 'scanning' | 'analyzing' | 'verdict'

interface MockState {
  phase: MockPhase
  score: number
}

const CYCLE_MS = 8600
const RING_MS = 1500
const SCAN_MS = 2500
const ANALYZE_MS = 4300
const VERDICT_MS = 7600
const FINAL_SCORE = 87
const DEMO_PHONE = '+998 90 123 45 67'

function phaseAt(elapsed: number): MockState {
  if (elapsed < RING_MS) return { phase: 'incoming', score: 0 }
  if (elapsed < SCAN_MS) return { phase: 'scanning', score: 0 }
  if (elapsed < ANALYZE_MS) {
    const progress = (elapsed - SCAN_MS) / (ANALYZE_MS - SCAN_MS)
    return { phase: 'analyzing', score: Math.round(progress * FINAL_SCORE) }
  }
  if (elapsed < VERDICT_MS) return { phase: 'verdict', score: FINAL_SCORE }
  return { phase: 'incoming', score: 0 }
}

export function PhoneMockup() {
  const { t } = useI18n()
  const reduced = useReducedMotion()
  const [state, setState] = useState<MockState>({ phase: reduced ? 'verdict' : 'incoming', score: reduced ? FINAL_SCORE : 0 })

  useEffect(() => {
    if (reduced) {
      setState({ phase: 'verdict', score: FINAL_SCORE })
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const elapsed = (now - start) % CYCLE_MS
      const next = phaseAt(elapsed)
      setState((previous) =>
        previous.phase === next.phase && previous.score === next.score ? previous : next,
      )
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [reduced])

  const level = scoreToLevel(state.score)
  const showVerdict = state.phase === 'verdict' && state.score > 70
  const statusLabel =
    state.phase === 'scanning'
      ? t.landing.mockup.scanning
      : state.phase === 'analyzing'
        ? t.landing.mockup.analyzing
        : null

  return (
    <div className="relative mx-auto w-full max-w-[360px]" role="img" aria-label={t.landing.mockup.aria}>
      <div
        className="animate-drift absolute -inset-8 -z-10 rounded-[3rem] blur-2xl"
        aria-hidden
        style={{
          background:
            'radial-gradient(closest-side, rgba(43, 143, 230, 0.42), rgba(34, 211, 238, 0.14) 55%, transparent 80%)',
        }}
      />

      <div aria-hidden className="relative mx-auto w-[290px] sm:w-[316px]">
        <div className="relative rounded-[2.7rem] border border-primary/30 bg-gradient-to-b from-secondary to-background p-2.5 shadow-[0_46px_130px_-36px_rgba(43,143,230,0.65)]">
          <div className="relative overflow-hidden rounded-[2.15rem] border border-border/80 bg-[#050a15]">
            <div className="absolute left-1/2 top-3 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-black/90" />

            {statusLabel && (
              <div className="pointer-events-none absolute inset-x-0 top-10 z-10 h-px bg-gradient-to-r from-transparent via-cyan to-transparent shadow-[0_0_18px_2px_rgba(34,211,238,0.55)]">
                <span className="animate-scan block h-16 w-full bg-gradient-to-b from-cyan/25 to-transparent" />
              </div>
            )}

            <div className="bg-grid relative px-4 pb-6 pt-11">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-risk-safe">
                  <Shield className="size-3.5" />
                  {t.landing.mockup.status}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-muted-foreground">
                  <Volume2 className="size-3" />
                  on-device
                </span>
              </div>

              <div className="mt-5 flex flex-col items-center text-center">
                <div className="relative grid size-20 place-items-center">
                  <span className="animate-pulse-ring absolute inset-0 rounded-full border border-primary/50" />
                  <span
                    className="animate-pulse-ring absolute inset-0 rounded-full border border-primary/40"
                    style={{ animationDelay: '0.6s' }}
                  />
                  <span
                    className={cn(
                      'relative grid size-16 place-items-center rounded-full border transition-colors duration-500',
                      showVerdict
                        ? 'border-risk-high/60 bg-risk-high/15 text-risk-high'
                        : 'border-primary/45 bg-primary/15 text-primary',
                    )}
                  >
                    {showVerdict ? <AlertTriangle className="size-7" /> : <Phone className="size-7" />}
                  </span>
                </div>
                <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  {t.landing.mockup.incoming}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tracking-tight text-foreground">{DEMO_PHONE}</p>
                <p className="text-xs text-muted-foreground">{t.landing.mockup.unknown}</p>
              </div>

              <div className="mt-4 flex flex-col items-center">
                <RiskGauge
                  value={state.score}
                  level={level}
                  size={186}
                  animated={false}
                  compact
                  label={t.landing.mockup.scoreLabel}
                />
                <div className="mt-1 flex min-h-9 items-center justify-center">
                  {statusLabel ? (
                    <span className="inline-flex items-center gap-2 text-xs text-cyan">
                      <Loader2 className="size-3.5 animate-spin" />
                      {statusLabel}
                    </span>
                  ) : showVerdict ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-risk-dangerous bg-risk-dangerous px-2.5 py-1 text-[11px] font-semibold text-white">
                      <AlertTriangle className="size-3" />
                      {t.levels.dangerous}
                    </span>
                  ) : (
                    <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                      {t.landing.mockup.incoming}
                    </span>
                  )}
                </div>
              </div>

              <div
                className={cn(
                  'mt-3 overflow-hidden rounded-2xl border transition-all duration-500',
                  showVerdict
                    ? 'max-h-40 border-risk-high/45 bg-risk-dangerous/25 opacity-100'
                    : 'max-h-0 border-transparent opacity-0',
                )}
              >
                <div className="flex items-start gap-2.5 px-3.5 py-3 text-left">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-risk-high" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{t.landing.mockup.warningTitle}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {t.landing.mockup.warningBody}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-center gap-10">
                <span className="grid size-12 place-items-center rounded-full border border-risk-high/50 bg-risk-high/15 text-risk-high">
                  <PhoneOff className="size-5" />
                </span>
                <span className="grid size-12 place-items-center rounded-full border border-risk-safe/50 bg-risk-safe/15 text-risk-safe">
                  <Phone className="size-5" />
                </span>
              </div>
            </div>
          </div>
        </div>

        <span className="sr-only">{t.landing.mockup.warningBody}</span>
      </div>
    </div>
  )
}
