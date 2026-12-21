'use client'

import { Check, Globe2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LANGUAGES, LANGUAGE_LABELS, LANGUAGE_SHORT, useI18n, type Language } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface LanguageSwitcherProps {
  className?: string
  align?: 'start' | 'end'
  compact?: boolean
}

export function LanguageSwitcher({ className, align = 'end', compact = false }: LanguageSwitcherProps) {
  const { lang, t, setLang } = useI18n()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t.nav.language}
        className={cn(
          'inline-flex h-9 items-center gap-2 rounded-full border border-border/80 bg-card/50 px-3 text-sm text-foreground transition-colors outline-none hover:border-primary/50 hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
          className,
        )}
      >
        <Globe2 className="size-4 text-primary" aria-hidden />
        {!compact && <span className="hidden sm:inline">{LANGUAGE_SHORT[lang]}</span>}
        <span className={cn('font-mono text-xs uppercase', compact ? 'inline' : 'sm:hidden')}>
          {LANGUAGE_SHORT[lang]}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-44 border border-border bg-popover/95 backdrop-blur-xl">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t.nav.language}</DropdownMenuLabel>
          {LANGUAGES.map((item: Language) => (
            <DropdownMenuItem
              key={item}
              onClick={() => setLang(item)}
              className="cursor-pointer gap-2 focus:bg-accent"
            >
              <span className="flex-1">{LANGUAGE_LABELS[item]}</span>
              {item === lang && <Check className="size-4 text-primary" aria-hidden />}
              <span className="sr-only">{item === lang ? ` (${t.common.selected})` : ''}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
