import type { RiskLevel } from '@/lib/risk'

export type PhoneStatus = 'fraud' | 'trusted'
export type PhoneCategory = 'bank' | 'government' | 'other'

export type SeedLabelKey =
  | 'demoFraudBank'
  | 'demoFraudSms'
  | 'demoFraudPrize'
  | 'demoFraudRelative'
  | 'demoFraudInvestment'
  | 'demoFraudSafeAccount'
  | 'demoFraudFakeAuthority'
  | 'demoTrustedBank'
  | 'demoTrustedBank2'
  | 'demoTrustedGov'
  | 'demoTrustedGov2'
  | 'demoTrustedTax'

export type PhoneSourceKey = 'qadamDemo' | 'officialDemo' | 'userReport' | 'admin' | 'userTrusted'

export interface PhoneRecord {
  id: string
  phone: string
  status: PhoneStatus
  category: PhoneCategory
  /** Custom label typed by a user or admin. Empty for seed records. */
  label: string
  /** Dictionary key for seed records. */
  labelKey?: SeedLabelKey
  /** Custom description typed by a user or admin. */
  description: string
  sourceKey: PhoneSourceKey
  addedAt: string
  reportCount: number
}

export type CheckSource = 'number' | 'live' | 'text'

export interface CheckRecord {
  id: string
  userId: string
  /** Normalized phone for number checks, empty for transcript checks. */
  phone: string
  source: CheckSource
  /** Optional demo scenario key shown instead of a phone number. */
  scenarioKey?: 'safe' | 'caution' | 'high' | 'dangerous'
  score: number
  level: RiskLevel
  createdAt: string
}

export type ReportStatus = 'pending' | 'approved' | 'rejected'

export interface ReportRecord {
  id: string
  phone: string
  note: string
  status: ReportStatus
  userId: string
  reporterName: string
  createdAt: string
  reviewedAt?: string
}

export type UserRole = 'user' | 'admin'

export interface UserProfile {
  id: string
  fullName: string
  /** Lower-cased email or normalized +998 phone. */
  contact: string
  role: UserRole
  createdAt: string
}

export interface StoredUser extends UserProfile {
  salt: string
  passwordHash: string
}

export type NewPhoneInput = {
  phone: string
  status: PhoneStatus
  category?: PhoneCategory
  label?: string
  labelKey?: SeedLabelKey
  description?: string
  sourceKey?: PhoneSourceKey
  addedAt?: string
  reportCount?: number
}

export type NewCheckInput = Omit<CheckRecord, 'id' | 'createdAt'> & { createdAt?: string }

export type NewReportInput = {
  phone: string
  note?: string
  userId: string
  reporterName: string
}
