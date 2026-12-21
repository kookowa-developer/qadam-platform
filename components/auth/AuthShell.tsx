'use client'

import { useEffect, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Cpu, LockKeyhole, ShieldCheck, VolumeX } from 'lucide-react'
import { Backdrop } from '@/components/Backdrop'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import Logo, { LogoMark } from '@/components/Logo'
import { useAuth } from '@/lib/auth/AuthProvider'
import { useI18n } from '@/lib/i18n'

interface AuthShellProps {
  mode: 'login' | 'register'
  children: ReactNode
}

const HIGHLIGHT_ICONS = [ShieldCheck, VolumeX, Cpu]

export function AuthShell({ mode, children }: AuthShellProps) {
  const { t } = useI18n()
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) router.replace('/app')
  }, [loading, user, router])

  const title = mode === 'login' ? t.auth.titleLogin : t.auth.titleRegister
  const subtitle = mode === 'login' ? t.auth.subtitleLogin : t.auth.subtitleRegister
  const highlights = [
    { title: t.landing.privacy.badges[0].title, text: t.landing.privacy.badges[0].text },
    { title: t.landing.privacy.badges[1].title, text: t.landing.privacy.badges[1].text },
    { title: t.landing.privacy.badges[2].title, text: t.landing.privacy.badges[2].text },
  ]

  return (
    <div className="relative min-h-screen">
      <Backdrop variant="page" />
      <header className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="QADAM"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo size={32} />
        </Link>
        <LanguageSwitcher />
      </header>

      <main className="mx-auto grid max-w-7xl items-stretch gap-8 px-4 pb-16 pt-4 sm:px-6 lg:grid-cols-2 lg:px-8 lg:pt-8">
        <section className="glass-card relative hidden overflow-hidden rounded-[2rem] p-9 lg:flex lg:flex-col lg:justify-between">
          <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
          <div
            className="animate-drift absolute -right-24 -top-24 size-[420px] rounded-full blur-3xl"
            aria-hidden
            style={{
              background:
                'radial-gradient(closest-side, rgba(43,143,230,0.35), rgba(34,211,238,0.12) 55%, transparent 80%)',
            }}
          />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary">
              <LockKeyhole className="size-3.5" aria-hidden />
              {t.landing.privacy.eyebrow}
            </span>
            <h1 className="mt-5 max-w-md font-display text-4xl font-bold leading-tight tracking-tight text-balance text-foreground">
              {t.landing.privacy.title}
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
              {t.landing.privacy.subtitle}
            </p>
          </div>

          <div className="relative mt-10 flex items-end justify-between gap-6">
            <ul className="max-w-sm space-y-3">
              {highlights.map((item, index) => {
                const Icon = HIGHLIGHT_ICONS[index] ?? ShieldCheck
                return (
                  <li key={item.title} className="glass-soft flex items-start gap-3 rounded-2xl p-3.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.text}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className="relative hidden shrink-0 xl:block" aria-hidden>
              <span className="absolute inset-0 m-auto size-36 rounded-full border border-primary/25" />
              <span className="animate-pulse-ring absolute inset-0 m-auto size-36 rounded-full border border-primary/40" />
              <div className="relative grid size-36 place-items-center">
                <LogoMark size={92} />
              </div>
            </div>
          </div>
        </section>

        <section className="glass-card gradient-border mx-auto w-full max-w-md self-center rounded-[2rem] p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">{title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </section>
      </main>
    </div>
  )
}
