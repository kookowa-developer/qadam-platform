'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Film, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { subscribeVoiceCommands } from '@/lib/voiceEvents'
import { cn } from '@/lib/utils'

export const VIDEO_SRC = '/videos/qadam-demo.mp4'
export const POSTER_SRC = '/videos/poster.jpg'

const SPEEDS = [0.75, 1, 1.25, 1.5] as const

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

const CONTROL_BUTTON =
  'grid size-9 shrink-0 place-items-center rounded-full text-foreground/90 transition-colors hover:bg-white/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function VideoPlayer() {
  const { t } = useI18n()
  const player = t.landing.player
  const containerRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [speedIndex, setSpeedIndex] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const [failed, setFailed] = useState(false)
  const [waiting, setWaiting] = useState(false)

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video || failed) return
    if (video.paused) {
      const attempt = video.play()
      if (attempt) attempt.catch(() => setPlaying(false))
    } else {
      video.pause()
    }
  }, [failed])

  useEffect(() => {
    return subscribeVoiceCommands((command) => {
      if (command.type !== 'video') return
      const video = videoRef.current
      if (!video || failed) return
      if (command.action === 'play') {
        if (video.paused) {
          const attempt = video.play()
          if (attempt) attempt.catch(() => setPlaying(false))
        }
      } else {
        video.pause()
      }
    })
  }, [failed])

  useEffect(() => {
    const handler = () => setFullscreen(document.fullscreenElement === containerRef.current)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
  }

  const cycleSpeed = () => {
    const next = (speedIndex + 1) % SPEEDS.length
    setSpeedIndex(next)
    if (videoRef.current) videoRef.current.playbackRate = SPEEDS[next]
  }

  const handleSeek = (value: number) => {
    const video = videoRef.current
    if (!video) return
    video.currentTime = value
    setCurrentTime(value)
  }

  const toggleFullscreen = () => {
    const container = containerRef.current
    if (!container) return
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined)
    } else {
      void container.requestFullscreen().catch(() => undefined)
    }
  }

  if (failed) {
    return (
      <div
        role="status"
        className="glass-card flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-[1.75rem] p-6 text-center"
      >
        <span className="grid size-14 place-items-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
          <Film className="size-6" aria-hidden />
        </span>
        <p className="font-display text-lg font-semibold text-foreground">{player.fallbackTitle}</p>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{player.fallbackText}</p>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={t.landing.demo.videoTitle}
      className="group relative aspect-video w-full overflow-hidden rounded-[1.75rem] border border-border bg-black shadow-[0_44px_110px_-52px_rgba(43,143,230,0.65)]"
    >
      <video
        ref={videoRef}
        className="size-full object-cover"
        src={VIDEO_SRC}
        poster={POSTER_SRC}
        preload="none"
        playsInline
        controls={false}
        tabIndex={-1}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onError={() => {
          setFailed(true)
          setPlaying(false)
        }}
      />

      {!playing && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={player.play}
          className="absolute inset-0 grid place-items-center bg-background/25 transition-colors hover:bg-background/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <span className="glow-ring grid size-16 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-200 group-hover:scale-105 sm:size-20">
            <Play className="ml-1 size-7 sm:size-8" aria-hidden fill="currentColor" />
          </span>
        </button>
      )}

      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/85 to-transparent px-3 pb-3 pt-10 transition-opacity duration-200 sm:px-4 sm:pb-4',
          playing ? 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100' : 'opacity-100',
        )}
      >
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5">
          <button type="button" onClick={togglePlay} aria-label={playing ? player.pause : player.play} className={CONTROL_BUTTON}>
            {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          </button>

          <span className="hidden shrink-0 font-mono text-[11px] text-foreground/85 sm:inline">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <input
            type="range"
            min={0}
            max={duration > 0 ? duration : 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={(event) => handleSeek(Number(event.target.value))}
            aria-label={player.seek}
            aria-valuetext={`${formatTime(currentTime)} / ${formatTime(duration)}`}
            className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[color:var(--primary)]"
          />

          <span className="shrink-0 font-mono text-[11px] text-foreground/85 sm:hidden">
            {formatTime(currentTime)}
          </span>

          <button type="button" onClick={toggleMute} aria-label={muted ? player.unmute : player.mute} className={CONTROL_BUTTON}>
            {muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
          </button>

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label={`${player.speed}: ${SPEEDS[speedIndex]}x`}
            className={cn(CONTROL_BUTTON, 'w-auto px-2.5 font-mono text-[11px]')}
          >
            {SPEEDS[speedIndex]}×
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? player.exitFullscreen : player.fullscreen}
            aria-pressed={fullscreen}
            className={CONTROL_BUTTON}
          >
            {fullscreen ? <Minimize className="size-4" aria-hidden /> : <Maximize className="size-4" aria-hidden />}
          </button>
        </div>
      </div>

      {waiting && playing && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
          <span className="size-10 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
        </div>
      )}
    </div>
  )
}
