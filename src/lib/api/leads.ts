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
  campaignId?: string
  status?: string
  executiveId?: string
  q?: string
}

export async function fetchLeads(params: FetchLeadsParams = {}): Promise<LeadsPageResult> {
  const { data } = await api.get<LeadsPageResult>('/v1/leads', {
    params: {
      page: params.page,
      campaignId: params.campaignId,
      status: params.status,
      executiveId: params.executiveId,
      q: params.q,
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