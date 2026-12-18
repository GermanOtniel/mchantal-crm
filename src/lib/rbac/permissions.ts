export const SUPER_ADMIN_ROLE_SLUG = 'super-admin'

export const PERMISSIONS = {
  ROLES_MANAGE: 'roles.manage',
  USERS_MANAGE: 'users.manage',
  CAMPAIGNS_MANAGE: 'campaigns.manage',
  MATCHER_DICTIONARIES_MANAGE: 'matcher_dictionaries.manage',
  MATCHER_DICTIONARIES_READ: 'matcher_dictionaries.read',
  LEADS_READ: 'leads.read',
  LEADS_READ_ALL: 'leads.read.all',
  LEADS_FILTER_CAMPAIGN: 'leads.filter.campaign',
  LEADS_FILTER_STATUS: 'leads.filter.status',
  LEADS_FILTER_ASSIGNMENT: 'leads.filter.assignment',
  LEADS_CLEAR_NEEDS_REPLY: 'leads.clear_needs_reply',
  LEADS_VIEW: 'leads.view',
  LEADS_ATTEND: 'leads.attend',
  LEADS_REASSIGN: 'leads.reassign',
  LEADS_CHANGE_STATUS: 'leads.change_status',
  ANALYTICS_READ: 'analytics.read',
  WHATSAPP_TEMPLATES_MANAGE: 'whatsapp_templates.manage',
  WHATSAPP_TEMPLATES_SEND: 'whatsapp_templates.send',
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