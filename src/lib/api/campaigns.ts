import { api } from '@/lib/axios'
import type { FlowDefinition } from '@/components/campaigns/flow/flowValidator'

export type Campaign = {
  id: string
  slug: string
  name: string
  entryMessage: string
  flowDefinition: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export type CreateCampaignPayload = {
  name: string
  entryMessage: string
  flowDefinition?: Record<string, unknown>
}
export type UpdateCampaignPayload = Partial<{
  name: string
  entryMessage: string
  flowDefinition: Record<string, unknown>
}>

export async function fetchCampaigns(): Promise<Campaign[]> {
  const { data } = await api.get<{ campaigns: Campaign[] }>('/v1/campaigns')
  return data.campaigns
}

export async function fetchCampaign(id: string): Promise<Campaign> {
  const { data } = await api.get<Campaign>(`/v1/campaigns/${id}`)
  return data
}

export async function createCampaign(payload: CreateCampaignPayload): Promise<Campaign> {
  const { data } = await api.post<Campaign>('/v1/campaigns', payload)
  return data
}

export async function updateCampaign(id: string, payload: UpdateCampaignPayload): Promise<Campaign> {
  const { data } = await api.patch<Campaign>(`/v1/campaigns/${id}`, payload)
  return data
}

/** Flujo inicial: una bienvenida con 2 botones sin destino (el usuario añade hijas/cierres). */
export const DEFAULT_FLOW: FlowDefinition = {
  entryNodeId: 'welcome',
  nodes: {
    welcome: {
      id: 'welcome',
      type: 'interactive_buttons',
      body: 'Hola {{folio}}, ¿qué te trae aquí?',
      buttons: [
        { id: 'comprar', title: 'Quiero comprar' },
        { id: 'info', title: 'Solo información' },
      ],
      transitions: { comprar: '', info: '' },
      onFreeText: 'reprompt',
    },
  },
}