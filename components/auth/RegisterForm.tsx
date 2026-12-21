'use client'

import { useId, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthError } from '@/lib/auth/authService'
import { useAuth } from '@/lib/auth/AuthProvider'
import { evaluatePasswordStrength, type PasswordStrengthLevel } from '@/lib/auth/passwordStrength'
import { createRegisterSchema, type RegisterValues } from '@/lib/auth/schemas'
import { useI18n } from '@/lib/i18n'
import { formatContactInput } from '@/lib/phone'
import { cn } from '@/lib/utils'

interface RegisterFormProps {
  onSuccess?: () => void
  hideLoginLink?: boolean
}

const STRENGTH_BAR: Record<PasswordStrengthLevel, string> = {
  weak: 'bg-destructive',
  fair: 'bg-risk-caution',
  good: 'bg-primary',
  strong: 'bg-risk-safe',
}

export function RegisterForm({ onSuccess, hideLoginLink = false }: RegisterFormProps) {
  const { t } = useI18n()
  const { register: registerUser } = useAuth()
  const router = useRouter()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const ids = {
    fullName: `register-name-${uid}`,
    contact: `register-contact-${uid}`,
    password: `register-password-${uid}`,
    confirm: `register-confirm-${uid}`,
    terms: `register-terms-${uid}`,
  }

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const schema = useMemo(() => createRegisterSchema(t), [t])
  const {
    register,
    handleSubmit,
    control,
    watch,
    setError,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', contact: '', password: '', confirmPassword: '', terms: false },
  })

  const passwordValue = watch('password') ?? ''
  const strength = evaluatePasswordStrength(passwordValue)

  const onSubmit = async (values: RegisterValues) => {
    setSubmitting(true)
    try {
      await registerUser({ fullName: values.fullName, contact: values.contact, password: values.password })
      toast.success(t.auth.registered)
      onSuccess?.()
      router.push('/app')
    } catch (error) {
      const message =
        error instanceof AuthError && error.code === 'contact_taken'
          ? t.auth.errors.contactTaken
          : t.auth.errors.generic
      setError('root', { message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={ids.fullName}>{t.auth.fullName}</Label>
        <Input
          id={ids.fullName}
          type="text"
          autoComplete="name"
          placeholder={t.auth.fullNamePlaceholder}
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={errors.fullName ? `${ids.fullName}-error` : undefined}
          className="h-11 bg-input/30"
          {...register('fullName')}
        />
        {errors.fullName && (
          <p id={`${ids.fullName}-error`} className="text-xs text-destructive">
            {errors.fullName.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={ids.contact}>{t.auth.contact}</Label>
        <Controller
          control={control}
          name="contact"
          render={({ field }) => (
            <Input
              id={ids.contact}
              type="text"
              autoComplete="username"
              placeholder={t.auth.contactPlaceholder}
              aria-invalid={Boolean(errors.contact)}
              aria-describedby={errors.contact ? `${ids.contact}-error` : undefined}
              className="h-11 bg-input/30"
              name={field.name}
              ref={field.ref}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(event) => field.onChange(formatContactInput(event.target.value))}
            />
          )}
        />
        {errors.contact && (
          <p id={`${ids.contact}-error`} className="text-xs text-destructive">
            {errors.contact.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={ids.password}>{t.auth.password}</Label>
        <div className="relative">
          <Input
            id={ids.password}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder={t.auth.passwordPlaceholder}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? `${ids.password}-error` : undefined}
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

        <div>
          <div className="mt-1 flex gap-1.5" aria-hidden>
            {[0, 1, 2, 3].map((index) => (
              <span
                key={index}
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors duration-300',
                  passwordValue && index < strength.score ? STRENGTH_BAR[strength.level] : 'bg-border',
                )}
              />
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground" aria-live="polite">
            {t.auth.strengthLabel}:{' '}
            <span className="font-medium text-foreground">{t.auth.strength[strength.level]}</span>
          </p>
        </div>

        {errors.password && (
          <p id={`${ids.password}-error`} className="text-xs text-destructive">
            {errors.password.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={ids.confirm}>{t.auth.confirmPassword}</Label>
        <div className="relative">
          <Input
            id={ids.confirm}
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder={t.auth.confirmPasswordPlaceholder}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? `${ids.confirm}-error` : undefined}
            className="h-11 bg-input/30 pr-11"
            {...register('confirmPassword')}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((value) => !value)}
            aria-label={showConfirm ? t.auth.hidePassword : t.auth.showPassword}
            aria-pressed={showConfirm}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showConfirm ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p id={`${ids.confirm}-error`} className="text-xs text-destructive">
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-start gap-2.5">
          <Controller
            control={control}
            name="terms"
            render={({ field }) => (
              <Checkbox
                id={ids.terms}
                checked={Boolean(field.value)}
                onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                aria-invalid={Boolean(errors.terms)}
                aria-describedby={errors.terms ? `${ids.terms}-error` : undefined}
                className="mt-0.5"
              />
            )}
          />
          <Label htmlFor={ids.terms} className="cursor-pointer text-sm font-normal leading-relaxed text-muted-foreground">
            {t.auth.termsPrefix}{' '}
            <span className="text-foreground underline decoration-primary/60 underline-offset-4">
              {t.auth.termsLink}
            </span>{' '}
            {t.auth.termsSuffix}
          </Label>
        </div>
        {errors.terms && (
          <p id={`${ids.terms}-error`} className="text-xs text-destructive">
            {errors.terms.message}
          </p>
        )}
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
          <UserPlus className="size-4" aria-hidden />
        )}
        {submitting ? t.auth.submitting : t.auth.submitRegister}
      </Button>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">{t.auth.demoNote}</p>

      {!hideLoginLink && (
        <p className="text-center text-sm text-muted-foreground">
          {t.auth.haveAccount}{' '}
          <Link
            href="/login"
            onClick={onSuccess}
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t.auth.toLogin}
          </Link>
        </p>
      )}
    </form>
  )
}
