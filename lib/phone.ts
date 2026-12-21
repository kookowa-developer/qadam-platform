const UZ_COUNTRY_CODE = '998'
const NATIONAL_LENGTH = 9

const MOBILE_OPERATOR_CODES = new Set([
  '20',
  '33',
  '50',
  '55',
  '88',
  '90',
  '91',
  '93',
  '94',
  '95',
  '97',
  '98',
  '99',
])

const LANDLINE_AREA_CODES = new Set([
  '60',
  '61',
  '62',
  '65',
  '66',
  '67',
  '69',
  '71',
  '75',
  '76',
  '78',
  '79',
])

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

/** Formats raw input into the +998 XX XXX XX XX mask while the user types. */
export function formatPhoneInput(value: string): string {
  let digits = digitsOnly(value)
  if (digits.startsWith(UZ_COUNTRY_CODE)) {
    digits = digits.slice(UZ_COUNTRY_CODE.length)
  }
  digits = digits.slice(0, NATIONAL_LENGTH)

  if (!digits) {
    return value.trim() === '+' || value.endsWith(' ') ? '+998 ' : ''
  }

  let formatted = `+998 ${digits.slice(0, 2)}`
  if (digits.length > 2) formatted += ` ${digits.slice(2, 5)}`
  if (digits.length > 5) formatted += ` ${digits.slice(5, 7)}`
  if (digits.length > 7) formatted += ` ${digits.slice(7, 9)}`
  return formatted
}

/** Applies the +998 mask only when the value looks like a phone number, not an email. */
export function formatContactInput(value: string): string {
  if (value.includes('@') || /[A-Za-z\u0400-\u04FF]/.test(value)) return value
  if (value.trim() === '') return ''
  return formatPhoneInput(value)
}

/** Normalizes any Uzbek phone representation into +998XXXXXXXXX. */
export function normalizePhone(value: string): string {
  let digits = digitsOnly(value)
  if (digits.startsWith(UZ_COUNTRY_CODE)) {
    digits = digits.slice(UZ_COUNTRY_CODE.length)
  } else if (digits.length === NATIONAL_LENGTH + 1 && digits.startsWith('8')) {
    digits = digits.slice(1)
  }
  return `+${UZ_COUNTRY_CODE}${digits.slice(0, NATIONAL_LENGTH)}`
}

export function isValidUzPhone(value: string): boolean {
  return /^\+998\d{9}$/.test(normalizePhone(value)) && digitsOnly(value).length >= NATIONAL_LENGTH
}

/** Human readable format: +998 90 123 45 67. */
export function formatPhoneDisplay(value: string): string {
  const normalized = normalizePhone(value)
  const digits = normalized.slice(4)
  if (digits.length !== NATIONAL_LENGTH) return normalized
  return `+998 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)}`
}

export function getOperatorCode(value: string): string {
  const normalized = normalizePhone(value)
  return normalized.slice(4, 6)
}

export function isSuspiciousPrefix(value: string): boolean {
  const code = getOperatorCode(value)
  if (code.length < 2) return false
  return !MOBILE_OPERATOR_CODES.has(code) && !LANDLINE_AREA_CODES.has(code)
}
