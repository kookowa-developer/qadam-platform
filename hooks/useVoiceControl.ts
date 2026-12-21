'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export type VoiceState = 'idle' | 'listening' | 'processing' | 'unsupported'

export type VoiceErrorCode = 'unsupported' | 'permission' | 'nospeech' | 'network' | 'generic'

export type VoiceMode = 'command' | 'dictation'

interface SpeechAlternativeLike {
  transcript: string
}

interface SpeechResultLike {
  readonly isFinal: boolean
  readonly length: number
  [index: number]: SpeechAlternativeLike | undefined
}

interface SpeechResultListLike {
  readonly length: number
  [index: number]: SpeechResultLike | undefined
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number
  readonly results: SpeechResultListLike
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const scope = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null
}

function mapSpeechError(error: string): VoiceErrorCode | null {
  if (error === 'aborted') return null
  if (error === 'not-allowed' || error === 'service-not-allowed') return 'permission'
  if (error === 'no-speech') return 'nospeech'
  if (error === 'network') return 'network'
  if (error === 'language-not-supported') return 'unsupported'
  return 'generic'
}

export interface UseVoiceControlOptions {
  /** BCP 47 language tag, e.g. uz-UZ. */
  lang: string
  mode?: VoiceMode
  onCommand?: (text: string) => void
  onTranscript?: (text: string, isFinal: boolean) => void
  onError?: (code: VoiceErrorCode) => void
}

export interface UseVoiceControlResult {
  supported: boolean
  checked: boolean
  state: VoiceState
  transcript: string
  start: () => void
  stop: () => void
  toggle: () => void
  clearTranscript: () => void
}

export function useVoiceControl(options: UseVoiceControlOptions): UseVoiceControlResult {
  const { lang, mode = 'command' } = options
  const [supported, setSupported] = useState(false)
  const [checked, setChecked] = useState(false)
  const [state, setState] = useState<VoiceState>('idle')
  const [transcript, setTranscript] = useState('')

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const activeRef = useRef(false)
  const finalTextRef = useRef('')
  const mountedRef = useRef(true)
  const timerRef = useRef<number | null>(null)
  const restartTimerRef = useRef<number | null>(null)

  const langRef = useRef(lang)
  const modeRef = useRef<VoiceMode>(mode)
  const onCommandRef = useRef(options.onCommand)
  const onTranscriptRef = useRef(options.onTranscript)
  const onErrorRef = useRef(options.onError)

  langRef.current = lang
  modeRef.current = mode
  onCommandRef.current = options.onCommand
  onTranscriptRef.current = options.onTranscript
  onErrorRef.current = options.onError

  useEffect(() => {
    mountedRef.current = true
    const detected = getSpeechRecognition() !== null
    setSupported(detected)
    setChecked(true)
    if (!detected) setState('unsupported')

    return () => {
      mountedRef.current = false
      activeRef.current = false
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current)
      const recognition = recognitionRef.current
      recognitionRef.current = null
      if (recognition) {
        try {
          recognition.abort()
        } catch {
          // Recognition may already be stopped.
        }
      }
    }
  }, [])

  const stop = useCallback(() => {
    activeRef.current = false
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current)
      restartTimerRef.current = null
    }
    const recognition = recognitionRef.current
    if (recognition) {
      try {
        recognition.stop()
      } catch {
        // Recognition may already be stopped.
      }
    }
    setState((previous) => {
      if (previous === 'unsupported' || previous === 'processing') return previous
      return 'idle'
    })
  }, [])

  const start = useCallback(() => {
    const speechEvents = mountedRef.current
    if (speechEvents && activeRef.current) return

    const Constructor = getSpeechRecognition()
    if (!Constructor) {
      setSupported(false)
      setState('unsupported')
      onErrorRef.current?.('unsupported')
      return
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }

    let recognition: SpeechRecognitionLike
    try {
      recognition = new Constructor()
    } catch {
      onErrorRef.current?.('generic')
      return
    }

    const currentMode = modeRef.current
    recognition.lang = langRef.current
    recognition.continuous = currentMode === 'dictation'
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognitionRef.current = recognition
    activeRef.current = true
    finalTextRef.current = ''
    setTranscript('')
    setState('listening')

    recognition.onstart = () => {
      if (activeRef.current) setState('listening')
    }

    recognition.onresult = (event) => {
      let finalSegment = ''
      let interim = ''
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index]
        if (!result) continue
        const text = result[0]?.transcript ?? ''
        if (result.isFinal) finalSegment += `${text} `
        else interim += text
      }

      if (finalSegment) {
        finalTextRef.current = `${finalTextRef.current}${finalSegment}`.replace(/\s+/g, ' ').trimStart()
      }
      const combined = `${finalTextRef.current}${interim}`.trim()
      setTranscript(combined)

      if (currentMode === 'dictation') {
        onTranscriptRef.current?.(combined, finalSegment.length > 0 && interim.length === 0)
        return
      }

      if (finalSegment.trim().length > 0) {
        const commandText = finalSegment.trim()
        activeRef.current = false
        setState('processing')
        try {
          recognition.stop()
        } catch {
          // Recognition may already be stopped.
        }
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null
          if (!mountedRef.current) return
          setState('idle')
          onCommandRef.current?.(commandText)
        }, 320)
      }
    }

    recognition.onerror = (event) => {
      const code = mapSpeechError(event.error)
      if (code === null) return
      activeRef.current = false
      if (mountedRef.current) setState('idle')
      onErrorRef.current?.(code)
    }

    recognition.onend = () => {
      if (!mountedRef.current) return
      if (activeRef.current) {
        if (modeRef.current === 'dictation') {
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null
            const current = recognitionRef.current
            if (activeRef.current && current && mountedRef.current) {
              try {
                current.start()
              } catch {
                // Browser refused an immediate restart; the next user click will recover.
              }
            }
          }, 250)
          return
        }
        activeRef.current = false
      }
      setState((previous) => (previous === 'processing' || previous === 'unsupported' ? previous : 'idle'))
    }

    try {
      recognition.start()
    } catch {
      activeRef.current = false
      setState('idle')
      onErrorRef.current?.('generic')
    }
  }, [])

  const toggle = useCallback(() => {
    if (state === 'listening') {
      stop()
    } else if (state === 'unsupported') {
      onErrorRef.current?.('unsupported')
    } else if (state === 'idle') {
      start()
    }
  }, [start, state, stop])

  const clearTranscript = useCallback(() => setTranscript(''), [])

  return { supported, checked, state, transcript, start, stop, toggle, clearTranscript }
}
