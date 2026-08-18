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
}

export async function fetchLeads(): Promise<Lead[]> {
  const { data } = await api.get<{ leads: Lead[] }>('/v1/leads')
  return data.leads
}