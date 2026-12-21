import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/AuthShell'
import { RegisterForm } from '@/components/auth/RegisterForm'
import { uz } from '@/lib/i18n/uz'

export const metadata: Metadata = {
  title: uz.auth.titleRegister,
  description: uz.auth.subtitleRegister,
}

export default function RegisterPage() {
  return (
    <AuthShell mode="register">
      <RegisterForm />
    </AuthShell>
  )
}
