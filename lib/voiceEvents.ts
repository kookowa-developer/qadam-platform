import type { VoiceCommand } from './voiceCommands'

export const VOICE_COMMAND_EVENT = 'qadam:voicecommand'

export interface VoiceEventDetail {
  command: VoiceCommand
}

export function dispatchVoiceCommand(command: VoiceCommand): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<VoiceEventDetail>(VOICE_COMMAND_EVENT, { detail: { command } }))
}

export function subscribeVoiceCommands(handler: (command: VoiceCommand) => void): () => void {
  if (typeof window === 'undefined') return () => undefined
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<VoiceEventDetail>).detail
    if (detail?.command) handler(detail.command)
  }
  window.addEventListener(VOICE_COMMAND_EVENT, listener)
  return () => window.removeEventListener(VOICE_COMMAND_EVENT, listener)
}
