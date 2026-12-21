'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { UserProfile } from '@/lib/data/types'
import { mockAuthService, type LoginInput, type RegisterInput } from './authService'

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  login: (input: LoginInput) => Promise<UserProfile>
  register: (input: RegisterInput) => Promise<UserProfile>
  logout: () => Promise<void>
  demoLogin: () => Promise<UserProfile>
  refresh: () => Promise<UserProfile | null>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    mockAuthService
      .getSession()
      .then((session) => {
        if (active) setUser(session)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (input: LoginInput) => {
    const nextUser = await mockAuthService.login(input)
    setUser(nextUser)
    return nextUser
  }, [])

  const register = useCallback(async (input: RegisterInput) => {
    const nextUser = await mockAuthService.register(input)
    setUser(nextUser)
    return nextUser
  }, [])

  const logout = useCallback(async () => {
    await mockAuthService.logout()
    setUser(null)
  }, [])

  const demoLogin = useCallback(async () => {
    const nextUser = await mockAuthService.loginAsDemo()
    setUser(nextUser)
    return nextUser
  }, [])

  const refresh = useCallback(async () => {
    const session = await mockAuthService.getSession()
    setUser(session)
    return session
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout, demoLogin, refresh }),
    [user, loading, login, register, logout, demoLogin, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}
