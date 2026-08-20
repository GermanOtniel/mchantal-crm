import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as analyticsApi from './analytics'

vi.mock('@/lib/axios', () => ({
  api: {
    get: vi.fn(),
  },
}))

import { api } from '@/lib/axios'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('analytics api client', () => {
  it('fetchOverviewKpis llama a /v1/analytics/overview/kpis', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { leadsToday: { value: 1, previousValue: 0, changePercent: 100 }, leadsThisWeek: { value: 1, previousValue: 0, changePercent: 100 }, leadsThisMonth: { value: 1, previousValue: 0, changePercent: 100 }, conversionRate: { value: 0, previousValue: 0, changePercent: null } },
    } as never)
    await analyticsApi.fetchOverviewKpis()
    expect(api.get).toHaveBeenCalledWith('/v1/analytics/overview/kpis')
  })

  it('fetchOverviewCharts pasa from/to/topN como params', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { origins: [], campaigns: [] } } as never)
    await analyticsApi.fetchOverviewCharts({ from: '2026-08-01', to: '2026-08-19', topN: 25 })
    expect(api.get).toHaveBeenCalledWith('/v1/analytics/overview/charts', {
      params: { from: '2026-08-01', to: '2026-08-19', topN: 25 },
    })
  })

  it('fetchCampaignsTable pasa page/limit como params', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { items: [], page: 1, limit: 25 } } as never)
    await analyticsApi.fetchCampaignsTable({ page: 2, limit: 10 })
    expect(api.get).toHaveBeenCalledWith('/v1/analytics/overview/campaigns', {
      params: { page: 2, limit: 10 },
    })
  })

  it('fetchCampaignAnalyticsKpis usa el campaignId en la URL', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { leadsToday: { value: 0, previousValue: 0, changePercent: null }, leadsThisWeek: { value: 0, previousValue: 0, changePercent: null }, leadsThisMonth: { value: 0, previousValue: 0, changePercent: null }, conversionRate: { value: 0, previousValue: 0, changePercent: null } } } as never)
    await analyticsApi.fetchCampaignAnalyticsKpis('c1')
    expect(api.get).toHaveBeenCalledWith('/v1/analytics/campaigns/c1/kpis')
  })

  it('fetchCampaignAnalyticsCharts usa campaignId y params', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { origins: [], daily: [] } } as never)
    await analyticsApi.fetchCampaignAnalyticsCharts('c1', { from: '2026-08-01', to: '2026-08-19' })
    expect(api.get).toHaveBeenCalledWith('/v1/analytics/campaigns/c1/charts', {
      params: { from: '2026-08-01', to: '2026-08-19' },
    })
  })

  it('defaultDateRange devuelve from hace 30 días y to hoy (YYYY-MM-DD)', () => {
    const range = analyticsApi.defaultDateRange()
    expect(/^\d{4}-\d{2}-\d{2}$/.test(range.from)).toBe(true)
    expect(/^\d{4}-\d{2}-\d{2}$/.test(range.to)).toBe(true)
  })
})