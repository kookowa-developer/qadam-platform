'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { AuthDialog, type AuthTab } from '@/components/auth/AuthDialog'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import Logo from '@/components/Logo'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/lib/auth/AuthProvider'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export function Navbar() {
  const { t } = useI18n()
  const { user } = useAuth()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogTab, setDialogTab] = useState<AuthTab>('login')

  const openDialog = (tab: AuthTab) => {
    setDialogTab(tab)
    setDialogOpen(true)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="QADAM"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo size={32} />
        </Link>

        <nav aria-label={t.nav.primaryLabel} className="hidden items-center gap-1 md:flex">
          <a
            href="#how"
            className="rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t.landing.how.title}
          </a>
          <a
            href="#privacy"
            className="rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t.nav.privacy}
          </a>
          <a
            href="#demo"
            className="rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t.nav.demo}
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          {user ? (
            <Link
              href="/app"
              className={cn(buttonVariants({ size: 'sm' }), 'h-9 gap-1.5 px-3.5 text-sm font-semibold')}
            >
              <ShieldCheck className="size-4" aria-hidden />
              {t.nav.openApp}
            </Link>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="hidden h-9 px-3 text-sm text-muted-foreground hover:text-foreground sm:inline-flex"
                onClick={() => openDialog('login')}
              >
                {t.nav.login}
              </Button>
              <Button
                size="sm"
                className="h-9 px-3.5 text-sm font-semibold"
                onClick={() => openDialog('register')}
              >
                {t.nav.register}
              </Button>
            </>
          )}
        </div>
      </div>

      <AuthDialog open={dialogOpen} onOpenChange={setDialogOpen} defaultTab={dialogTab} />
    </header>
  )
}
