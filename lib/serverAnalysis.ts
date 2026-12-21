import { classify, type FraudType, type RuleId } from '@/lib/classifier'
import type { RiskLevel } from '@/lib/risk'

export type ReportRecommendationKey =
  | 'neverShareSecrets'
  | 'hangUpAndCallBank'
  | 'verifyOfficially'
  | 'reportNumber'
  | 'warnFamily'
  | 'doNotTransfer'
  | 'checkInvestments'
  | 'contactPolice'

export type ReportTipKey =
  | 'pauseAndThink'
  | 'callBackOfficial'
  | 'keepCalm'
  | 'protectCodes'
  | 'logAndReport'

export type ReportSummaryKey = 'low' | 'moderate' | 'elevated' | 'critical'

export interface DetailedReport {
  riskScore: number
  level: RiskLevel
  summary: ReportSummaryKey
  fraudTypes: { type: FraudType; score: number }[]
  matchedRules: { code: RuleId; weight: number }[]
  metrics: { keywords: number; pressure: number; patterns: number }
  categories: { urgency: number; impersonation: number; secretRequest: number; financial: number }
  keywords: string[]
  recommendations: ReportRecommendationKey[]
  tips: ReportTipKey[]
  processedChars: number
  stored: false
}

const SECRET_RULES: readonly RuleId[] = ['smsCode', 'password', 'cvv', 'personalData']
const URGENCY_RULES: readonly RuleId[] = ['immediately', 'urgencyPressure', 'trustMe']
const IMPERSONATION_RULES: readonly RuleId[] = ['officialImpersonation', 'centralBank', 'prosecutor', 'govFine']
const FINANCIAL_RULES: readonly RuleId[] = ['transferMoney', 'safeAccount', 'prizeFee', 'refund']

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

function hasAny(matched: Set<RuleId>, codes: readonly RuleId[]): boolean {
  return codes.some((code) => matched.has(code))
}

/**
 * Deterministic richer report built from the same transparent rules as the
 * on-device classifier. Pure function: no I/O, no storage, no logging.
 */
export function buildDetailedReport(text: string): DetailedReport {
  const result = classify(text)
  const matched = new Set(result.reasons.map((reason) => reason.code))
  const weightOf = (codes: readonly RuleId[]): number =>
    result.reasons.filter((reason) => codes.includes(reason.code)).reduce((total, reason) => total + reason.weight, 0)

  const summary: ReportSummaryKey =
    result.level === 'safe'
      ? 'low'
      : result.level === 'caution'
        ? 'moderate'
        : result.level === 'high'
          ? 'elevated'
          : 'critical'

  const recommendations: ReportRecommendationKey[] = []
  if (hasAny(matched, SECRET_RULES) || matched.has('cardNumber')) recommendations.push('neverShareSecrets')
  if (hasAny(matched, ['officialImpersonation', 'centralBank', 'accountIssue', 'blocked'])) {
    recommendations.push('hangUpAndCallBank')
  }
  if (hasAny(matched, IMPERSONATION_RULES)) recommendations.push('verifyOfficially')
  if (hasAny(matched, FINANCIAL_RULES)) recommendations.push('doNotTransfer')
  if (matched.has('investment')) recommendations.push('checkInvestments')
  if (result.level === 'high' || result.level === 'dangerous') recommendations.push('reportNumber')
  if (matched.has('relative')) recommendations.push('warnFamily')
  if (matched.has('govFine')) recommendations.push('contactPolice')
  if (recommendations.length === 0) recommendations.push('verifyOfficially')

  const tips: ReportTipKey[] = ['pauseAndThink', 'callBackOfficial']
  if (hasAny(matched, SECRET_RULES)) tips.push('protectCodes')
  if (hasAny(matched, URGENCY_RULES) || result.level !== 'safe') tips.push('keepCalm')
  if (result.level !== 'safe') tips.push('logAndReport')

  return {
    riskScore: result.score,
    level: result.level,
    summary,
    fraudTypes: result.fraudTypes,
    matchedRules: result.reasons.map((reason) => ({ code: reason.code, weight: reason.weight })),
    metrics: result.metrics,
    categories: {
      urgency: clampPercent((weightOf(URGENCY_RULES) / 20) * 100),
      impersonation: clampPercent((weightOf(IMPERSONATION_RULES) / 58) * 100),
      secretRequest: clampPercent((weightOf(SECRET_RULES) + weightOf(['cardNumber'])) / 40 * 100),
      financial: clampPercent((weightOf(FINANCIAL_RULES) + weightOf(['investment', 'prize', 'relative'])) / 48 * 100),
    },
    keywords: result.keywordTerms,
    recommendations,
    tips: Array.from(new Set(tips)),
    processedChars: text.length,
    stored: false,
  }
}
