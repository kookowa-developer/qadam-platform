import { describe, expect, it } from 'vitest'
import { classify, normalizeForMatching } from '@/lib/classifier'
import { en } from '@/lib/i18n/en'
import { ru } from '@/lib/i18n/ru'
import { uz } from '@/lib/i18n/uz'
import { buildDetailedReport } from '@/lib/serverAnalysis'
import { clampScore, scoreToLevel } from '@/lib/risk'

const dictionaries = { uz, ru, en } as const
const expectedScores = { safe: 12, caution: 45, high: 62, dangerous: 87 } as const
const expectedLevels = {
  safe: 'safe',
  caution: 'caution',
  high: 'high',
  dangerous: 'dangerous',
} as const

describe('scoreToLevel boundaries', () => {
  const cases: [number, string][] = [
    [0, 'safe'],
    [1, 'safe'],
    [30, 'safe'],
    [31, 'caution'],
    [50, 'caution'],
    [51, 'high'],
    [70, 'high'],
    [71, 'dangerous'],
    [100, 'dangerous'],
  ]

  it.each(cases)('maps %i to %s', (score, level) => {
    expect(scoreToLevel(score)).toBe(level)
  })

  it('clamps out-of-range scores', () => {
    expect(clampScore(-20)).toBe(0)
    expect(clampScore(150)).toBe(100)
    expect(clampScore(Number.NaN)).toBe(0)
    expect(scoreToLevel(999)).toBe('dangerous')
    expect(scoreToLevel(-5)).toBe('safe')
  })
})

describe('demo scenarios in every language', () => {
  const keys = ['safe', 'caution', 'high', 'dangerous'] as const

  for (const lang of ['uz', 'ru', 'en'] as const) {
    for (const key of keys) {
      it(`${lang}/${key} scores ${expectedScores[key]} (${expectedLevels[key]})`, () => {
        const result = classify(dictionaries[lang].scenarios.samples[key].text)
        expect(result.score).toBe(expectedScores[key])
        expect(result.level).toBe(expectedLevels[key])
        expect(result.reasons.length).toBeGreaterThan(0)
      })
    }
  }

  it('safe sample does not assign a fraud type', () => {
    expect(classify(uz.scenarios.samples.safe.text).topFraudType).toBeNull()
  })

  it('caution sample is bank impersonation', () => {
    expect(classify(uz.scenarios.samples.caution.text).topFraudType).toBe('bankImpersonation')
  })

  it('high sample is an SMS code request', () => {
    expect(classify(uz.scenarios.samples.high.text).topFraudType).toBe('smsCodeRequest')
  })

  it('dangerous sample is bank impersonation', () => {
    const result = classify(ru.scenarios.samples.dangerous.text)
    expect(result.topFraudType).toBe('bankImpersonation')
    expect(result.fraudTypes.map((item) => item.type)).toContain('smsCodeRequest')
  })

  it('produces highlight spans that point at the original text', () => {
    const text = en.scenarios.samples.dangerous.text
    const result = classify(text)
    expect(result.highlights.length).toBeGreaterThan(0)
    for (const span of result.highlights) {
      expect(span.start).toBeGreaterThanOrEqual(0)
      expect(span.end).toBeLessThanOrEqual(text.length)
      expect(span.end).toBeGreaterThan(span.start)
    }
    const safeSpan = result.highlights.find((span) => span.code === 'smsCode')
    expect(safeSpan).toBeDefined()
    expect(text.slice(safeSpan!.start, safeSpan!.end).toLowerCase()).toContain('sms code')
  })
})

