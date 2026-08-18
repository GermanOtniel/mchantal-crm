import { afterEach, describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useAuthStore } from '@/store/authStore'
import { usePermission, usePermissions, useHasRoleSlug, useRoleSlugs } from './usePermission'

afterEach(() => {
  useAuthStore.setState({ user: null })
})

function setUser(permissions: string[], roles: { id: string; name: string; slug: string }[] = []) {
  useAuthStore.setState({
    user: { id: 'u1', name: 'A', email: 'a@b.com', roles, permissions },
  })
}

describe('usePermission', () => {
  it('true si el permiso está presente', () => {
    setUser(['leads.read'])
    const { result } = renderHook(() => usePermission('leads.read'))
    expect(result.current).toBe(true)
  })

  it('false si el permiso no está', () => {
    setUser(['roles.manage'])
    const { result } = renderHook(() => usePermission('leads.read'))
    expect(result.current).toBe(false)
  })

  it('acepta array (OR)', () => {
    setUser(['leads.inbox.assigned'])
    const { result } = renderHook(() => usePermission(['leads.read', 'leads.inbox.assigned']))
    expect(result.current).toBe(true)
  })

  it('false sin usuario', () => {
    useAuthStore.setState({ user: null })
    const { result } = renderHook(() => usePermission('leads.read'))
    expect(result.current).toBe(false)
  })
})

describe('usePermissions / useHasRoleSlug / useRoleSlugs', () => {
  it('usePermissions devuelve el array', () => {
    setUser(['leads.read', 'roles.manage'])
    const { result } = renderHook(() => usePermissions())
    expect(result.current).toEqual(['leads.read', 'roles.manage'])
  })

  it('useHasRoleSlug detecta el rol', () => {
    setUser([], [{ id: 'r1', name: 'Super Admin', slug: 'super-admin' }])
    const { result } = renderHook(() => useHasRoleSlug('super-admin'))
    expect(result.current).toBe(true)
  })

  it('useRoleSlugs devuelve los slugs', () => {
    setUser([], [
      { id: 'r1', name: 'Super Admin', slug: 'super-admin' },
      { id: 'r2', name: 'General Admin', slug: 'general-admin' },
    ])
    const { result } = renderHook(() => useRoleSlugs())
    expect(result.current).toEqual(['super-admin', 'general-admin'])
  })
})