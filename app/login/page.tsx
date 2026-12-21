import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/AuthShell'
import { LoginForm } from '@/components/auth/LoginForm'
import { uz } from '@/lib/i18n/uz'

export const metadata: Metadata = {
  title: uz.auth.titleLogin,
  description: uz.auth.subtitleLogin,
}

export default function LoginPage() {
  return (
    <AuthShell mode="login">
      <LoginForm />
    </AuthShell>
  )
}
