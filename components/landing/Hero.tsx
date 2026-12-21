'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Gauge, Languages, PlayCircle, Sparkles, VolumeX } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { PhoneMockup } from './PhoneMockup'

export function Hero() {
  const { t } = useI18n()
  const reduced = useReducedMotion()

  const reveal = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 22 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] as const },
        }

  const trustItems = [
    { icon: VolumeX, label: t.landing.hero.trustAudio },
    { icon: Gauge, label: t.landing.hero.trustSpeed },
    { icon: Languages, label: t.landing.hero.trustLangs },
  ]

  return (
    <section className="relative overflow-hidden pb-16 pt-10 sm:pt-16 lg:pb-24 lg:pt-20">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:px-8">
        <div className="text-center lg:text-left">
          <motion.div {...reveal(0)}>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" aria-hidden />
              {t.landing.hero.badge}
            </span>
          </motion.div>

          <motion.h1
            {...reveal(0.08)}
            className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight text-balance text-foreground sm:text-5xl xl:text-[4rem]"
          >
            {t.landing.hero.titleLead}{' '}
            <span className="block bg-gradient-to-r from-cyan via-primary to-primary bg-clip-text text-transparent">
              {t.landing.hero.titleAccent}
            </span>
          </motion.h1>

          <motion.p
            {...reveal(0.16)}
            className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg lg:mx-0"
          >
            {t.landing.hero.subtitle}
          </motion.p>

          <motion.div
            {...reveal(0.24)}
            className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start"
          >
            <Link
              href="/register"
              className={cn(buttonVariants(), 'h-12 gap-2 px-6 text-base font-semibold glow-ring')}
            >
              {t.landing.hero.ctaStart}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <a
              href="#demo"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-12 gap-2 border-primary/30 bg-card/40 px-6 text-base font-medium text-foreground hover:bg-accent',
              )}
            >
              <PlayCircle className="size-5 text-primary" aria-hidden />
              {t.landing.hero.ctaDemo}
            </a>
          </motion.div>

          <motion.ul
            {...reveal(0.32)}
            className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground sm:text-sm lg:justify-start"
          >
            {trustItems.map((item) => (
              <li key={item.label} className="inline-flex items-center gap-1.5">
                <item.icon className="size-4 text-cyan" aria-hidden />
                {item.label}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          {...(reduced
            ? {}
            : {
                initial: { opacity: 0, scale: 0.94, y: 18 },
                animate: { opacity: 1, scale: 1, y: 0 },
                transition: { duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] as const },
              })}
          className="relative"
        >
          <PhoneMockup />
        </motion.div>
      </div>
    </section>
  )
}
