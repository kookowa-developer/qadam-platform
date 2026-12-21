'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Loader2, PlayCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth/AuthProvider'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { VideoPlayer } from './VideoPlayer'

export function DemoSection() {
  const { t } = useI18n()
  const { user, demoLogin } = useAuth()
  const router = useRouter()
  const [activeStep, setActiveStep] = useState(0)
  const [starting, setStarting] = useState(false)

  const tryDemo = async () => {
    setStarting(true)
    try {
      if (!user) {
        await demoLogin()
        toast.success(t.auth.demoWelcome)
      }
      router.push('/app/check?demo=1')
    } catch {
      toast.error(t.common.errorGeneric)
      setStarting(false)
    }
  }

  return (
    <section id="demo" className="relative scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-display text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl">
            {t.landing.demo.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">{t.landing.demo.subtitle}</p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-8">
          <VideoPlayer />

          <aside className="glass-card gradient-border rounded-3xl p-5 sm:p-6 lg:sticky lg:top-24">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <PlayCircle className="size-5 text-primary" aria-hidden />
              {t.landing.demo.guideTitle}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t.landing.demo.guideHint}</p>

            <ol className="mt-4 space-y-2">
              {t.landing.demo.steps.map((step, index) => {
                const active = activeStep === index
                return (
                  <li key={step}>
                    <button
                      type="button"
                      onClick={() => setActiveStep(index)}
                      aria-current={active ? 'step' : undefined}
                      className={cn(
                        'group flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
                        active
                          ? 'border-primary/60 bg-primary/10 text-foreground shadow-[0_0_28px_-12px_rgba(43,143,230,0.8)]'
                          : 'border-border/70 bg-card/30 text-muted-foreground hover:border-primary/40 hover:text-foreground',
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-7 shrink-0 place-items-center rounded-full border font-mono text-xs transition-colors',
                          active
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border text-muted-foreground',
                        )}
                        aria-hidden
                      >
                        {index + 1}
                      </span>
                      <span className="flex-1 text-sm font-medium leading-snug">{step}</span>
                      <ArrowRight
                        className={cn(
                          'size-4 shrink-0 transition-all',
                          active ? 'translate-x-0 text-primary opacity-100' : '-translate-x-1 opacity-0',
                        )}
                        aria-hidden
                      />
                    </button>
                  </li>
                )
              })}
            </ol>

            <Button
              type="button"
              className="mt-5 h-11 w-full text-sm font-semibold"
              disabled={starting}
              onClick={tryDemo}
            >
              {starting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <PlayCircle className="size-4" aria-hidden />}
              {t.landing.demo.cta}
            </Button>
          </aside>
        </div>
      </div>
    </section>
  )
}
