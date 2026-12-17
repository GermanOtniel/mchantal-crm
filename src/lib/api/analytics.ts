import { api } from '@/lib/axios'

export type KpiCard = {
  value: number
  previousValue: number
  changePercent: number | null
}

export type OverviewKpis = {
  leadsToday: KpiCard
  leadsThisWeek: KpiCard
  leadsThisMonth: KpiCard
  conversionRate: KpiCard
}

export type OriginSlice = {
  origin: string
  count: number
}

export type CampaignPerformance = {
  campaignId: string
  campaignName: string
  campaignSlug: string
  enrollments: number
  conversions: number
  conversionRate: number
}

export type DailyPoint = {
  date: string
  enrollments: number
  conversions: number
  conversionRate: number
}

export async function fetchOverviewKpis(): Promise<OverviewKpis> {
  const { data } = await api.get<OverviewKpis>('/v1/analytics/overview/kpis')
  return data
}

export async function fetchOverviewCharts(params: {
  from?: string
  to?: string
  topN?: number
}): Promise<{ origins: OriginSlice[]; campaigns: CampaignPerformance[] }> {
  const { data } = await api.get<{ origins: OriginSlice[]; campaigns: CampaignPerformance[] }>(
    '/v1/analytics/overview/charts',
    { params }
  )
  return data
}

export async function fetchCampaignsTable(params: {
  from?: string
  to?: string
  page?: number
  limit?: number
}): Promise<{ items: CampaignPerformance[]; page: number; limit: number }> {
  const { data } = await api.get<{ items: CampaignPerformance[]; page: number; limit: number }>(
    '/v1/analytics/overview/campaigns',
    { params }
  )
  return data
}

export async function fetchCampaignAnalyticsKpis(campaignId: string): Promise<OverviewKpis> {
  const { data } = await api.get<OverviewKpis>(`/v1/analytics/campaigns/${campaignId}/kpis`)
  return data
}

/* ─── Contadores de costo WhatsApp (Fase 3) ─────────────────────────────── */

export type WhatsappCategorySpend = {
  category: string
  count: number
  mxn: number | null
}

export type WhatsappUsage = {
  period: { from: string; to: string }
  outbound: {
    sent: number
    delivered: number
    charged: number
    free: number
    unclassified: number
  }
  templates: { sent: number; delivered: number; charged: number }
  spendEstimate: { mxn: number; byCategory: WhatsappCategorySpend[] }
}

export type WhatsappMetaUsage = {
  granularity: 'DAILY'
  volume: number
  cost: number
  byDay: Array<{ date: string; volume: number; cost: number }>
}

export async function fetchWhatsappUsage(params: { month?: string }): Promise<WhatsappUsage> {
  const { data } = await api.get<WhatsappUsage>('/v1/analytics/whatsapp-usage', { params })
  return data
}

/** 503 META_USAGE_UNAVAILABLE (env/tokens faltantes o rechazo de Meta) se propaga. */
export async function fetchWhatsappMetaUsage(params: {
  from: string
  to: string
}): Promise<WhatsappMetaUsage> {
  const { data } = await api.get<WhatsappMetaUsage>('/v1/analytics/whatsapp-meta-usage', {
    params,
  })
  return data
}

export async function fetchCampaignAnalyticsCharts(
  campaignId: string,
  params: { from?: string; to?: string },
): Promise<{ origins: OriginSlice[]; daily: DailyPoint[] }> {
  const { data } = await api.get<{ origins: OriginSlice[]; daily: DailyPoint[] }>(
    `/v1/analytics/campaigns/${campaignId}/charts`,
    { params }
  )
  return data
}

export function defaultDateRange() {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - 30)
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  }
}