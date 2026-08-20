import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AnalyticsPage } from './AnalyticsPage'
import * as analyticsApi from '@/lib/api/analytics'
import type { OverviewKpis, CampaignPerformance } from '@/lib/api/analytics'

vi.mock('react-router-dom', async (orig) => {
  const actual = await orig<typeof import('react-router-dom')>()
  return { ...actual, useNavigate: vi.fn() }
})

// recharts en jsdom no tiene dimensiones; stub mínimo.
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
  PieChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Pie: () => <div data-testid="pie" />,
  Cell: () => <div />,
  Tooltip: () => <div />,
}))

import { useNavigate } from 'react-router-dom'

vi.mock('@/lib/api/analytics', () => ({
  fetchOverviewKpis: vi.fn(),
  fetchOverviewCharts: vi.fn(),
  fetchCampaignsTable: vi.fn(),
  fetchCampaignAnalyticsKpis: vi.fn(),
  fetchCampaignAnalyticsCharts: vi.fn(),
  defaultDateRange: () => ({ from: '2026-07-20', to: '2026-08-19' }),
}))

const kpis: OverviewKpis = {
  leadsToday: { value: 10, previousValue: 5, changePercent: 100 },
  leadsThisWeek: { value: 40, previousValue: 30, changePercent: 33.3 },
  leadsThisMonth: { value: 120, previousValue: 60, changePercent: 100 },
  conversionRate: { value: 20, previousValue: 15, changePercent: 5 },
}

const campaigns: CampaignPerformance[] = [
  { campaignId: 'c1', campaignName: 'Demo', campaignSlug: 'demo', enrollments: 10, conversions: 2, conversionRate: 20 },
]

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <AnalyticsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(analyticsApi.fetchOverviewKpis).mockResolvedValue(kpis)
  vi.mocked(analyticsApi.fetchOverviewCharts).mockResolvedValue({
    origins: [{ origin: 'Facebook', count: 7 }, { origin: 'unknown', count: 3 }],
    campaigns,
  })
  vi.mocked(analyticsApi.fetchCampaignsTable).mockResolvedValue({ items: campaigns, page: 1, limit: 25 })
  vi.mocked(useNavigate).mockReturnValue(vi.fn())
})

describe('AnalyticsPage', () => {
  it('muestra las 4 tarjetas KPI con sus valores', async () => {
    renderPage()
    expect(await screen.findByText('Leads hoy')).toBeInTheDocument()
    expect(screen.getByText('Leads esta semana')).toBeInTheDocument()
    expect(screen.getByText('Leads este mes')).toBeInTheDocument()
    expect(screen.getByText('Conversión (30d)')).toBeInTheDocument()
    expect(screen.getAllByText('10').length).toBeGreaterThan(0)
  })

  it('changePercent positivo se renderiza en color esmeralda', async () => {
    renderPage()
    await screen.findByText('Leads hoy')
    const changeEls = screen.getAllByText(/\+100\.0% vs periodo anterior/)
    expect(changeEls.length).toBeGreaterThan(0)
    for (const el of changeEls) {
      expect(el.className).toContain('text-emerald-600')
    }
  })

  it('muestra la leyenda de orígenes con conteo y porcentaje', async () => {
    renderPage()
    expect(await screen.findByText('Facebook')).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
    expect(screen.getByText('(70.0%)')).toBeInTheDocument()
  })

  it('click en una fila de campaña navega al drill-down', async () => {
    const user = userEvent.setup()
    const navigate = vi.fn()
    vi.mocked(useNavigate).mockReturnValue(navigate)
    renderPage()
    const demoBtn = await screen.findByRole('button', { name: /Demo/ })
    await user.click(demoBtn)
    expect(navigate).toHaveBeenCalledWith('/analytics/campaigns/c1')
  })

  it('muestra "Sin datos" cuando no hay orígenes en el rango', async () => {
    vi.mocked(analyticsApi.fetchOverviewCharts).mockResolvedValue({ origins: [], campaigns: [] })
    renderPage()
    expect(await screen.findByText('Sin datos', undefined, { timeout: 2000 })).toBeInTheDocument()
  })

  it('no muestra botones de paginación Anterior/Siguiente en la tabla de campañas', async () => {
    renderPage()
    await screen.findByText('Todas las campañas')
    expect(screen.queryByRole('button', { name: /Anterior/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Siguiente/ })).not.toBeInTheDocument()
  })
})