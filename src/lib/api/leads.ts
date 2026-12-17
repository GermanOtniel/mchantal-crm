import { api } from '@/lib/axios'

export type Lead = {
  id: string
  folio: string | null
  campaignId: string
  campaignName: string
  contactWaId: string
  contactName: string | null
  answers: Record<string, string>
  assignmentMode: 'executive' | 'pool' | 'manual' | null
  assignedExecutiveId: string | null
  assignedExecutiveName: string | null
  assignedAt: string | null
  enrolledAt: string
  status: string
  needsReply: boolean
  lastMessageReceivedAt: string | null
}

export type LeadsPageResult = {
  items: Lead[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export type LeadFilterOptions = {
  campaigns: { id: string; name: string }[]
  executives: { id: string; fullName: string }[]
}

export type FetchLeadsParams = {
  page?: number
  pageSize?: number
  campaignId?: string
  status?: string
  assignment?: string
  q?: string
  needsReply?: boolean
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export async function fetchLeads(params: FetchLeadsParams = {}): Promise<LeadsPageResult> {
  const { data } = await api.get<LeadsPageResult>('/v1/leads', {
    params: {
      page: params.page,
      pageSize: params.pageSize,
      campaignId: params.campaignId,
      status: params.status,
      assignment: params.assignment,
      q: params.q,
      needsReply: params.needsReply,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
    },
  })
  return data
}

export async function fetchLeadFilterOptions(): Promise<LeadFilterOptions> {
  const { data } = await api.get<LeadFilterOptions>('/v1/leads/filter-options')
  return data
}

export async function clearNeedsReply(leadId: string): Promise<void> {
  await api.post(`/v1/leads/${leadId}/clear-needs-reply`)
}

export async function fetchUnreadCount(): Promise<number> {
  const { data } = await api.get<{ count: number }>('/v1/leads/unread-count')
  return data.count
}

export type LeadQAItem = { storeAs: string; prompt: string; value: string }

/** Ventana de servicio de 24 h de WhatsApp (customer service window). */
export type CustomerWindow = {
  status: 'open' | 'closing' | 'closed' | 'never'
  lastInboundAt: string | null
  expiresAt: string | null
  remainingMs: number
}

/** Candado de costo de plantillas (design 2026-12-15). */
export type TemplateLock = {
  blocked: boolean
  cooldownExpiresAt: string | null
  dailyRemaining: number | null
}

export type LeadDetail = {
  id: string
  folio: string | null
  campaignId: string
  campaignName: string
  contact: { name: string | null; waId: string }
  status: string
  assignedExecutive: { id: string; fullName: string } | null
  needsReply: boolean
  enrolledAt: string
  flowState: 'active' | 'paused' | 'completed' | null
  conversationId: string | null
  messagingWindow: CustomerWindow
  templateLock?: TemplateLock
  messageStats?: LeadMessageStats | null
  answers: LeadQAItem[]
  siblings: { campaignName: string; assignedExecutiveName: string }[]
}
export type LeadMessageStats = {
  outboundSent: number
  delivered: number
  charged: number
  templatesSent: number
  templateSpendMxn: number
}
export type LeadEvent = {
  id: string
  leadId: string
  type: 'status_change' | 'reassignment' | 'needs_reply_cleared' | 'enrolled' | 'message_milestone'
  fromValue: string | null
  toValue: string | null
  reason: string | null
  milestoneKind: string | null
  actorUserId: string | null
  createdAt: string
}
export type LeadExecutive = { userId: string; fullName: string; activeLeads: number }

export async function fetchLead(id: string): Promise<LeadDetail> {
  const { data } = await api.get<LeadDetail>(`/v1/leads/${id}`)
  return data
}
export async function fetchLeadTimeline(id: string): Promise<LeadEvent[]> {
  const { data } = await api.get<{ items: LeadEvent[] }>(`/v1/leads/${id}/timeline`)
  return data.items
}
export async function reassignLead(id: string, input: { assigneeUserId: string | null; reason: string }): Promise<void> {
  await api.post(`/v1/leads/${id}/reassign`, input)
}
export async function changeLeadStatus(id: string, input: { status: string; reason: string }): Promise<void> {
  await api.post(`/v1/leads/${id}/status`, input)
}
export async function resumeLeadFlow(id: string): Promise<void> {
  await api.post(`/v1/leads/${id}/resume-flow`)
}
export async function fetchLeadExecutives(id: string): Promise<LeadExecutive[]> {
  const { data } = await api.get<{ items: LeadExecutive[] }>(`/v1/leads/${id}/executives`)
  return data.items
}