import { useShallow } from 'zustand/react/shallow'
import { useAuthStore } from '@/store/authStore'
import { hasPermission, type PermissionKey } from '@/lib/rbac/permissions'

const EMPTY_PERMISSIONS: string[] = []
const EMPTY_ROLE_SLUGS: string[] = []

export function usePermission(key: PermissionKey | PermissionKey[]): boolean {
  const permissions = useAuthStore((s) => s.user?.permissions)
  return hasPermission(permissions, key)
}

export function usePermissions(): string[] {
  return useAuthStore(
    useShallow((s) => s.user?.permissions ?? EMPTY_PERMISSIONS),
  )
}

export function useHasRoleSlug(slug: string): boolean {
  return useAuthStore(
    (s) => s.user?.roles?.some((r) => r.slug === slug) ?? false,
  )
}

export function useRoleSlugs(): string[] {
  return useAuthStore(
    useShallow((s) => s.user?.roles?.map((r) => r.slug) ?? EMPTY_ROLE_SLUGS),
  )
}
