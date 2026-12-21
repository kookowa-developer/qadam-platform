import { normalizePhone } from '@/lib/phone'
import {
  STORAGE_KEYS,
  createId,
  hasStorageKey,
  notifyDataChange,
  readStorage,
  writeStorage,
} from './storage'
import { createSeedChecks, createSeedNumbers, createSeedReports } from './seed'
import type {
  CheckRecord,
  NewCheckInput,
  NewPhoneInput,
  NewReportInput,
  PhoneRecord,
  ReportRecord,
  ReportStatus,
  StoredUser,
  UserProfile,
} from './types'

export interface NumbersRepo {
  list(): Promise<PhoneRecord[]>
  findByPhone(phone: string): Promise<PhoneRecord | null>
  findByStatus(status: PhoneRecord['status']): Promise<PhoneRecord[]>
  add(input: NewPhoneInput): Promise<PhoneRecord>
  remove(id: string): Promise<void>
  upsertFraud(phone: string, options?: { label?: string; sourceKey?: PhoneRecord['sourceKey'] }): Promise<PhoneRecord>
  markTrusted(phone: string, options?: { label?: string; sourceKey?: PhoneRecord['sourceKey'] }): Promise<PhoneRecord>
  incrementReport(phone: string): Promise<void>
}

export interface ChecksRepo {
  list(userId: string): Promise<CheckRecord[]>
  listAll(): Promise<CheckRecord[]>
  add(input: NewCheckInput): Promise<CheckRecord>
  remove(userId: string, id: string): Promise<void>
  clear(userId: string): Promise<void>
}

export interface ReportsRepo {
  list(): Promise<ReportRecord[]>
  countPending(phone: string): Promise<number>
  create(input: NewReportInput): Promise<ReportRecord>
  updateStatus(id: string, status: ReportStatus): Promise<ReportRecord | null>
}

export interface UsersRepo {
  list(): Promise<StoredUser[]>
  findById(id: string): Promise<StoredUser | null>
  findByContact(contact: string): Promise<StoredUser | null>
  create(user: StoredUser): Promise<void>
}

function sortByDateDesc<T extends { addedAt?: string; createdAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const left = a.addedAt ?? a.createdAt ?? ''
    const right = b.addedAt ?? b.createdAt ?? ''
    return right.localeCompare(left)
  })
}

