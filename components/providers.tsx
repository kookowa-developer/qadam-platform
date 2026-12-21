'use client'

import type { ReactNode } from 'react'
import { Toaster } from 'sonner'
import { VoiceAssistant } from '@/components/VoiceAssistant'
import { AuthProvider } from '@/lib/auth/AuthProvider'
import { I18nProvider } from '@/lib/i18n'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      <AuthProvider>
        {children}
        <Toaster
          position="top-center"
          theme="dark"
          closeButton
          toastOptions={{
            style: {
              background: 'rgba(12, 22, 40, 0.96)',
              color: '#e8eefb',
              border: '1px solid rgba(120, 165, 225, 0.22)',
              backdropFilter: 'blur(16px)',
            },
          }}
        />
        <VoiceAssistant />
      </AuthProvider>
    </I18nProvider>
  )
}
