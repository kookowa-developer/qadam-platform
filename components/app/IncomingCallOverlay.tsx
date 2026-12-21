'use client'

import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Phone, PhoneOff, ShieldAlert } from 'lucide-react'
import { LevelBadge } from '@/components/LevelBadge'
import { RiskGauge } from '@/components/RiskGauge'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n'
import { formatPhoneDisplay } from '@/lib/phone'
import type { RiskLevel } from '@/lib/risk'
import { cn } from '@/lib/utils'

interface IncomingCallOverlayProps {
  open: boolean
  phone: string
  score: number
  level: RiskLevel
  onClose: () => void
  onReport?: () => void
  reported?: boolean
}

const TONE: Record<RiskLevel, { border: string; glow: string; text: string; badgeBg: string }> = {
  safe: { border: 'border-risk-safe/50', glow: 'rgba(47,212,122,0.35)', text: 'text-risk-safe', badgeBg: 'bg-risk-safe/15' },
  caution: {
    border: 'border-risk-caution/50',
    glow: 'rgba(246,198,68,0.35)',
    text: 'text-risk-caution',
    badgeBg: 'bg-risk-caution/15',
  },
  high: { border: 'border-risk-high/60', glow: 'rgba(255,90,79,0.4)', text: 'text-risk-high', badgeBg: 'bg-risk-high/15' },
  dangerous: {
    border: 'border-risk-dangerous/80',
    glow: 'rgba(179,18,43,0.55)',
    text: 'text-risk-dangerous-ink',
    badgeBg: 'bg-risk-dangerous/25',
  },
}

export function IncomingCallOverlay({ open, phone, score, level, onClose, onReport, reported = false }: IncomingCallOverlayProps) {
  const { t } = useI18n()
  const reduced = useReducedMotion()
  const rejectRef = useRef<HTMLButtonElement | null>(null)
  const tone = TONE[level]

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => rejectRef.current?.focus(), 80)
    return () => window.clearTimeout(timer)
  }, [open])

  const title = level === 'dangerous' ? t.incoming.titleDangerous : t.incoming.titleHigh
  const text = level === 'dangerous' ? t.incoming.textDangerous : t.incoming.textHigh

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="incoming-overlay"
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-background/85 p-3 backdrop-blur-xl sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.2 }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="incoming-call-title"
            aria-describedby="incoming-call-desc"
            onKeyDown={(event) => {
              if (event.key === 'Escape') onClose()
            }}
            initial={{ opacity: 0, y: 18, scale: reduced ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: reduced ? 1 : 0.97 }}
            transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'glass-card relative my-auto w-full max-w-md overflow-hidden rounded-[2rem] border p-5 sm:p-7',
              tone.border,
            )}
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-64"
              aria-hidden
              style={{
                background: `radial-gradient(ellipse 80% 70% at 50% 0%, ${tone.glow}, transparent 72%)`,
              }}
            />

            <div className="relative flex items-start justify-between gap-3">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]',
                  tone.border,
                  tone.badgeBg,
                  tone.text,
                )}
              >
                <ShieldAlert className="size-3.5" aria-hidden />
                {t.incoming.label}
              </span>
              <LevelBadge level={level} size="sm" />
            </div>

            <div className="relative mt-5 flex flex-col items-center text-center">
              <div className="relative grid size-20 place-items-center">
                <span className="animate-pulse-ring absolute inset-0 rounded-full border border-risk-high/50" aria-hidden />
                <span
                  className="animate-pulse-ring absolute inset-0 rounded-full border border-risk-high/40"
                  style={{ animationDelay: '0.6s' }}
                  aria-hidden
                />
                <span className={cn('relative grid size-16 place-items-center rounded-full border', tone.border, tone.badgeBg, tone.text)}>
                  <Phone className="size-7" aria-hidden />
                </span>
              </div>
              <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                {t.incoming.caller}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-foreground">
                {formatPhoneDisplay(phone)}
              </p>

              <div className="mt-4">
                <RiskGauge value={score} level={level} size={156} compact animated label={t.incoming.scoreLabel} />
              </div>

              <h2
                id="incoming-call-title"
                className={cn('mt-3 font-display text-2xl font-bold tracking-tight', tone.text)}
              >
                {title}
              </h2>
              <p id="incoming-call-desc" className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                {text}
              </p>
            </div>

            <div className={cn('relative mt-5 rounded-2xl border p-4', tone.border, tone.badgeBg)}>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {t.incoming.actionLabel}
              </p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-foreground">
                {t.incoming.actions[level]}
              </p>
            </div>

            <div className="relative mt-5 flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                ref={rejectRef}
                type="button"
                variant="outline"
                onClick={onClose}
                className="h-11 flex-1 gap-2 border-border bg-card/70 text-sm font-semibold text-foreground hover:bg-accent"
              >
                <PhoneOff className="size-4" aria-hidden />
                {t.incoming.reject}
              </Button>
              {onReport && (
                <Button
                  type="button"
                  disabled={reported}
                  onClick={onReport}
                  className={cn(
                    'h-11 flex-1 gap-2 border-0 text-sm font-semibold text-white',
                    level === 'dangerous'
                      ? 'bg-risk-dangerous hover:bg-risk-dangerous/85'
                      : 'bg-risk-high hover:bg-risk-high/85',
                  )}
                >
                  <ShieldAlert className="size-4" aria-hidden />
                  {reported ? t.check.reportedButton : t.incoming.reportBlock}
                </Button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
