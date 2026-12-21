'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { BrainCircuit, Gauge, PhoneCall } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { LEVEL_RANGES, RISK_LEVELS, type RiskLevel } from '@/lib/risk'
import { cn } from '@/lib/utils'

const STEP_ICONS = [PhoneCall, BrainCircuit, Gauge]

const LEVEL_STYLES: Record<RiskLevel, { text: string; border: string; bg: string; bar: string }> = {
  safe: { text: 'text-risk-safe', border: 'border-risk-safe/35', bg: 'bg-risk-safe/10', bar: 'bg-risk-safe' },
  caution: {
    text: 'text-risk-caution',
    border: 'border-risk-caution/35',
    bg: 'bg-risk-caution/10',
    bar: 'bg-risk-caution',
  },
  high: { text: 'text-risk-high', border: 'border-risk-high/35', bg: 'bg-risk-high/10', bar: 'bg-risk-high' },
  dangerous: {
    text: 'text-risk-dangerous-ink',
    border: 'border-risk-dangerous/60',
    bg: 'bg-risk-dangerous/20',
    bar: 'bg-risk-dangerous',
  },
}

export function HowItWorks() {
  const { t } = useI18n()
  const reduced = useReducedMotion()

  return (
    <section id="how" className="relative scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl">
            {t.landing.how.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">{t.landing.how.subtitle}</p>
        </div>

        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {t.landing.how.steps.map((step, index) => {
            const Icon = STEP_ICONS[index] ?? PhoneCall
            return (
              <motion.li
                key={step.title}
                initial={reduced ? false : { opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="glass-card gradient-border relative rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1 sm:p-7"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="grid size-12 place-items-center rounded-2xl border border-primary/30 bg-primary/12 text-primary">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span className="font-mono text-xs tracking-[0.2em] text-muted-foreground" aria-hidden>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-foreground">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </motion.li>
            )
          })}
        </ol>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="glass-soft mt-6 rounded-3xl p-5 sm:p-6"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {t.landing.how.legendTitle}
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {RISK_LEVELS.map((level) => {
              const styles = LEVEL_STYLES[level]
              return (
                <li key={level} className={cn('rounded-2xl border px-4 py-3', styles.border, styles.bg)}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('inline-flex items-center gap-2 text-sm font-semibold', styles.text)}>
                      <span className={cn('h-4 w-1.5 rounded-full', styles.bar)} aria-hidden />
                      {t.levels[level]}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{LEVEL_RANGES[level]}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t.levelHints[level]}</p>
                </li>
              )
            })}
          </ul>
        </motion.div>
      </div>
    </section>
  )
}
