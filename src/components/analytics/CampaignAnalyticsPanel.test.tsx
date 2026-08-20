import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CampaignAnalyticsPanel } from './CampaignAnalyticsPanel'
import * as analyticsApi from '@/lib/api/analytics'
import type { OverviewKpis } from '@/lib/api/analytics'

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="rc">{children}</div>
  ),
  BarChart: ({ children }: { children: React.ReactNode }) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => <div data-testid="bar" />,
  PieChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Pie: () => <div data-testid="pie" />,
  Cell: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  Tooltip: () => <div />,
}))

vi.mock('@/lib/api/analytics', () => ({
  fetchCampaignAnalyticsKpis: vi.fn(),
  fetchCampaignAnalyticsCharts: vi.fn(),
  fetchOverviewKpis: vi.fn(),
  fetchOverviewCharts: vi.fn(),
  fetchCampaignsTable: vi.fn(),
  defaultDateRange: () => ({ from: '2026-07-20', to: '2026-08-19' }),
}))

const kpis: OverviewKpis = {
  leadsToday: { value: 3, previousValue: 1, changePercent: 200 },
  leadsThisWeek: { value: 12, previousValue: 8, changePercent: 50 },
  leadsThisMonth: { value: 40, previousValue: 20, changePercent: 100 },
  conversionRate: { value: 25, previousValue: 10, changePercent: 15 },
}

function renderPanel(campaignId = 'c1') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <CampaignAnalyticsPanel campaignId={campaignId} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(analyticsApi.fetchCampaignAnalyticsKpis).mockResolvedValue(kpis)
  vi.mocked(analyticsApi.fetchCampaignAnalyticsCharts).mockResolvedValue({
    origins: [{ origin: 'Facebook', count: 5 }, { origin: 'Instagram', count: 3 }],
    daily: [
      { date: '2026-08-18', enrollments: 4, conversions: 1, conversionRate: 25 },
      { date: '2026-08-19', enrollments: 6, conversions: 2, conversionRate: 33.3 },
    ],
  })
})

describe('CampaignAnalyticsPanel', () => {
  it('muestra los 4 KPIs de la campaña', async () => {
    renderPanel('c1')
    expect(await screen.findByText('Leads hoy')).toBeInTheDocument()
    expect(screen.getByText('Leads esta semana')).toBeInTheDocument()
    expect(screen.getByText('Leads este mes')).toBeInTheDocument()
    expect(screen.getByText('Conversión (30d)')).toBeInTheDocument()
    expect(analyticsApi.fetchCampaignAnalyticsKpis).toHaveBeenCalledWith('c1')
  })

  it('muestra la leyenda de orígenes de la campaña', async () => {
    renderPanel('c1')
    expect(await screen.findByText('Facebook')).toBeInTheDocument()
    expect(screen.getByText('Instagram')).toBeInTheDocument()
    expect(analyticsApi.fetchCampaignAnalyticsCharts).toHaveBeenCalledWith('c1', expect.anything())
  })

  it('renderiza la gráfica de barras diaria', async () => {
    renderPanel('c1')
    expect(await screen.findByTestId('bar-chart')).toBeInTheDocument()
  })
})