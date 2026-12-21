import { describe, expect, it } from 'vitest'
import {
  formatContactInput,
  formatPhoneDisplay,
  formatPhoneInput,
  isSuspiciousPrefix,
  isValidUzPhone,
  normalizePhone,
} from '@/lib/phone'

describe('normalizePhone', () => {
  it('normalizes the formatted +998 mask', () => {
    expect(normalizePhone('+998 90 123 45 67')).toBe('+998901234567')
  })

  it('adds the country code to national digits', () => {
    expect(normalizePhone('90 123 45 67')).toBe('+998901234567')
  })

  it('accepts numbers already prefixed with 998', () => {
    expect(normalizePhone('998901234567')).toBe('+998901234567')
  })

  it('accepts the legacy 8 prefix', () => {
    expect(normalizePhone('8 90 123 45 67')).toBe('+998901234567')
  })
})

describe('formatPhoneInput', () => {
  it('formats a complete number', () => {
    expect(formatPhoneInput('+998901234567')).toBe('+998 90 123 45 67')
    expect(formatPhoneInput('901234567')).toBe('+998 90 123 45 67')
  })

  it('formats progressively while typing', () => {
    expect(formatPhoneInput('9')).toBe('+998 9')
    expect(formatPhoneInput('9012')).toBe('+998 90 12')
    expect(formatPhoneInput('9012345')).toBe('+998 90 123 45')
  })

  it('starts the mask when the user types a plus', () => {
    expect(formatPhoneInput('+')).toBe('+998 ')
  })

  it('returns an empty string for empty input', () => {
    expect(formatPhoneInput('')).toBe('')
    expect(formatPhoneInput('+998')).toBe('')
  })

  it('limits the national part to 9 digits', () => {
    expect(formatPhoneInput('901234567890')).toBe('+998 90 123 45 67')
  })
})

describe('validation and display', () => {
  it('validates full Uzbek numbers only', () => {
    expect(isValidUzPhone('+998 90 123 45 67')).toBe(true)
    expect(isValidUzPhone('901234567')).toBe(true)
    expect(isValidUzPhone('12345')).toBe(false)
    expect(isValidUzPhone('not a phone')).toBe(false)
  })

  it('formats for display', () => {
    expect(formatPhoneDisplay('+998901234567')).toBe('+998 90 123 45 67')
  })

  it('detects suspicious operator prefixes', () => {
    expect(isSuspiciousPrefix('+998 90 123 45 67')).toBe(false)
    expect(isSuspiciousPrefix('+998 71 200 00 01')).toBe(false)
    expect(isSuspiciousPrefix('+998 00 123 45 67')).toBe(true)
    expect(isSuspiciousPrefix('+998 11 123 45 67')).toBe(true)
  })

  it('masks phone contacts but leaves emails untouched', () => {
    expect(formatContactInput('demo@qadam.uz')).toBe('demo@qadam.uz')
    expect(formatContactInput('+998901234567')).toBe('+998 90 123 45 67')
    expect(formatContactInput('901234567')).toBe('+998 90 123 45 67')
  })
})
