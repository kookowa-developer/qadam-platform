export type PasswordStrengthLevel = 'weak' | 'fair' | 'good' | 'strong'

export interface PasswordStrength {
  /** 0-4, drives the four meter segments. */
  score: number
  level: PasswordStrengthLevel
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, level: 'weak' }

  let points = 0
  if (password.length >= 8) points += 1
  if (password.length >= 12) points += 1
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1
  if (/\d/.test(password)) points += 1
  if (/[^A-Za-z0-9]/.test(password)) points += 1

  const score = Math.max(1, Math.min(4, Math.ceil(points * 0.8)))
  const level: PasswordStrengthLevel =
    score <= 1 ? 'weak' : score === 2 ? 'fair' : score === 3 ? 'good' : 'strong'
  return { score, level }
}
