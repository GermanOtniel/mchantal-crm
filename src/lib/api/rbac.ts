import { api } from '@/lib/axios'

export interface Permission {
  id: string
  key: string
  module: string
  description: string
}

export interface Role {
  id: string
  name: string
  slug: string
  description: string | null
  isSystem: boolean
  permissions: Permission[]
}

export interface UserWithRoles {
  id: string
  email: string
  fullName: string
  roles: { id: string; name: string; slug: string }[]
}

export async function fetchPermissions(): Promise<Permission[]> {
  const { data } = await api.get<{ permissions: Permission[] }>('/v1/rbac/permissions')
  return data.permissions
}

export async function fetchRoles(): Promise<Role[]> {
  const { data } = await api.get<{ roles: Role[] }>('/v1/rbac/roles')
  return data.roles
}

export async function createRole(payload: {
  name: string
  slug?: string
  description?: string | null
  permissionKeys: string[]
}): Promise<Role> {
  const { data } = await api.post<{ role: Role }>('/v1/rbac/roles', payload)
  return data.role
}

export async function updateRole(
  id: string,
  payload: { name?: string; description?: string | null },
): Promise<Role> {
  const { data } = await api.patch<{ role: Role }>(`/v1/rbac/roles/${id}`, payload)
  return data.role
}

export async function deleteRole(id: string): Promise<void> {
  await api.delete(`/v1/rbac/roles/${id}`)
}

export async function setRolePermissions(
  id: string,
  permissionKeys: string[],
): Promise<Role> {
  const { data } = await api.put<{ role: Role }>(`/v1/rbac/roles/${id}/permissions`, {
    permissionKeys,
  })
  return data.role
}

export async function fetchUsersWithRoles(): Promise<UserWithRoles[]> {
  const { data } = await api.get<{ users: UserWithRoles[] }>('/v1/rbac/users')
  return data.users
}

export async function setUserRoles(
  userId: string,
  roleIds: string[],
): Promise<{ id: string; name: string; slug: string }[]> {
  const { data } = await api.put<{ roles: { id: string; name: string; slug: string }[] }>(
    `/v1/rbac/users/${userId}/roles`,
    { roleIds },
  )
  return data.roles
}