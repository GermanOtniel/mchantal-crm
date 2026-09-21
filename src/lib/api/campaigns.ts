import { api } from '@/lib/axios'
import type { FlowDefinition } from '@/components/campaigns/flow/flowValidator'

export type Campaign = {
  id: string
  slug: string
  name: string
  entryMessage: string
  flowDefinition: Record<string, unknown>
  origins: string[]
  kind: 'base' | 'normal'
  createdAt: string
  updatedAt: string
}

export type CreateCampaignPayload = {
  name: string
  entryMessage?: string
  flowDefinition?: Record<string, unknown>
  origins?: string[]
  kind?: 'base' | 'normal'
}
export type UpdateCampaignPayload = Partial<{
  name: string
  entryMessage: string
  flowDefinition: Record<string, unknown>
  origins: string[]
}>

export async function fetchCampaigns(): Promise<Campaign[]> {
  const { data } = await api.get<{ campaigns: Campaign[] }>('/v1/campaigns')
  return data.campaigns
}

export async function fetchCampaign(id: string): Promise<Campaign> {
  const { data } = await api.get<Campaign>(`/v1/campaigns/${id}`)
  return data
}

export type CampaignWarning = {
  field: string
  code: string
  message: string
  severity?: 'error' | 'warning'
}

/** Respuesta de create/update: la campaña + warnings no bloqueantes del backend. */
export type CampaignSaveResponse = Campaign & {
  warnings?: CampaignWarning[]
}

export async function createCampaign(payload: CreateCampaignPayload): Promise<CampaignSaveResponse> {
  const { data } = await api.post<CampaignSaveResponse>('/v1/campaigns', payload)
  return data
}

export async function updateCampaign(id: string, payload: UpdateCampaignPayload): Promise<CampaignSaveResponse> {
  const { data } = await api.patch<CampaignSaveResponse>(`/v1/campaigns/${id}`, payload)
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

export const PLATFORM_ORIGIN_PARAM_KEY = 'origin'

/** Construye la URL pública de captura para una campaña con params opcionales. */
export function buildCampaignUrl(
  baseUrl: string,
  slug: string,
  params: Record<string, string>,
): string {
  const url = `${baseUrl.replace(/\/$$/, '')}/go/${encodeURIComponent(slug)}`
  const qs = new URLSearchParams(params).toString()
  return qs ? `${url}?${qs}` : url
}

/** Una URL de captura por plataforma: /go/:slug?origin=<valor>. */
export function buildPlatformUrls(
  baseUrl: string,
  slug: string,
  platforms: string[],
): { platform: string; url: string }[] {
  return platforms.map((platform) => ({
    platform,
    url: buildCampaignUrl(baseUrl, slug, { [PLATFORM_ORIGIN_PARAM_KEY]: platform }),
  }))
}