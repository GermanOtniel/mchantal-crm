import { create } from 'zustand'
import type { AuthUser } from '@/lib/api/auth'

export interface SessionUser {
  id: string
  name: string
  email: string
  roles: AuthUser['roles']
  permissions: string[]
}

interface AuthState {
  user: SessionUser | null
  token: string | null
  isAuthenticated: boolean
  setSession: (user: SessionUser, token: string, refreshToken: string) => void
  updateUser: (user: SessionUser) => void
  clearSession: () => void
}

const TOKEN_KEY = 'mc_token'
const REFRESH_KEY = 'mc_refresh'
const USER_KEY = 'mc_user'

export function authUserToSessionUser(user: AuthUser): SessionUser {
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    roles: user.roles,
    permissions: user.permissions,
  }
}

export function normalizeStoredUser(raw: unknown): SessionUser | null {
  if (!raw || typeof raw !== 'object') return null

  const user = raw as Partial<SessionUser> & { role?: string; fullName?: string }
  if (!user.id || !user.email) return null

  return {
    id: user.id,
    name: user.name ?? user.fullName ?? user.email,
    email: user.email,
    roles: Array.isArray(user.roles) ? user.roles : [],
    permissions: Array.isArray(user.permissions) ? user.permissions : [],
  }
}

function loadFromStorage(): Pick<AuthState, 'user' | 'token' | 'isAuthenticated'> {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    const raw = localStorage.getItem(USER_KEY)
    const user = raw ? normalizeStoredUser(JSON.parse(raw)) : null
    return { token, user, isAuthenticated: !!(token && user) }
  } catch {
    return { token: null, user: null, isAuthenticated: false }
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  ...loadFromStorage(),

  setSession: (user, token, refreshToken) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(REFRESH_KEY, refreshToken)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    set({ user, token, isAuthenticated: true })
  },

  updateUser: (user) => {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    set({ user })
  },

  clearSession: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_KEY)
    localStorage.removeItem(USER_KEY)
    set({ user: null, token: null, isAuthenticated: false })
  },
}))