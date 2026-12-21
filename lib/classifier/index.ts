import { clampScore, scoreToLevel } from '@/lib/risk'
import { FRAUD_TYPE_THRESHOLD, RULES } from './rules'
import type {
  ClassificationResult,
  ClassifierMetrics,
  FraudType,
  FraudTypeScore,
  HighlightSpan,
  RuleGroup,
  RuleId,
  RuleMatch,
} from './types'

export type {
  ClassificationResult,
  ClassifierMetrics,
  FraudType,
  FraudTypeScore,
  HighlightSpan,
  RuleId,
  RuleMatch,
} from './types'

/**
 * Lower-cases and unifies apostrophe variants without changing string length,
 * so highlight offsets stay valid against the original text.
 */
export function normalizeForMatching(text: string): string {
  return text.toLowerCase().replace(/[\u2018\u2019\u02bb\u02bc\u0060\u00b4]/g, "'")
}

function collectSpans(
  normalized: string,
  pattern: string,
  code: RuleId,
  weight: number,
): { terms: string[]; spans: HighlightSpan[] } {
  const terms: string[] = []
  const spans: HighlightSpan[] = []
  let from = 0
  let guard = 0

  while (guard < 20) {
    guard += 1
    const index = normalized.indexOf(pattern, from)
    if (index === -1) break
    terms.push(normalized.slice(index, index + pattern.length))
    spans.push({ start: index, end: index + pattern.length, code, weight })
    from = index + pattern.length
  }

  return { terms, spans }
}

function sumByGroup(groups: Map<RuleGroup, number>, group: RuleGroup): number {
  return groups.get(group) ?? 0
}

/**
 * Pure, deterministic and network-free fraud classifier for call transcripts.
 * Supports Uzbek, Russian and English. Returns a risk estimate from 0 to 100,
 * never a guarantee.
 */
export function classify(text: string): ClassificationResult {
  const normalized = normalizeForMatching(text)
  const reasons: RuleMatch[] = []
  const highlights: HighlightSpan[] = []
  const keywordTerms: string[] = []
  const groupWeights = new Map<RuleGroup, number>()
  const typeWeights = new Map<FraudType, number>()

  if (text.trim().length > 0) {
    for (const rule of RULES) {
      const matchedTerms: string[] = []
      for (const pattern of rule.patterns) {
        const { terms, spans } = collectSpans(normalized, pattern, rule.id, rule.weight)
        if (terms.length > 0) {
          matchedTerms.push(...terms)
          highlights.push(...spans)
        }
      }
      if (matchedTerms.length === 0) continue

      reasons.push({
        code: rule.id,
        weight: rule.weight,
        terms: Array.from(new Set(matchedTerms)).slice(0, 4),
      })
      groupWeights.set(rule.group, sumByGroup(groupWeights, rule.group) + rule.weight)

      if (rule.group === 'keyword' || rule.group === 'secret') {
        keywordTerms.push(...matchedTerms)
      }
      if (rule.fraudType) {
        typeWeights.set(rule.fraudType, (typeWeights.get(rule.fraudType) ?? 0) + rule.weight)
      }
    }
  }

  const rawScore = reasons.reduce((total, reason) => total + reason.weight, 0)
  const score = clampScore(rawScore)

  const fraudTypes: FraudTypeScore[] = Array.from(typeWeights.entries())
    .map(([type, value]) => ({ type, score: value }))
    .filter((entry) => entry.score >= FRAUD_TYPE_THRESHOLD)
    .sort((a, b) => b.score - a.score)

  const urgency = sumByGroup(groupWeights, 'urgency')
  const impersonation = sumByGroup(groupWeights, 'impersonation')
  const secret = sumByGroup(groupWeights, 'secret')
  const keyword = sumByGroup(groupWeights, 'keyword')

  const metrics: ClassifierMetrics = {
    keywords: clampScore(keyword + secret),
    pressure: clampScore(urgency * 2.5 + impersonation * 0.5 + secret * 0.5),
    patterns: clampScore(
      reasons.reduce((total, reason) => {
        const rule = RULES.find((item) => item.id === reason.code)
        return rule?.fraudType ? total + rule.weight : total
      }, 0),
    ),
  }

  highlights.sort((a, b) => a.start - b.start || b.weight - a.weight)

  return {
    score,
    level: scoreToLevel(score),
    reasons,
    highlights,
    keywordTerms: Array.from(new Set(keywordTerms)).slice(0, 12),
    fraudTypes,
    topFraudType: fraudTypes[0]?.type ?? null,
    metrics,
    textLength: text.length,
  }
}
