'use client'

import { useEffect, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  AudioLines,
  Database,
  History,
  LayoutDashboard,
  LogOut,
  ScanSearch,
  Settings,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Backdrop } from '@/components/Backdrop'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import Logo, { LogoMark } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import type { Dictionary } from '@/lib/i18n/uz'
import { useI18n } from '@/lib/i18n'
import { useAuth } from '@/lib/auth/AuthProvider'
import { cn } from '@/lib/utils'

interface NavItem {
  href: string
  labelKey: keyof Dictionary['nav']
  icon: LucideIcon
  exact?: boolean
  adminOnly?: boolean
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: '/app', labelKey: 'dashboard', icon: LayoutDashboard, exact: true },
  { href: '/app/check', labelKey: 'check', icon: ScanSearch },
  { href: '/app/live', labelKey: 'live', icon: AudioLines },
  { href: '/app/history', labelKey: 'history', icon: History },
  { href: '/app/database', labelKey: 'database', icon: Database },
  { href: '/app/admin', labelKey: 'admin', icon: ShieldAlert, adminOnly: true },
  { href: '/app/settings', labelKey: 'settings', icon: Settings },
]

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'Q'
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="relative grid min-h-screen place-items-center">
      <Backdrop variant="app" />
      <div className="flex flex-col items-center gap-4" role="status" aria-live="polite">
        <div className="relative grid place-items-center">
          <span className="animate-pulse-ring absolute size-24 rounded-full border border-primary/40" aria-hidden />
          <span className="glass-card grid size-20 place-items-center rounded-full">
            <LogoMark size={46} />
          </span>
        </div>
        <Logo size={30} glow={false} />
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login')
    }
  }, [loading, user, router])

  if (loading || !user) {
    return <LoadingScreen label={t.shell.loading} />
  }

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || user.role === 'admin')
  const activeItem = visibleNav.find((item) => isActive(pathname, item))

  const handleLogout = async () => {
    await logout()
    toast.success(t.auth.loggedOut)
    router.replace('/')
  }

  return (
    <div className="relative min-h-screen">
      <Backdrop variant="app" />

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar/85 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-5">
          <Link
            href="/app"
            aria-label="QADAM"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Logo size={30} />
          </Link>
        </div>

        <nav aria-label={t.shell.sidebarLabel} className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNav.map((item) => {
            const active = isActive(pathname, item)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-primary/12 text-foreground shadow-[inset_0_0_0_1px_rgba(43,143,230,0.35)]'
                    : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                )}
              >
                {active && (
                  <span
                    className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary shadow-[0_0_12px_rgba(43,143,230,0.9)]"
                    aria-hidden
                  />
                )}
                <item.icon className={cn('size-[18px] shrink-0', active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')} aria-hidden />
                <span className="truncate">{t.nav[item.labelKey]}</span>
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 rounded-xl bg-card/60 p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-primary/35 bg-primary/15 font-display text-sm font-bold text-primary">
              {initials(user.fullName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{user.fullName}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user.role === 'admin' ? t.shell.roleAdmin : t.shell.roleUser}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleLogout}
              aria-label={t.shell.logout}
              title={t.shell.logout}
              className="text-muted-foreground hover:text-destructive"
            >
              <LogOut className="size-4" aria-hidden />
            </Button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border/60 bg-background/70 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/app"
              aria-label="QADAM"
              className="rounded-lg lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LogoMark size={30} />
            </Link>
            <p className="truncate font-display text-sm font-semibold text-foreground sm:text-base">
              {activeItem ? t.nav[activeItem.labelKey] : 'QADAM'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleLogout}
              aria-label={t.shell.logout}
              title={t.shell.logout}
              className="text-muted-foreground hover:text-destructive lg:hidden"
            >
              <LogOut className="size-4" aria-hidden />
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pb-12">{children}</main>

        <nav
          aria-label={t.shell.mobileLabel}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/90 backdrop-blur-xl lg:hidden"
        >
          <div className="grid auto-cols-fr grid-flow-col items-center overflow-x-auto px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5">
            {visibleNav.map((item) => {
              const active = isActive(pathname, item)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-w-[3.5rem] flex-col items-center gap-1 rounded-xl px-1.5 py-1.5 text-[10px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <item.icon className="size-5" aria-hidden />
                  <span className="w-full truncate text-center">{t.nav[item.labelKey]}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
