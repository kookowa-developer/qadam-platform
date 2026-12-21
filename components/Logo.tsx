'use client'

import { useId } from 'react'
import { cn } from '@/lib/utils'

interface LogoMarkProps {
  size?: number
  className?: string
  glow?: boolean
  /** When provided the mark is exposed as an image with this accessible name. */
  title?: string
}

export function LogoMark({ size = 40, className, glow = true, title }: LogoMarkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const gradientId = `qadam-gradient-${uid}`
  const shieldId = `qadam-shield-${uid}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      className={cn(glow && 'drop-shadow-[0_0_10px_rgba(43,143,230,0.55)]', className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="8" y1="5" x2="42" y2="45" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8FD0FF" />
          <stop offset="0.5" stopColor="#2B8FE6" />
          <stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
        <linearGradient id={shieldId} x1="24" y1="4" x2="24" y2="45" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2B8FE6" stopOpacity="0.24" />
          <stop offset="1" stopColor="#05080F" stopOpacity="0.45" />
        </linearGradient>
      </defs>
      <path
        d="M24 3.5 40.5 9.5V23.5c0 9.7-6.9 16.9-16.5 21-9.6-4.1-16.5-11.3-16.5-21V9.5L24 3.5Z"
        fill={`url(#${shieldId})`}
        stroke={`url(#${gradientId})`}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 33.5h5v-5h5v-5h6.5"
        stroke={`url(#${gradientId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M19.1 14.9c2.8-2.3 7-2.3 9.8 0" stroke="#22D3EE" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M21.5 17.5c1.4-1.1 3.6-1.1 5 0" stroke="#22D3EE" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      <circle cx="24" cy="19.8" r="1.2" fill="#8FD0FF" />
    </svg>
  )
}

interface LogoProps {
  variant?: 'full' | 'mark'
  size?: number
  className?: string
  wordmarkClassName?: string
  glow?: boolean
}

export default function Logo({
  variant = 'full',
  size = 40,
  className,
  wordmarkClassName,
  glow = true,
}: LogoProps) {
  if (variant === 'mark') {
    return <LogoMark size={size} className={className} glow={glow} title="QADAM" />
  }

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} glow={glow} />
      <span
        className={cn(
          'font-display text-xl font-bold leading-none tracking-[0.24em] text-foreground',
          wordmarkClassName,
        )}
      >
        QADAM
      </span>
    </span>
  )
}
