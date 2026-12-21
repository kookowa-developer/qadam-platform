import type { CheckRecord, PhoneRecord, ReportRecord } from './types'

const DAY_MS = 24 * 60 * 60 * 1000

function daysAgoIso(days: number, now: number): string {
  return new Date(now - days * DAY_MS).toISOString()
}

export const DEMO_USER_ID = 'usr_demo'
export const DEMO_USER_EMAIL = 'demo@qadam.uz'
export const DEMO_USER_PASSWORD = 'demo1234'
export const ADMIN_USER_EMAIL = 'admin@qadam.uz'
export const ADMIN_USER_PASSWORD = 'admin1234'

/** Clearly fictional numbers, created only to demonstrate the product. */
export function createSeedNumbers(now = Date.now()): PhoneRecord[] {
  return [
    {
      id: 'num_demo_1',
      phone: '+998901234567',
      status: 'fraud',
      category: 'other',
      label: '',
      labelKey: 'demoFraudBank',
      description: '',
      sourceKey: 'qadamDemo',
      addedAt: daysAgoIso(34, now),
      reportCount: 14,
    },
    {
      id: 'num_demo_2',
      phone: '+998911112233',
      status: 'fraud',
      category: 'other',
      label: '',
      labelKey: 'demoFraudSms',
      description: '',
      sourceKey: 'qadamDemo',
      addedAt: daysAgoIso(28, now),
      reportCount: 9,
    },
    {
      id: 'num_demo_3',
      phone: '+998934445566',
      status: 'fraud',
      category: 'other',
      label: '',
      labelKey: 'demoFraudPrize',
      description: '',
      sourceKey: 'qadamDemo',
      addedAt: daysAgoIso(24, now),
      reportCount: 7,
    },
    {
      id: 'num_demo_4',
      phone: '+998977778899',
      status: 'fraud',
      category: 'other',
      label: '',
      labelKey: 'demoFraudRelative',
      description: '',
      sourceKey: 'qadamDemo',
      addedAt: daysAgoIso(19, now),
      reportCount: 5,
    },
    {
      id: 'num_demo_5',
      phone: '+998998887766',
      status: 'fraud',
      category: 'other',
      label: '',
      labelKey: 'demoFraudInvestment',
      description: '',
      sourceKey: 'qadamDemo',
      addedAt: daysAgoIso(15, now),
      reportCount: 4,
    },
    {
      id: 'num_demo_6',
      phone: '+998938889900',
      status: 'fraud',
      category: 'other',
      label: '',
      labelKey: 'demoFraudSafeAccount',
      description: '',
      sourceKey: 'qadamDemo',
      addedAt: daysAgoIso(11, now),
      reportCount: 3,
    },
    {
      id: 'num_demo_7',
      phone: '+998905550011',
      status: 'fraud',
      category: 'other',
      label: '',
      labelKey: 'demoFraudFakeAuthority',
      description: '',
      sourceKey: 'qadamDemo',
      addedAt: daysAgoIso(8, now),
      reportCount: 6,
    },
    {
      id: 'num_trusted_1',
      phone: '+998712000001',
      status: 'trusted',
      category: 'bank',
      label: '',
      labelKey: 'demoTrustedBank',
      description: '',
      sourceKey: 'officialDemo',
      addedAt: daysAgoIso(60, now),
      reportCount: 0,
    },
    {
      id: 'num_trusted_2',
      phone: '+998712000002',
      status: 'trusted',
      category: 'bank',
      label: '',
      labelKey: 'demoTrustedBank2',
      description: '',
      sourceKey: 'officialDemo',
      addedAt: daysAgoIso(60, now),
      reportCount: 0,
    },
    {
      id: 'num_trusted_3',
      phone: '+998712000003',
      status: 'trusted',
      category: 'government',
      label: '',
      labelKey: 'demoTrustedGov',
      description: '',
      sourceKey: 'officialDemo',
      addedAt: daysAgoIso(58, now),
      reportCount: 0,
    },
    {
      id: 'num_trusted_4',
      phone: '+998712000004',
      status: 'trusted',
      category: 'government',
      label: '',
      labelKey: 'demoTrustedGov2',
      description: '',
      sourceKey: 'officialDemo',
      addedAt: daysAgoIso(58, now),
      reportCount: 0,
    },
    {
      id: 'num_trusted_5',
      phone: '+998712000005',
      status: 'trusted',
      category: 'government',
      label: '',
      labelKey: 'demoTrustedTax',
      description: '',
      sourceKey: 'officialDemo',
      addedAt: daysAgoIso(52, now),
      reportCount: 0,
    },
  ]
}

