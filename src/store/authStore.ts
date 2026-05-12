import { create } from 'zustand'

export interface SessionUser {
  id: string
  name: string
  email: string
  role: string
}

interface AuthState {
  user: SessionUser | null
  token: string | null
  isAuthenticated: boolean
  setSession: (user: SessionUser, token: string) => void
  clearSession: () => void
}

const TOKEN_KEY = 'mc_token'
const USER_KEY  = 'mc_user'

function loadFromStorage(): Pick<AuthState, 'user' | 'token' | 'isAuthenticated'> {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    const raw   = localStorage.getItem(USER_KEY)
    const user  = raw ? (JSON.parse(raw) as SessionUser) : null
    return { token, user, isAuthenticated: !!(token && user) }
  } catch {
    return { token: null, user: null, isAuthenticated: false }
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  ...loadFromStorage(),

  setSession: (user, token) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    set({ user, token, isAuthenticated: true })
  },

  clearSession: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    set({ user: null, token: null, isAuthenticated: false })
  },
}))
