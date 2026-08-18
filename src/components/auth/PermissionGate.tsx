import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { usePermission } from '@/hooks/usePermission'
import type { PermissionKey } from '@/lib/rbac/permissions'

interface PermissionGateProps {
  permission: PermissionKey | PermissionKey[]
  children: ReactNode
  fallback?: ReactNode
}

export function PermissionGate({
  permission,
  children,
  fallback = null,
}: PermissionGateProps) {
  const allowed = usePermission(permission)
  return allowed ? <>{children}</> : <>{fallback}</>
}

interface RequirePermissionProps {
  permission: PermissionKey | PermissionKey[]
  children: ReactNode
  redirectTo?: string
}

export function RequirePermission({
  permission,
  children,
  redirectTo = '/dashboard',
}: RequirePermissionProps) {
  const allowed = usePermission(permission)
  if (!allowed) return <Navigate to={redirectTo} replace />
  return <>{children}</>
}
