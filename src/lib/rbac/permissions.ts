export const SUPER_ADMIN_ROLE_SLUG = 'super-admin'

export const PERMISSIONS = {
  WHATSAPP_CONVERSATIONS_READ: 'whatsapp.conversations.read',
  WHATSAPP_MESSAGES_SEND: 'whatsapp.messages.send',
  ROLES_MANAGE: 'roles.manage',
  USERS_MANAGE: 'users.manage',
  CAMPAIGNS_MANAGE: 'campaigns.manage',
  LEADS_READ: 'leads.read',
  LEADS_ASSIGNABLE: 'leads.assignable',
  LEADS_INBOX_ASSIGNED: 'leads.inbox.assigned',
  LEADS_REASSIGN: 'leads.reassign',
  ANALYTICS_READ: 'analytics.read',
} as const

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

export function hasPermission(
  permissions: string[] | undefined,
  key: PermissionKey | PermissionKey[],
): boolean {
  if (!permissions?.length) return false
  const keys = Array.isArray(key) ? key : [key]
  return keys.some((k) => permissions.includes(k))
}

export function hasAnyPermission(
  permissions: string[] | undefined,
  keys: PermissionKey[],
): boolean {
  return hasPermission(permissions, keys)
}
