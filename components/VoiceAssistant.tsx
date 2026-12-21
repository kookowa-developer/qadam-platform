'use client'

import { useCallback, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { HelpCircle, Loader2, Mic, MicOff, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useVoiceControl } from '@/hooks/useVoiceControl'
import { useAuth } from '@/lib/auth/AuthProvider'
import { SPEECH_LANGS, useI18n } from '@/lib/i18n'
import { useSettings } from '@/lib/settings'
import { dispatchVoiceCommand } from '@/lib/voiceEvents'
import { parseVoiceCommand, type NavTarget, type VoiceCommand } from '@/lib/voiceCommands'
import { cn } from '@/lib/utils'

const ROUTES: Record<NavTarget, string> = {
  home: '/',
  dashboard: '/app',
  check: '/app/check',
  history: '/app/history',
  database: '/app/database',
  settings: '/app/settings',
}

export function VoiceAssistant() {
  const { lang, t, setLang, format } = useI18n()
  const { user, logout } = useAuth()
  const { voiceEnabled } = useSettings()
  const router = useRouter()
  const pathname = usePathname()
  const reduced = useReducedMotion()
  const [helpOpen, setHelpOpen] = useState(false)

  const executeCommand = useCallback(
    async (command: VoiceCommand) => {
      switch (command.type) {
        case 'navigate':
          router.push(ROUTES[command.target])
          break
        case 'login':
          if (user) toast.info(t.voice.alreadyLoggedIn)
          else router.push('/login')
          break
        case 'register':
          if (user) toast.info(t.voice.alreadyLoggedIn)
          else router.push('/register')
          break
        case 'logout':
          if (!user) {
            toast.info(t.voice.notLoggedIn)
            break
          }
          await logout()
          toast.success(t.voice.loggedOut)
          router.push('/')
          break
        case 'scroll': {
          const prefersReduced =
            typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
          window.scrollBy({
            top: (command.direction === 'up' ? -1 : 1) * Math.round(window.innerHeight * 0.8),
            behavior: prefersReduced ? 'auto' : 'smooth',
          })
          break
        }
        case 'video':
          if (pathname === '/') dispatchVoiceCommand(command)
          else toast.info(t.voice.noVideo)
          break
        case 'checkNumber':
          if (!user) {
            toast.info(t.voice.notLoggedIn)
            router.push('/login')
            break
          }
          router.push(`/app/check?number=${encodeURIComponent(command.phone)}`)
          break
        case 'analysis':
          if (command.action === 'stop') {
            dispatchVoiceCommand(command)
            break
          }
          if (!user) {
            toast.info(t.voice.notLoggedIn)
            router.push('/login')
            break
          }
          if (pathname.startsWith('/app/live')) dispatchVoiceCommand(command)
          else router.push('/app/live?autostart=1')
          break
        case 'language':
          setLang(command.lang)
          break
        case 'help':
          setHelpOpen(true)
          break
      }
    },
    [logout, pathname, router, setLang, t, user],
  )

  const handleCommand = useCallback(
    (text: string) => {
      const command = parseVoiceCommand(text)
      if (!command) {
        toast.error(t.voice.unrecognized)
        return
      }
      toast.success(format(t.voice.recognized, { text }))
      void executeCommand(command)
    },
    [executeCommand, format, t],
  )

  const { checked, state, transcript, toggle } = useVoiceControl({
    lang: SPEECH_LANGS[lang],
    mode: 'command',
    onCommand: handleCommand,
    onError: (code) => toast.error(t.voice.errors[code]),
  })

  if (!voiceEnabled) return null

  const unsupported = checked && state === 'unsupported'
  const micLabel =
    state === 'listening'
      ? t.voice.micAriaListening
      : state === 'processing'
        ? t.voice.micAriaProcessing
        : unsupported
          ? t.voice.micAriaUnsupported
          : t.voice.micAria

  const showBubble = state === 'listening' || (state === 'processing' && transcript.length > 0)

  return (
    <>
      <div
        className={cn(
          'fixed right-4 z-[70] flex flex-col items-end gap-2.5 sm:right-6',
          pathname.startsWith('/app') ? 'bottom-24 lg:bottom-6' : 'bottom-5 sm:bottom-6',
        )}
      >
        <AnimatePresence>
          {showBubble && (
            <motion.div
              key="voice-bubble"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: reduced ? 0 : 0.18 }}
              className="glass-card w-60 max-w-[calc(100vw-2rem)] rounded-2xl px-4 py-3 sm:w-72"
              role="status"
              aria-live="polite"
            >
              <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
                <span className="relative flex size-2">
                  {state === 'listening' && (
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
                  )}
                  <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
                {state === 'listening' ? t.voice.states.listening : t.voice.states.processing}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                {transcript || t.voice.listeningHint}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label={t.voice.help.title}
            className="glass-soft grid size-10 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:border-primary/50 hover:text-primary focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <HelpCircle className="size-4" aria-hidden />
          </button>

          <button
            type="button"
            onClick={toggle}
            aria-label={micLabel}
            aria-pressed={state === 'listening'}
            className={cn(
              'relative grid size-14 place-items-center rounded-full border transition-all outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
              state === 'listening'
                ? 'border-primary bg-primary text-primary-foreground shadow-[0_0_38px_rgba(43,143,230,0.6)]'
                : unsupported
                  ? 'glass-card text-muted-foreground'
                  : 'glass-card text-primary hover:border-primary/60 hover:shadow-[0_0_34px_rgba(43,143,230,0.45)]',
            )}
          >
            {(state === 'listening' || state === 'processing') && !reduced && (
              <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-primary/30" aria-hidden />
            )}
            {state === 'processing' ? (
              <Loader2 className="size-6 animate-spin" aria-hidden />
            ) : unsupported ? (
              <MicOff className="size-5" aria-hidden />
            ) : (
              <Mic className="size-6" aria-hidden />
            )}
          </button>
        </div>
      </div>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto border border-border bg-popover/95 p-5 backdrop-blur-xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg">
              <Mic className="size-5 text-primary" aria-hidden />
              {t.voice.help.title}
            </DialogTitle>
            <DialogDescription>{t.voice.help.description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {t.voice.help.groups.map((group) => (
              <div key={group.title}>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {group.title}
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {group.examples.map((example) => (
                    <li
                      key={example}
                      className="rounded-lg border border-border bg-muted/60 px-2.5 py-1 font-mono text-xs text-foreground"
                    >
                      {example}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/10 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            {t.voice.help.note}
          </p>

          <Button
            type="button"
            variant="outline"
            className="h-9 w-full"
            onClick={() => setHelpOpen(false)}
          >
            {t.common.close}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  )
}
