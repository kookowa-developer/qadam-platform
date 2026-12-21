export type RiskLevel = 'safe' | 'caution' | 'high' | 'dangerous'

export const RISK_LEVELS: readonly RiskLevel[] = ['safe', 'caution', 'high', 'dangerous']

export const LEVEL_RANGES: Record<RiskLevel, string> = {
  safe: '0–30',
  caution: '31–50',
  high: '51–70',
  dangerous: '71–100',
}

/** Visual color per level. Kept in JS as well for charts and SVG strokes. */
export const LEVEL_COLORS: Record<RiskLevel, string> = {
  safe: 'var(--risk-safe)',
  caution: 'var(--risk-caution)',
  high: 'var(--risk-high)',
  dangerous: 'var(--risk-dangerous)',
}

export const LEVEL_SOLID: Record<RiskLevel, string> = {
  safe: '#2fd47a',
  caution: '#f6c644',
  high: '#ff5a4f',
  dangerous: '#b3122b',
}

/** Smallest score that still belongs to each level (used by tests and legend). */
export const LEVEL_MIN: Record<RiskLevel, number> = {
  safe: 0,
  caution: 31,
  high: 51,
  dangerous: 71,
}

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0
  return Math.max(0, Math.min(100, Math.round(score)))
}

export function scoreToLevel(score: number): RiskLevel {
  const value = clampScore(score)
  if (value <= 30) return 'safe'
  if (value <= 50) return 'caution'
  if (value <= 70) return 'high'
  return 'dangerous'
}

export function isRiskyLevel(level: RiskLevel): boolean {
  return level === 'high' || level === 'dangerous'
}