/** localStorage-backed implementation. Swapping in an HTTP or SQL repo needs no UI changes. */
export function createMockRepositories() {
  const numbersRepo: NumbersRepo = {
    async list() {
      if (!hasStorageKey(STORAGE_KEYS.numbers)) {
        const seeded = createSeedNumbers()
        writeStorage(STORAGE_KEYS.numbers, seeded)
        return seeded
      }
      return sortByDateDesc(readStorage<PhoneRecord[]>(STORAGE_KEYS.numbers, []))
    },

    async findByPhone(phone) {
      const normalized = normalizePhone(phone)
      const all = await numbersRepo.list()
      return all.find((record) => record.phone === normalized) ?? null
    },

    async findByStatus(status) {
      const all = await numbersRepo.list()
      return all.filter((record) => record.status === status)
    },

    async add(input) {
      const all = await numbersRepo.list()
      const phone = normalizePhone(input.phone)
      const existing = all.find((record) => record.phone === phone)
      if (existing) {
        return input.status === 'trusted'
          ? numbersRepo.markTrusted(phone, { label: input.label, sourceKey: input.sourceKey })
          : numbersRepo.upsertFraud(phone, { label: input.label, sourceKey: input.sourceKey })
      }
      const record: PhoneRecord = {
        id: createId('num'),
        phone,
        status: input.status,
        category: input.category ?? (input.status === 'fraud' ? 'other' : 'bank'),
        label: input.label ?? '',
        labelKey: input.labelKey,
        description: input.description ?? '',
        sourceKey: input.sourceKey ?? 'admin',
        addedAt: input.addedAt ?? new Date().toISOString(),
        reportCount: input.reportCount ?? 0,
      }
      writeStorage(STORAGE_KEYS.numbers, sortByDateDesc([record, ...all]))
      notifyDataChange()
      return record
    },

    async remove(id) {
      const all = await numbersRepo.list()
      writeStorage(
        STORAGE_KEYS.numbers,
        all.filter((record) => record.id !== id),
      )
      notifyDataChange()
    },

    async upsertFraud(phone, options) {
      const all = await numbersRepo.list()
      const normalized = normalizePhone(phone)
      const existing = all.find((record) => record.phone === normalized)
      if (existing) {
        const updated: PhoneRecord = {
          ...existing,
          status: 'fraud',
          category: existing.status === 'fraud' ? existing.category : 'other',
          labelKey: existing.status === 'fraud' ? existing.labelKey : undefined,
          label: options?.label ?? (existing.status === 'fraud' ? existing.label : ''),
          reportCount: Math.max(1, existing.reportCount),
          sourceKey: existing.status === 'fraud' ? existing.sourceKey : (options?.sourceKey ?? 'userReport'),
          addedAt: new Date().toISOString(),
        }
        writeStorage(
          STORAGE_KEYS.numbers,
          sortByDateDesc(all.map((record) => (record.id === existing.id ? updated : record))),
        )
        notifyDataChange()
        return updated
      }
      const created: PhoneRecord = {
        id: createId('num'),
        phone: normalized,
        status: 'fraud',
        category: 'other',
        label: options?.label ?? '',
        description: '',
        sourceKey: options?.sourceKey ?? 'userReport',
        addedAt: new Date().toISOString(),
        reportCount: 1,
      }
      writeStorage(STORAGE_KEYS.numbers, sortByDateDesc([created, ...all]))
      notifyDataChange()
      return created
    },

    async markTrusted(phone, options) {
      const all = await numbersRepo.list()
      const normalized = normalizePhone(phone)
      const existing = all.find((record) => record.phone === normalized)
      if (existing) {
        const updated: PhoneRecord = {
          ...existing,
          status: 'trusted',
          category: existing.status === 'trusted' ? existing.category : 'other',
          labelKey: existing.status === 'trusted' ? existing.labelKey : undefined,
          label: options?.label ?? (existing.status === 'trusted' ? existing.label : ''),
          sourceKey: existing.status === 'trusted' ? existing.sourceKey : (options?.sourceKey ?? 'userTrusted'),
          addedAt: new Date().toISOString(),
        }
        writeStorage(
          STORAGE_KEYS.numbers,
          sortByDateDesc(all.map((record) => (record.id === existing.id ? updated : record))),
        )
        notifyDataChange()
        return updated
      }
      const created: PhoneRecord = {
        id: createId('num'),
        phone: normalized,
        status: 'trusted',
        category: 'other',
        label: options?.label ?? '',
        description: '',
        sourceKey: options?.sourceKey ?? 'userTrusted',
        addedAt: new Date().toISOString(),
        reportCount: 0,
      }
      writeStorage(STORAGE_KEYS.numbers, sortByDateDesc([created, ...all]))
      notifyDataChange()
      return created
    },

    async incrementReport(phone) {
      const all = await numbersRepo.list()
      const normalized = normalizePhone(phone)
      let changed = false
      const updated = all.map((record) => {
        if (record.phone !== normalized) return record
        changed = true
        return { ...record, reportCount: record.reportCount + 1 }
      })
      if (changed) {
        writeStorage(STORAGE_KEYS.numbers, updated)
        notifyDataChange()
      }
    },
  }

  const checksRepo: ChecksRepo = {
    async list(userId) {
      if (!hasStorageKey(STORAGE_KEYS.checks)) {
        const seeded = createSeedChecks()
        writeStorage(STORAGE_KEYS.checks, seeded)
        return sortByDateDesc(seeded.filter((record) => record.userId === userId))
      }
      const all = readStorage<CheckRecord[]>(STORAGE_KEYS.checks, [])
      return sortByDateDesc(all.filter((record) => record.userId === userId))
    },

    async listAll() {
      if (!hasStorageKey(STORAGE_KEYS.checks)) {
        const seeded = createSeedChecks()
        writeStorage(STORAGE_KEYS.checks, seeded)
        return sortByDateDesc(seeded)
      }
      return sortByDateDesc(readStorage<CheckRecord[]>(STORAGE_KEYS.checks, []))
    },

    async add(input) {
      const all = readStorage<CheckRecord[]>(STORAGE_KEYS.checks, [])
      const record: CheckRecord = {
        ...input,
        id: createId('chk'),
        createdAt: input.createdAt ?? new Date().toISOString(),
      }
      writeStorage(STORAGE_KEYS.checks, [record, ...all])
      notifyDataChange()
      return record
    },

    async remove(userId, id) {
      const all = readStorage<CheckRecord[]>(STORAGE_KEYS.checks, [])
      writeStorage(
        STORAGE_KEYS.checks,
        all.filter((record) => !(record.id === id && record.userId === userId)),
      )
      notifyDataChange()
    },

    async clear(userId) {
      const all = readStorage<CheckRecord[]>(STORAGE_KEYS.checks, [])
      writeStorage(
        STORAGE_KEYS.checks,
        all.filter((record) => record.userId !== userId),
      )
      notifyDataChange()
    },
  }

  const reportsRepo: ReportsRepo = {
    async list() {
      if (!hasStorageKey(STORAGE_KEYS.reports)) {
        const seeded = createSeedReports()
        writeStorage(STORAGE_KEYS.reports, seeded)
        return sortByDateDesc(seeded)
      }
      return sortByDateDesc(readStorage<ReportRecord[]>(STORAGE_KEYS.reports, []))
    },

    async countPending(phone) {
      const normalized = normalizePhone(phone)
      const all = await reportsRepo.list()
      return all.filter((report) => report.phone === normalized && report.status === 'pending').length
    },

    async create(input) {
      const all = await reportsRepo.list()
      const record: ReportRecord = {
        id: createId('rep'),
        phone: normalizePhone(input.phone),
        note: input.note?.trim() ?? '',
        status: 'pending',
        userId: input.userId,
        reporterName: input.reporterName,
        createdAt: new Date().toISOString(),
      }
      writeStorage(STORAGE_KEYS.reports, sortByDateDesc([record, ...all]))
      notifyDataChange()
      return record
    },

    async updateStatus(id, status) {
      const all = await reportsRepo.list()
      let updated: ReportRecord | null = null
      const next = all.map((report) => {
        if (report.id !== id) return report
        updated = { ...report, status, reviewedAt: new Date().toISOString() }
        return updated
      })
      if (updated) {
        writeStorage(STORAGE_KEYS.reports, next)
        notifyDataChange()
      }
      return updated
    },
  }

  const usersRepo: UsersRepo = {
    async list() {
      return readStorage<StoredUser[]>(STORAGE_KEYS.users, [])
    },

    async findById(id) {
      const all = await usersRepo.list()
      return all.find((user) => user.id === id) ?? null
    },

    async findByContact(contact) {
      const all = await usersRepo.list()
      const needle = contact.trim().toLowerCase()
      return all.find((user) => user.contact.toLowerCase() === needle) ?? null
    },

    async create(user) {
      const all = await usersRepo.list()
      writeStorage(STORAGE_KEYS.users, [...all, user])
    },
  }

  return { numbersRepo, checksRepo, reportsRepo, usersRepo }
}

const repositories = createMockRepositories()

export const numbersRepo = repositories.numbersRepo
export const checksRepo = repositories.checksRepo
export const reportsRepo = repositories.reportsRepo
export const usersRepo = repositories.usersRepo

export function toUserProfile(user: StoredUser): UserProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    contact: user.contact,
    role: user.role,
    createdAt: user.createdAt,
  }
}