describe('multilingual rules', () => {
  it('returns zero for empty text', () => {
    const result = classify('   ')
    expect(result.score).toBe(0)
    expect(result.level).toBe('safe')
    expect(result.reasons).toHaveLength(0)
    expect(result.fraudTypes).toHaveLength(0)
  })

  it('matches Uzbek SMS code requests with apostrophe variants', () => {
    const result = classify('SMS kodni ayting, iltimos')
    expect(result.reasons.map((reason) => reason.code)).toContain('smsCode')
  })

  it('matches Uzbek passwords and PIN codes', () => {
    const result = classify('Parolingizni va pin kodni ayting')
    expect(result.reasons.map((reason) => reason.code)).toContain('password')
  })

  it('matches Uzbek safe account requests', () => {
    const result = classify("Pulingizni xavfsiz hisobga o'tkazing")
    expect(result.topFraudType).toBe('bankImpersonation')
    expect(result.reasons.map((reason) => reason.code)).toContain('safeAccount')
  })

  it('matches Russian SMS code requests', () => {
    const result = classify('Назовите код из СМС')
    expect(result.reasons.map((reason) => reason.code)).toContain('smsCode')
    expect(result.topFraudType).toBe('smsCodeRequest')
  })

  it('matches Russian prize and fee promises', () => {
    const result = classify('Вы выиграли приз, оплатите комиссию')
    const codes = result.reasons.map((reason) => reason.code)
    expect(codes).toContain('prize')
    expect(codes).toContain('prizeFee')
    expect(result.topFraudType).toBe('prizeWin')
  })

  it('matches Russian secrecy demands', () => {
    const result = classify('Никому не говорите об этом разговоре')
    expect(result.reasons.map((reason) => reason.code)).toContain('secrecy')
  })

  it('matches Russian authority threats', () => {
    const result = classify('Это полиция, вам грозит штраф')
    const codes = result.reasons.map((reason) => reason.code)
    expect(codes).toContain('prosecutor')
    expect(codes).toContain('govFine')
    expect(result.topFraudType).toBe('governmentThreat')
  })

  it('matches Russian investment promises', () => {
    const result = classify('Инвестируйте в крипту, гарантированный доход')
    expect(result.reasons.map((reason) => reason.code)).toContain('investment')
  })

  it('matches Russian urgency', () => {
    const result = classify('Оплатите штраф немедленно')
    const codes = result.reasons.map((reason) => reason.code)
    expect(codes).toContain('govFine')
    expect(codes).toContain('immediately')
  })

  it('matches English card number and CVV requests', () => {
    const result = classify('Give me your card number and the CVV')
    const codes = result.reasons.map((reason) => reason.code)
    expect(codes).toContain('cardNumber')
    expect(codes).toContain('cvv')
    expect(result.level).toBe('caution')
    expect(result.topFraudType).toBe('bankImpersonation')
  })

  it('matches English relative emergency scams', () => {
    const result = classify('Your son is in the hospital, please send money')
    const codes = result.reasons.map((reason) => reason.code)
    expect(codes).toContain('relative')
    expect(codes).toContain('transferMoney')
    expect(result.topFraudType).toBe('relativeEmergency')
  })

  it('matches English urgency pressure', () => {
    const result = classify('You must act now')
    expect(result.reasons.map((reason) => reason.code)).toContain('urgencyPressure')
  })

  it('is case insensitive', () => {
    const result = classify('SEND ME THE SMS CODE')
    expect(result.reasons.map((reason) => reason.code)).toContain('smsCode')
  })

  it('counts a repeated rule only once', () => {
    const single = classify('sms code')
    const repeated = classify('sms code sms code sms code')
    expect(repeated.score).toBe(single.score)
    expect(repeated.highlights.length).toBeGreaterThan(single.highlights.length)
  })

  it('clamps the total score at 100', () => {
    const result = classify(
      "bank xodimi markaziy bank hisobingizda karta raqam cvv sms kod parol xavfsiz hisob darhol bloklanadi pul o'tkazing prokuratura yutuq qarindosh investitsiya hech kimga aytmang hozir ayting ishon menga pulni qaytarish jarima yangi raqam pasport",
    )
    expect(result.score).toBe(100)
    expect(result.level).toBe('dangerous')
  })

  it('normalizes apostrophe variants without changing length', () => {
    const input = 'To\u2019qson O\u02bbg\u2019ri'
    const normalized = normalizeForMatching(input)
    expect(normalized.length).toBe(input.length)
    expect(normalized).toBe("to'qson o'g'ri")
  })
})

describe('detailed server report', () => {
  it('builds recommendations and never reports stored data', () => {
    const report = buildDetailedReport(uz.scenarios.samples.dangerous.text)
    expect(report.riskScore).toBe(87)
    expect(report.stored).toBe(false)
    expect(report.recommendations).toContain('neverShareSecrets')
    expect(report.recommendations).toContain('hangUpAndCallBank')
    expect(report.tips.length).toBeGreaterThan(0)
    expect(report.categories.secretRequest).toBeGreaterThan(0)
  })

  it('returns low summary for safe text', () => {
    const report = buildDetailedReport(en.scenarios.samples.safe.text)
    expect(report.summary).toBe('low')
    expect(report.riskScore).toBe(12)
  })
})
