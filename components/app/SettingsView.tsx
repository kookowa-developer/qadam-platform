'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, DatabaseZap, Languages, Lock, Server, ShieldCheck, Trash2, Volume2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/lib/auth/AuthProvider'
import { clearAppStorage } from '@/lib/data/storage'
import { LANGUAGES, LANGUAGE_LABELS, useI18n, type Language } from '@/lib/i18n'
import { resetSettings, updateSettings, useSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'

function isSpeechSupported(): boolean {
  if (typeof window === 'undefined') return true
  const scope = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }
  return Boolean(scope.SpeechRecognition || scope.webkitSpeechRecognition)
}

export function SettingsView() {
  const { t, lang, setLang } = useI18n()
  const { logout } = useAuth()
  const settings = useSettings()
  const router = useRouter()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [wiping, setWiping] = useState(false)
  const [speechSupported, setSpeechSupported] = useState(true)

  useEffect(() => {
    setSpeechSupported(isSpeechSupported())
  }, [])

  const handleWipe = async () => {
    setWiping(true)
    try {
      await logout()
      clearAppStorage()
      resetSettings()
      setLang('uz')
      setConfirmOpen(false)
      toast.success(t.settings.danger.wiped)
      router.replace('/')
    } catch {
      toast.error(t.common.errorGeneric)
      setWiping(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t.settings.title}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.settings.subtitle}</p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="glass-card rounded-3xl p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <Languages className="size-5 text-primary" aria-hidden />
            {t.settings.language.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.settings.language.text}</p>
          <div role="radiogroup" aria-label={t.settings.language.title} className="mt-4 grid gap-2 sm:grid-cols-3">
            {LANGUAGES.map((item: Language) => {
              const active = item === lang
              return (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setLang(item)}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    active
                      ? 'border-primary/60 bg-primary/12 text-foreground shadow-[0_0_26px_-12px_rgba(43,143,230,0.9)]'
                      : 'border-border/70 bg-card/40 text-muted-foreground hover:border-primary/40 hover:text-foreground',
                  )}
                >
                  {LANGUAGE_LABELS[item]}
                  <span
                    className={cn(
                      'grid size-4 place-items-center rounded-full border',
                      active ? 'border-primary bg-primary' : 'border-muted-foreground/50',
                    )}
                    aria-hidden
                  >
                    {active && <span className="size-1.5 rounded-full bg-primary-foreground" />}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="glass-card rounded-3xl p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <Lock className="size-5 text-primary" aria-hidden />
            {t.settings.privacy.title}
          </h2>
          <ul className="mt-4 space-y-3">
            {t.settings.privacy.points.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-risk-safe" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
            {t.settings.demoNote}
          </p>
        </section>
      </div>

      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="divide-y divide-border/70">
          <div className="flex items-start justify-between gap-4 pb-5">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <Volume2 className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{t.settings.voice.title}</p>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">{t.settings.voice.text}</p>
                {!speechSupported && (
                  <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-risk-caution">{t.settings.voice.unsupported}</p>
                )}
              </div>
            </div>
            <Switch
              checked={settings.voiceEnabled}
              onCheckedChange={(checked) => updateSettings({ voiceEnabled: checked })}
              aria-label={t.settings.voice.title}
            />
          </div>

          <div className="flex items-start justify-between gap-4 py-5">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-cyan/30 bg-cyan/10 text-cyan">
                <Server className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{t.settings.server.title}</p>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">{t.settings.server.text}</p>
              </div>
            </div>
            <Switch
              checked={settings.serverAnalysis}
              onCheckedChange={(checked) => updateSettings({ serverAnalysis: checked })}
              aria-label={t.settings.server.title}
            />
          </div>

          <div className="flex items-start justify-between gap-4 pt-5">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-risk-caution/30 bg-risk-caution/10 text-risk-caution">
                <Bell className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{t.settings.notifications.title}</p>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
                  {t.settings.notifications.text}
                </p>
              </div>
            </div>
            <Switch
              checked={settings.notifications}
              onCheckedChange={(checked) => updateSettings({ notifications: checked })}
              aria-label={t.settings.notifications.title}
            />
          </div>
        </div>
      </section>

      <section className="glass-card rounded-3xl border-destructive/30 p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
          <DatabaseZap className="size-5 text-destructive" aria-hidden />
          {t.settings.danger.title}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{t.settings.danger.text}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setConfirmOpen(true)}
          className="mt-4 h-10 gap-2 border-destructive/45 bg-destructive/10 text-sm font-semibold text-foreground hover:bg-destructive/20"
        >
          <Trash2 className="size-4 text-destructive" aria-hidden />
          {t.settings.danger.button}
        </Button>
      </section>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="border border-destructive/40 bg-popover/95 backdrop-blur-xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">{t.settings.danger.confirmTitle}</DialogTitle>
            <DialogDescription>{t.settings.danger.confirmText}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" className="h-9" onClick={() => setConfirmOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              disabled={wiping}
              onClick={handleWipe}
              className="h-9 gap-2 bg-destructive text-white hover:bg-destructive/85"
            >
              {wiping ? (
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
              ) : (
                <Trash2 className="size-4" aria-hidden />
              )}
              {t.settings.danger.confirmButton}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
