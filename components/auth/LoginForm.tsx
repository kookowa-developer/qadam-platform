'use client'

import { useId, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthError } from '@/lib/auth/authService'
import { useAuth } from '@/lib/auth/AuthProvider'
import {
  createForgotSchema,
  createLoginSchema,
  type ForgotValues,
  type LoginValues,
} from '@/lib/auth/schemas'
import { usersRepo } from '@/lib/data'
import { useI18n } from '@/lib/i18n'
import { formatContactInput } from '@/lib/phone'

interface LoginFormProps {
  onSuccess?: () => void
  hideRegisterLink?: boolean
}

function mapAuthError(error: unknown): 'invalid_credentials' | 'contact_taken' | 'generic' {
  if (error instanceof AuthError) {
    return error.code === 'invalid_credentials' ? 'invalid_credentials' : error.code === 'contact_taken' ? 'contact_taken' : 'generic'
  }
  return 'generic'
}

export function LoginForm({ onSuccess, hideRegisterLink = false }: LoginFormProps) {
  const { t } = useI18n()
  const { login, demoLogin } = useAuth()
  const router = useRouter()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const ids = {
    identifier: `login-identifier-${uid}`,
    password: `login-password-${uid}`,
    remember: `login-remember-${uid}`,
    identifierError: `login-identifier-error-${uid}`,
    passwordError: `login-password-error-${uid}`,
  }

  const [mode, setMode] = useState<'login' | 'forgot'>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)

  const loginSchema = useMemo(() => createLoginSchema(t), [t])
  const forgotSchema = useMemo(() => createForgotSchema(t), [t])

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', remember: true },
  })

  const forgotForm = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { contact: '' },
  })

  const onSubmit = async (values: LoginValues) => {
    setSubmitting(true)
    try {
      await login({ identifier: values.identifier, password: values.password, remember: values.remember })
      toast.success(t.auth.welcome)
      onSuccess?.()
      router.push('/app')
    } catch (error) {
      const code = mapAuthError(error)
      const message =
        code === 'invalid_credentials'
          ? t.auth.errors.invalidCredentials
          : code === 'contact_taken'
            ? t.auth.errors.contactTaken
            : t.auth.errors.generic
      setError('root', { message })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemo = async () => {
    setSubmitting(true)
    try {
      await demoLogin()
      toast.success(t.auth.demoWelcome)
      onSuccess?.()
      router.push('/app')
    } catch {
      setError('root', { message: t.auth.errors.generic })
    } finally {
      setSubmitting(false)
    }
  }

  const onForgot = async (values: ForgotValues) => {
    try {
      await usersRepo.findByContact(formatContactInput(values.contact).trim())
    } catch {
      // The demo never reveals whether an account exists.
    }
    setForgotSent(true)
  }

  if (mode === 'forgot') {
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold text-foreground">{t.auth.forgotTitle}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{t.auth.forgotText}</p>
        </div>

        {forgotSent ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-risk-safe/35 bg-risk-safe/10 px-4 py-3 text-sm leading-relaxed text-foreground"
          >
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-risk-safe" aria-hidden />
            <span>{t.auth.forgotSent}</span>
          </div>
        ) : (
          <form noValidate onSubmit={forgotForm.handleSubmit(onForgot)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`forgot-contact-${uid}`}>{t.auth.contact}</Label>
              <Input
                id={`forgot-contact-${uid}`}
                type="text"
                inputMode="email"
                autoComplete="username"
                placeholder={t.auth.contactPlaceholder}
                aria-invalid={Boolean(forgotForm.formState.errors.contact)}
                aria-describedby={forgotForm.formState.errors.contact ? `forgot-contact-error-${uid}` : undefined}
                className="h-11 bg-input/30"
                {...forgotForm.register('contact', { onChange: (event) => forgotForm.setValue('contact', formatContactInput(event.target.value)) })}
              />
              {forgotForm.formState.errors.contact && (
                <p id={`forgot-contact-error-${uid}`} className="text-xs text-destructive">
                  {forgotForm.formState.errors.contact.message}
                </p>
              )}
            </div>
            <Button
              type="submit"
              className="h-11 w-full text-sm font-semibold"
              disabled={forgotForm.formState.isSubmitting}
            >
              {forgotForm.formState.isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {t.auth.forgotSubmit}
            </Button>
          </form>
        )}

        <Button
          type="button"
          variant="ghost"
          className="h-9 w-full text-muted-foreground"
          onClick={() => {
            setMode('login')
            setForgotSent(false)
          }}
        >
          {t.auth.forgotBack}
        </Button>
      </div>
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={ids.identifier}>{t.auth.contact}</Label>
        <Controller
          control={control}
          name="identifier"
          render={({ field }) => (
            <Input
              id={ids.identifier}
              type="text"
              autoComplete="username"
              placeholder={t.auth.contactPlaceholder}
              aria-invalid={Boolean(errors.identifier)}
              aria-describedby={errors.identifier ? ids.identifierError : undefined}
              className="h-11 bg-input/30"
              name={field.name}
              ref={field.ref}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(event) => field.onChange(formatContactInput(event.target.value))}
            />
          )}
        />
        {errors.identifier && (
          <p id={ids.identifierError} className="text-xs text-destructive">
            {errors.identifier.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={ids.password}>{t.auth.password}</Label>
          <button
            type="button"
            onClick={() => setMode('forgot')}
            className="rounded text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t.auth.forgot}
          </button>
        </div>
        <div className="relative">
          <Input
            id={ids.password}
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder={t.auth.passwordPlaceholder}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? ids.passwordError : undefined}
            className="h-11 bg-input/30 pr-11"
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </div>
        {errors.password && (
          <p id={ids.passwordError} className="text-xs text-destructive">
            {errors.password.message}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <Controller
          control={control}
          name="remember"
          render={({ field }) => (
            <Checkbox
              id={ids.remember}
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
            />
          )}
        />
        <Label htmlFor={ids.remember} className="cursor-pointer text-sm font-normal text-muted-foreground">
          {t.auth.remember}
        </Label>
      </div>

      {errors.root?.message && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-foreground"
        >
          {errors.root.message}
        </div>
      )}

      <Button type="submit" className="h-11 w-full text-sm font-semibold" disabled={submitting}>
        {submitting ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <ArrowRight className="size-4" aria-hidden />
        )}
        {submitting ? t.auth.submitting : t.auth.submitLogin}
      </Button>

      <div className="flex items-center gap-3" aria-hidden>
        <span className="h-px flex-1 bg-border" />
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          {t.common.demo}
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <Button
        type="button"
        variant="outline"
        className="h-11 w-full border-primary/30 bg-primary/5 text-sm font-medium text-foreground hover:bg-primary/15"
        disabled={submitting}
        onClick={handleDemo}
      >
        <ShieldCheck className="size-4 text-primary" aria-hidden />
        {t.auth.demoButton}
      </Button>

      <p className="rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
        {t.auth.demoCredentials}
        <br />
        {t.auth.adminCredentials}
      </p>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">{t.auth.demoNote}</p>

      {!hideRegisterLink && (
        <p className="text-center text-sm text-muted-foreground">
          {t.auth.noAccount}{' '}
          <Link
            href="/register"
            onClick={onSuccess}
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t.auth.toRegister}
          </Link>
        </p>
      )}
    </form>
  )
}
