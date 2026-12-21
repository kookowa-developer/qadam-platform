import type { PhoneRecord } from '@/lib/data/types'
import { isSuspiciousPrefix, normalizePhone } from '@/lib/phone'
import { clampScore, scoreToLevel, type RiskLevel } from '@/lib/risk'

export type NumberReasonCode =
  | 'fraudList'
  | 'reportedByUsers'
  | 'trustedOfficial'
  | 'trustedUser'
  | 'unknownNumber'
  | 'suspiciousPrefix'

export interface NumberReason {
  code: NumberReasonCode
  weight: number
  count?: number
}

export type NumberRecommendation =
  | 'trusted'
  | 'fraud'
  | 'unknownSafe'
  | 'caution'
  | 'high'
  | 'dangerous'

export interface NumberCheckOutcome {
  phone: string
  score: number
  level: RiskLevel
  reasons: NumberReason[]
  recommendation: NumberRecommendation
  pendingReports: number
}

export const DEMO_FRAUD_NUMBER = '+998901234567'
export const DEMO_TRUSTED_NUMBER = '+998712000001'

/**
 * Combines the central number database with pending user reports into an
 * explainable risk estimate. The score is an estimate, not a guarantee.
 */
export function evaluateNumber(
  phone: string,
  record: PhoneRecord | null,
  pendingReports: number,
): NumberCheckOutcome {
  const normalized = normalizePhone(phone)

  if (record?.status === 'trusted') {
    const trustedByUser = record.sourceKey === 'userTrusted'
    const weight = trustedByUser ? 8 : 6
    return {
      phone: normalized,
      score: weight,
      level: 'safe',
      reasons: [{ code: trustedByUser ? 'trustedUser' : 'trustedOfficial', weight }],
      recommendation: 'trusted',
      pendingReports,
    }
  }

  if (record?.status === 'fraud') {
    const score = clampScore(76 + Math.min(16, record.reportCount * 2) + Math.min(8, pendingReports * 2))
    return {
      phone: normalized,
      score,
      level: 'dangerous',
      reasons: [{ code: 'fraudList', weight: score }],
      recommendation: 'fraud',
      pendingReports,
    }
  }

  const reasons: NumberReason[] = [{ code: 'unknownNumber', weight: 18 }]
  let rawScore = 18

  if (pendingReports > 0) {
    const weight = Math.min(45, 22 + (pendingReports - 1) * 8)
    reasons.push({ code: 'reportedByUsers', weight, count: pendingReports })
    rawScore += weight
  }

  if (isSuspiciousPrefix(normalized)) {
    reasons.push({ code: 'suspiciousPrefix', weight: 25 })
    rawScore += 25
  }

  const score = clampScore(rawScore)
  const level = scoreToLevel(score)
  const recommendation: NumberRecommendation =
    level === 'safe' ? 'unknownSafe' : level === 'caution' ? 'caution' : level === 'high' ? 'high' : 'dangerous'

  return { phone: normalized, score, level, reasons, recommendation, pendingReports }
}
