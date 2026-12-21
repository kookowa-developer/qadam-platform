'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { LEVEL_COLORS, clampScore, type RiskLevel } from '@/lib/risk'
import { cn } from '@/lib/utils'

function useAnimatedScore(target: number, enabled: boolean): number {
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(enabled && !reduced ? 0 : target)

  useEffect(() => {
    if (!enabled || reduced) {
      setDisplay(target)
      return
    }
    let frame = 0
    let startTime: number | null = null
    const duration = 900
    const tick = (time: number) => {
      if (startTime === null) startTime = time
      const progress = Math.min(1, (time - startTime) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(target * eased))
      if (progress < 1) frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [target, enabled, reduced])

  return reduced ? target : display
}

interface RiskGaugeProps {
  value: number
  level: RiskLevel
  size?: number
  label?: string
  /** Count up from zero and animate the arc. */
  animated?: boolean
  className?: string
  compact?: boolean
}

export function RiskGauge({ value, level, size = 220, label, animated = true, className, compact = false }: RiskGaugeProps) {
  const reduced = useReducedMotion()
  const score = clampScore(value)
  const display = useAnimatedScore(score, animated)
  const color = LEVEL_COLORS[level]
  const arcLength = score * 0.75
  const ariaLabel = `${label ?? 'Risk'}: ${score} / 100`

  return (
    <div
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel}
    >
      <svg viewBox="0 0 200 200" className="size-full" aria-hidden focusable="false">
        <circle
          cx="100"
          cy="100"
          r="76"
          fill="none"
          stroke="var(--border)"
          strokeWidth="11"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="75 100"
          transform="rotate(135 100 100)"
        />
        <motion.circle
          cx="100"
          cy="100"
          r="76"
          fill="none"
          stroke={color}
          strokeWidth="11"
          strokeLinecap="round"
          pathLength={100}
          transform="rotate(135 100 100)"
          initial={{ strokeDasharray: reduced || !animated ? `${arcLength} 100` : '0 100' }}
          animate={{ strokeDasharray: `${arcLength} 100` }}
          transition={{ duration: reduced || !animated ? 0 : 0.9, ease: 'easeOut' }}
          style={{ filter: `drop-shadow(0 0 7px ${color})` }}
        />
        <circle
          cx="100"
          cy="100"
          r="60"
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
          strokeDasharray="1 5"
          opacity="0.55"
          transform="rotate(135 100 100)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
        <span
          className={cn('font-mono font-bold leading-none text-foreground', compact ? 'text-3xl' : 'text-5xl')}
          style={{ textShadow: `0 0 26px ${color}` }}
        >
          {display}
        </span>
        <span className="mt-1 font-mono text-xs text-muted-foreground">/ 100</span>
        {label && <span className="mt-1.5 max-w-[70%] text-center text-[11px] text-muted-foreground">{label}</span>}
      </div>
    </div>
  )
}
