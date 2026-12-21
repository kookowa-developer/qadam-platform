import {
  ADMIN_USER_EMAIL,
  ADMIN_USER_PASSWORD,
  DEMO_USER_EMAIL,
  DEMO_USER_ID,
  DEMO_USER_PASSWORD,
  STORAGE_KEYS,
  createId,
  readSessionStorage,
  readStorage,
  removeSessionStorage,
  removeStorage,
  toUserProfile,
  usersRepo,
  writeSessionStorage,
  writeStorage,
} from '@/lib/data'
import type { StoredUser, UserProfile } from '@/lib/data/types'
import { normalizePhone } from '@/lib/phone'
import { generateSalt, hashPassword, verifyPassword } from './crypto'

export type AuthErrorCode = 'invalid_credentials' | 'contact_taken' | 'unknown'

export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode) {
    super(code)
    this.name = 'AuthError'
    this.code = code
  }
}

export interface RegisterInput {
  fullName: string
  contact: string
  password: string
}

export interface LoginInput {
  identifier: string
  password: string
  remember: boolean
}

export interface AuthService {
  register(input: RegisterInput): Promise<UserProfile>
  login(input: LoginInput): Promise<UserProfile>
  logout(): Promise<void>
  getSession(): Promise<UserProfile | null>
  loginAsDemo(): Promise<UserProfile>
}

interface SessionRecord {
  userId: string
}

const TEMP_SESSION_KEY = 'session.temp'

export function normalizeContact(contact: string): string {
  const trimmed = contact.trim()
  if (trimmed.includes('@')) return trimmed.toLowerCase()
  return normalizePhone(trimmed)
}

async function createStoredUser(
  input: { id?: string; fullName: string; contact: string; password: string; role: StoredUser['role'] },
): Promise<StoredUser> {
  const salt = generateSalt()
  const passwordHash = await hashPassword(input.password, salt)
  return {
    id: input.id ?? createId('usr'),
    fullName: input.fullName.trim(),
    contact: normalizeContact(input.contact),
    role: input.role,
    createdAt: new Date().toISOString(),
    salt,
    passwordHash,
  }
}

async function ensureSeedUsers(): Promise<void> {
  const existing = await usersRepo.list()
  if (existing.length > 0) return
  const demo = await createStoredUser({
    id: DEMO_USER_ID,
    fullName: 'Demo Foydalanuvchi',
    contact: DEMO_USER_EMAIL,
    password: DEMO_USER_PASSWORD,
    role: 'user',
  })
  const admin = await createStoredUser({
    id: 'usr_admin',
    fullName: 'QADAM Admin',
    contact: ADMIN_USER_EMAIL,
    password: ADMIN_USER_PASSWORD,
    role: 'admin',
  })
  await usersRepo.create(demo)
  await usersRepo.create(admin)
}

function writeSession(userId: string, remember: boolean): void {
  if (remember) {
    writeStorage(STORAGE_KEYS.session, { userId } satisfies SessionRecord)
    removeSessionStorage(TEMP_SESSION_KEY)
  } else {
    writeSessionStorage(TEMP_SESSION_KEY, { userId } satisfies SessionRecord)
    removeStorage(STORAGE_KEYS.session)
  }
}

export const mockAuthService: AuthService = {
  async register(input) {
    await ensureSeedUsers()
    const contact = normalizeContact(input.contact)
    const existing = await usersRepo.findByContact(contact)
    if (existing) throw new AuthError('contact_taken')

    const user = await createStoredUser({
      fullName: input.fullName,
      contact,
      password: input.password,
      role: 'user',
    })
    await usersRepo.create(user)
    writeSession(user.id, true)
    return toUserProfile(user)
  },

  async login(input) {
    await ensureSeedUsers()
    const contact = normalizeContact(input.identifier)
    const user = await usersRepo.findByContact(contact)
    if (!user) throw new AuthError('invalid_credentials')
    const valid = await verifyPassword(input.password, user.salt, user.passwordHash)
    if (!valid) throw new AuthError('invalid_credentials')
    writeSession(user.id, input.remember)
    return toUserProfile(user)
  },

  async logout() {
    removeStorage(STORAGE_KEYS.session)
    removeSessionStorage(TEMP_SESSION_KEY)
  },

  async getSession() {
    await ensureSeedUsers()
    const stored = readStorage<SessionRecord | null>(STORAGE_KEYS.session, null)
    const temporary = readSessionStorage<SessionRecord | null>(TEMP_SESSION_KEY, null)
    const session = stored ?? temporary
    if (!session) return null
    const user = await usersRepo.findById(session.userId)
    return user ? toUserProfile(user) : null
  },

  async loginAsDemo() {
    return mockAuthService.login({
      identifier: DEMO_USER_EMAIL,
      password: DEMO_USER_PASSWORD,
      remember: true,
    })
  },
}
