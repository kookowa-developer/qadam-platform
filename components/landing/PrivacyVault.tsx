'use client'

import { motion, useReducedMotion } from 'framer-motion'
import {
  Cloud,
  Cpu,
  FileText,
  LockKeyhole,
  Scale,
  ServerOff,
  ShieldCheck,
  ShieldX,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { LogoMark } from '@/components/Logo'
import { useI18n } from '@/lib/i18n'

const BADGE_ICONS = [Cpu, VolumeX, ServerOff, Scale]
const BADGE_TONES = [
  'border-primary/30 bg-primary/12 text-primary',
  'border-cyan/30 bg-cyan/10 text-cyan',
  'border-primary/30 bg-primary/12 text-primary',
  'border-risk-safe/30 bg-risk-safe/10 text-risk-safe',
]

export function PrivacyVault() {
  const { t } = useI18n()
  const reduced = useReducedMotion()
  const privacy = t.landing.privacy

  return (
    <section id="privacy" className="relative scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-risk-safe/30 bg-risk-safe/10 px-3.5 py-1.5 text-xs font-medium text-risk-safe">
              <ShieldCheck className="size-3.5" aria-hidden />
              {privacy.eyebrow}
            </span>
            <h2 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-balance text-foreground sm:text-4xl xl:text-[2.75rem]">
              {privacy.title}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {privacy.subtitle}
            </p>

            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {privacy.badges.map((badge, index) => {
                const Icon = BADGE_ICONS[index] ?? ShieldCheck
                return (
                  <motion.li
                    key={badge.title}
                    initial={reduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.5, delay: index * 0.07 }}
                    className="glass-soft flex gap-3 rounded-2xl p-4"
                  >
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-xl border ${BADGE_TONES[index] ?? BADGE_TONES[0]}`}
                    >
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-semibold leading-snug text-foreground">{badge.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{badge.text}</p>
                    </div>
                  </motion.li>
                )
              })}
            </ul>

            <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
              {privacy.footnote}
            </p>
          </div>

          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="glass-card gradient-border rounded-[2rem] p-4 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <LockKeyhole className="size-4 text-primary" aria-hidden />
                <span className="font-display text-sm font-semibold tracking-wide text-foreground">
                  {privacy.vaultTitle}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan">
                <span className="size-1.5 rounded-full bg-cyan" aria-hidden />
                on-device
              </span>
            </div>

            <div className="relative mt-4 flex h-60 items-center justify-center overflow-hidden rounded-2xl border border-border bg-background/50">
              <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
              <span className="absolute left-3 top-3 rounded-full border border-border bg-background/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground backdrop-blur">
                {privacy.deviceLabel}
              </span>
              <div className="relative grid place-items-center">
                <span
                  className="absolute size-[218px] rounded-full border border-dashed border-primary/25 motion-safe:animate-[spin_28s_linear_infinite]"
                  aria-hidden
                />
                <span className="absolute size-[168px] rounded-full border border-primary/20" aria-hidden />
                <span className="animate-pulse-ring absolute size-[148px] rounded-full border border-primary/45" aria-hidden />
                <span className="absolute size-[104px] rounded-full bg-primary/20 blur-2xl" aria-hidden />
                <div className="glass-card relative grid size-28 place-items-center rounded-full">
                  <LogoMark size={58} />
                  <span className="absolute -bottom-1.5 grid size-8 place-items-center rounded-full border border-primary/45 bg-background text-primary">
                    <LockKeyhole className="size-4" aria-hidden />
                  </span>
                </div>
              </div>
              <span className="absolute bottom-3 left-3 right-3 flex justify-center">
                <span className="rounded-full border border-border bg-background/85 px-3 py-1 text-[11px] text-muted-foreground backdrop-blur">
                  {privacy.classifierLabel}
                </span>
              </span>
            </div>

            <div className="mt-4 rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-card text-cyan">
                  <Volume2 className="size-4" aria-hidden />
                </span>
                <span className="shrink-0 text-xs font-medium text-foreground">{privacy.audioLabel}</span>
                <div className="relative mx-1 h-1 min-w-0 flex-1 overflow-hidden" aria-hidden>
                  <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-primary/50" />
                  <span
                    className="animate-flow absolute inset-0"
                    style={{
                      background:
                        'repeating-linear-gradient(90deg, transparent 0 8px, var(--cyan) 8px 14px)',
                      maskImage: 'linear-gradient(90deg, transparent, black 18%, black 82%, transparent)',
                      WebkitMaskImage: 'linear-gradient(90deg, transparent, black 18%, black 82%, transparent)',
                    }}
                  />
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-risk-high/45 bg-risk-high/10 px-2.5 py-1 text-[11px] font-semibold text-risk-high">
                  <ShieldX className="size-3.5" aria-hidden />
                  {privacy.blockedLabel}
                </span>
              </div>
              <p className="mt-2.5 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {privacy.boundaryCaption}
              </p>
            </div>

            <div className="relative my-5 flex items-center gap-3" aria-hidden>
              <span className="flex-1 border-t border-dashed border-primary/50" />
              <span className="rounded-full border border-primary/40 bg-card px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                {privacy.boundaryLabel}
              </span>
              <span className="flex-1 border-t border-dashed border-primary/50" />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl border border-border bg-card text-muted-foreground">
                  <Cloud className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-medium text-foreground">{privacy.cloudLabel}</p>
                  <p className="text-[11px] text-muted-foreground">{privacy.onlyIfEnabled}</p>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
                <FileText className="size-3.5 shrink-0 text-primary" aria-hidden />
                {privacy.textLabel}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
