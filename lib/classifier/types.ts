import type { RiskLevel } from '@/lib/risk'

export type RuleId =
  | 'officialImpersonation'
  | 'centralBank'
  | 'accountIssue'
  | 'cardNumber'
  | 'cvv'
  | 'smsCode'
  | 'password'
  | 'safeAccount'
  | 'immediately'
  | 'blocked'
  | 'transferMoney'
  | 'prosecutor'
  | 'prize'
  | 'prizeFee'
  | 'relative'
  | 'investment'
  | 'secrecy'
  | 'urgencyPressure'
  | 'trustMe'
  | 'refund'
  | 'govFine'
  | 'newNumber'
  | 'personalData'

export type FraudType =
  | 'bankImpersonation'
  | 'smsCodeRequest'
  | 'prizeWin'
  | 'relativeEmergency'
  | 'fakeInvestment'
  | 'governmentThreat'

export type RuleGroup = 'keyword' | 'urgency' | 'impersonation' | 'secret'

export interface ClassifierRule {
  id: RuleId
  weight: number
  group: RuleGroup
  fraudType?: FraudType
  patterns: readonly string[]
}

export interface HighlightSpan {
  start: number
  end: number
  code: RuleId
  weight: number
}

export interface RuleMatch {
  code: RuleId
  weight: number
  terms: string[]
}

export interface FraudTypeScore {
  type: FraudType
  score: number
}

export interface ClassifierMetrics {
  keywords: number
  pressure: number
  patterns: number
}

export interface ClassificationResult {
  score: number
  level: RiskLevel
  reasons: RuleMatch[]
  highlights: HighlightSpan[]
  keywordTerms: string[]
  fraudTypes: FraudTypeScore[]
  topFraudType: FraudType | null
  metrics: ClassifierMetrics
  textLength: number
}
