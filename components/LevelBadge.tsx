'use client'

import { useI18n } from '@/lib/i18n'
import type { RiskLevel } from '@/lib/risk'
import { cn } from '@/lib/utils'

const LEVEL_CLASSES: Record<RiskLevel, string> = {
  safe: 'border-risk-safe/45 bg-risk-safe/10 text-risk-safe',
  caution: 'border-risk-caution/45 bg-risk-caution/10 text-risk-caution',
  high: 'border-risk-high/45 bg-risk-high/10 text-risk-high',
  dangerous: 'border-risk-dangerous bg-risk-dangerous text-white shadow-[0_0_22px_rgba(179,18,43,0.45)]',
}

const DOT_CLASSES: Record<RiskLevel, string> = {
  safe: 'bg-risk-safe',
  caution: 'bg-risk-caution',
  high: 'bg-risk-high',
  dangerous: 'bg-risk-dangerous',
}

interface LevelBadgeProps {
  level: RiskLevel
  className?: string
  size?: 'sm' | 'md'
  withDot?: boolean
}

export function LevelBadge({ level, className, size = 'md', withDot = true }: LevelBadgeProps) {
  const { t } = useI18n()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        LEVEL_CLASSES[level],
        className,
      )}
    >
      {withDot && <span className={cn('size-1.5 rounded-full', DOT_CLASSES[level])} aria-hidden />}
      {t.levels[level]}
    </span>
  )
}

export function LevelDot({ level, className }: { level: RiskLevel; className?: string }) {
  return <span className={cn('inline-block size-2 rounded-full', DOT_CLASSES[level], className)} aria-hidden />
}
