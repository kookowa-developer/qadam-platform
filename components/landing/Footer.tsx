'use client'

import Link from 'next/link'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import Logo from '@/components/Logo'
import { useI18n } from '@/lib/i18n'

const LINK_CLASS =
  'rounded text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function Footer() {
  const { t, format } = useI18n()
  const year = new Date().getFullYear()

  return (
    <footer className="relative border-t border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo size={34} />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              {t.landing.footer.tagline}
            </p>
            <div className="mt-5">
              <LanguageSwitcher align="start" />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {t.landing.footer.productTitle}
            </h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <a href="#how" className={LINK_CLASS}>
                  {t.landing.how.title}
                </a>
              </li>
              <li>
                <a href="#privacy" className={LINK_CLASS}>
                  {t.nav.privacy}
                </a>
              </li>
              <li>
                <a href="#demo" className={LINK_CLASS}>
                  {t.nav.demo}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {t.shell.account}
            </h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link href="/login" className={LINK_CLASS}>
                  {t.nav.login}
                </Link>
              </li>
              <li>
                <Link href="/register" className={LINK_CLASS}>
                  {t.nav.register}
                </Link>
              </li>
              <li>
                <Link href="/app" className={LINK_CLASS}>
                  {t.nav.openApp}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border/60 pt-6 pb-16 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:pr-24 sm:pb-0">
          <p className="max-w-3xl">{t.landing.footer.note}</p>
          <p className="shrink-0 font-mono">{format(t.landing.footer.rights, { year })}</p>
        </div>
      </div>
    </footer>
  )
}
