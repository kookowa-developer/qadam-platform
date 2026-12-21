import { z } from 'zod'
import type { Dictionary } from '@/lib/i18n/uz'
import { isValidUzPhone } from '@/lib/phone'

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

export function isValidContact(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return false
  if (trimmed.includes('@')) return isValidEmail(trimmed)
  return isValidUzPhone(trimmed)
}

export function createLoginSchema(t: Dictionary) {
  return z.object({
    identifier: z
      .string()
      .trim()
      .min(1, t.auth.errors.contactRequired)
      .refine(isValidContact, t.auth.errors.contactInvalid),
    password: z.string().min(1, t.auth.errors.passwordRequired),
    remember: z.boolean(),
  })
}

export type LoginValues = z.infer<ReturnType<typeof createLoginSchema>>

export function createRegisterSchema(t: Dictionary) {
  return z
    .object({
      fullName: z
        .string()
        .trim()
        .min(1, t.auth.errors.fullNameRequired)
        .min(3, t.auth.errors.fullNameShort),
      contact: z
        .string()
        .trim()
        .min(1, t.auth.errors.contactRequired)
        .refine(isValidContact, t.auth.errors.contactInvalid),
      password: z
        .string()
        .min(1, t.auth.errors.passwordRequired)
        .min(8, t.auth.errors.passwordShort)
        .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), t.auth.errors.passwordWeak),
      confirmPassword: z.string().min(1, t.auth.errors.confirmRequired),
      terms: z.boolean().refine((value) => value, t.auth.errors.termsRequired),
    })
    .refine((values) => values.password === values.confirmPassword, {
      message: t.auth.errors.confirmMismatch,
      path: ['confirmPassword'],
    })
}

export type RegisterValues = z.infer<ReturnType<typeof createRegisterSchema>>

export function createForgotSchema(t: Dictionary) {
  return z.object({
    contact: z
      .string()
      .trim()
      .min(1, t.auth.errors.forgotRequired)
      .refine(isValidContact, t.auth.errors.forgotInvalid),
  })
}

export type ForgotValues = z.infer<ReturnType<typeof createForgotSchema>>

export function createPhoneSchema(t: Dictionary) {
  return z.object({
    phone: z
      .string()
      .trim()
      .min(1, t.check.invalid)
      .refine(isValidUzPhone, t.check.invalid),
  })
}
