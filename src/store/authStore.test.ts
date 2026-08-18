import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore, normalizeStoredUser, authUserToSessionUser } from './authStore'
import type { AuthUser } from '@/lib/api/auth'

beforeEach(() => {
  localStorage.clear()
  useAuthStore.setState({ user: null, token: null, isAuthenticated: false })
})

afterEach(() => {
  localStorage.clear()
  useAuthStore.setState({ user: null, token: null, isAuthenticated: false })
})

describe('normalizeStoredUser', () => {
  it('tolera shape viejo (role string) → roles/permissions vacíos', () => {
    const u = normalizeStoredUser({ id: 'u1', email: 'a@b.com', role: 'user', name: 'A' })
    expect(u).toEqual({ id: 'u1', email: 'a@b.com', name: 'A', roles: [], permissions: [] })
  })

  it('preserva roles/permissions del shape nuevo', () => {
    const u = normalizeStoredUser({
      id: 'u1',
      email: 'a@b.com',
      name: 'A',
      roles: [{ id: 'r1', name: 'X', slug: 'x' }],
      permissions: ['leads.read'],
    })
    expect(u?.roles).toHaveLength(1)
    expect(u?.permissions).toEqual(['leads.read'])
  })

  it('null si falta id o email', () => {
    expect(normalizeStoredUser({ name: 'A' })).toBeNull()
    expect(normalizeStoredUser(null)).toBeNull()
  })
})

describe('authStore', () => {
  it('setSession persiste mc_token, mc_refresh y mc_user', () => {
    useAuthStore.getState().setSession(
      { id: 'u1', name: 'A', email: 'a@b.com', roles: [], permissions: ['leads.read'] },
      'access-123',
      'refresh-456',
    )
    expect(localStorage.getItem('mc_token')).toBe('access-123')
    expect(localStorage.getItem('mc_refresh')).toBe('refresh-456')
    expect(JSON.parse(localStorage.getItem('mc_user')!).id).toBe('u1')
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
  })

  it('clearSession limpia los 3 keys', () => {
    useAuthStore.getState().setSession(
      { id: 'u1', name: 'A', email: 'a@b.com', roles: [], permissions: [] },
      'a',
      'r',
    )
    useAuthStore.getState().clearSession()
    expect(localStorage.getItem('mc_token')).toBeNull()
    expect(localStorage.getItem('mc_refresh')).toBeNull()
    expect(localStorage.getItem('mc_user')).toBeNull()
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('updateUser actualiza mc_user y el estado', () => {
    useAuthStore.getState().setSession(
      { id: 'u1', name: 'A', email: 'a@b.com', roles: [], permissions: [] },
      'a',
      'r',
    )
    useAuthStore.getState().updateUser({ id: 'u1', name: 'B', email: 'a@b.com', roles: [], permissions: ['x'] })
    expect(useAuthStore.getState().user?.name).toBe('B')
    expect(JSON.parse(localStorage.getItem('mc_user')!).name).toBe('B')
  })
})

describe('authUserToSessionUser', () => {
  it('mapea AuthUser a SessionUser', () => {
    const au: AuthUser = {
      id: 'u1', email: 'a@b.com', firstName: 'A', middleName: null, lastName: 'B',
      secondLastName: null, fullName: 'A B',
      roles: [{ id: 'r1', name: 'X', slug: 'x' }], permissions: ['leads.read'],
    }
    const su = authUserToSessionUser(au)
    expect(su.name).toBe('A B')
    expect(su.roles).toEqual([{ id: 'r1', name: 'X', slug: 'x' }])
    expect(su.permissions).toEqual(['leads.read'])
  })
})