export function createSeedReports(now = Date.now()): ReportRecord[] {
  return [
    {
      id: 'rep_demo_1',
      phone: '+998907778899',
      note: '',
      status: 'pending',
      userId: DEMO_USER_ID,
      reporterName: 'Dilnoza R.',
      createdAt: daysAgoIso(1, now),
    },
    {
      id: 'rep_demo_2',
      phone: '+998901112233',
      note: '',
      status: 'pending',
      userId: 'usr_guest_demo',
      reporterName: 'Sardor M.',
      createdAt: daysAgoIso(2, now),
    },
  ]
}

type SeedCheck = {
  daysAgo: number
  hour: number
  phone: string
  source: CheckRecord['source']
  scenarioKey?: CheckRecord['scenarioKey']
  score: number
  level: CheckRecord['level']
}

const DEMO_CHECKS: SeedCheck[] = [
  { daysAgo: 0, hour: 9, phone: '+998901234567', source: 'number', score: 87, level: 'dangerous' },
  { daysAgo: 0, hour: 10, phone: '+998712000001', source: 'number', score: 6, level: 'safe' },
  { daysAgo: 0, hour: 11, phone: '', source: 'live', scenarioKey: 'caution', score: 45, level: 'caution' },
  { daysAgo: 1, hour: 14, phone: '+998934445566', source: 'number', score: 62, level: 'high' },
  { daysAgo: 1, hour: 16, phone: '+998971110022', source: 'number', score: 18, level: 'safe' },
  { daysAgo: 2, hour: 12, phone: '', source: 'text', scenarioKey: 'safe', score: 12, level: 'safe' },
  { daysAgo: 3, hour: 9, phone: '+998911112233', source: 'number', score: 74, level: 'dangerous' },
  { daysAgo: 3, hour: 13, phone: '+998975550011', source: 'number', score: 49, level: 'caution' },
  { daysAgo: 3, hour: 18, phone: '+998712000003', source: 'number', score: 8, level: 'safe' },
  { daysAgo: 4, hour: 11, phone: '+998972223344', source: 'number', score: 30, level: 'safe' },
  { daysAgo: 4, hour: 15, phone: '+998938889900', source: 'number', score: 55, level: 'high' },
  { daysAgo: 5, hour: 17, phone: '+998904445566', source: 'number', score: 40, level: 'caution' },
  { daysAgo: 6, hour: 10, phone: '+998712000005', source: 'number', score: 15, level: 'safe' },
  { daysAgo: 6, hour: 19, phone: '+998977778899', source: 'number', score: 66, level: 'high' },
]

export function createSeedChecks(userId = DEMO_USER_ID, now = Date.now()): CheckRecord[] {
  return DEMO_CHECKS.map((item, index) => {
    const date = new Date(now)
    date.setDate(date.getDate() - item.daysAgo)
    date.setHours(item.hour, (index * 7) % 60, 0, 0)
    return {
      id: `chk_demo_${index + 1}`,
      userId,
      phone: item.phone,
      source: item.source,
      scenarioKey: item.scenarioKey,
      score: item.score,
      level: item.level,
      createdAt: date.toISOString(),
    }
  })
}
