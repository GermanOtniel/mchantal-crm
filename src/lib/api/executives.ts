import { api } from '@/lib/axios'

export type Executive = {
  id: string
  fullName: string
  email: string
  isActive: boolean
  coverage: Record<string, string[]>
  lastAssignedAt: string | null
}

export type UpdateExecutivePayload = {
  isActive?: boolean
  coverage?: Record<string, string[]>
}

export async function fetchExecutives(): Promise<Executive[]> {
  const { data } = await api.get<{ executives: Executive[] }>('/v1/executives')
  return data.executives
}

export async function updateExecutive(id: string, payload: UpdateExecutivePayload): Promise<Executive> {
  const { data } = await api.patch<Executive>(`/v1/executives/${id}`, payload)
  return data
}