import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CampaignsListPage } from './CampaignsListPage'
import * as campaignsApi from '@/lib/api/campaigns'
import type { Campaign } from '@/lib/api/campaigns'

vi.mock('@/lib/api/campaigns', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api/campaigns')>()
  return { ...actual, fetchCampaigns: vi.fn() }
})

function mkCampaign(over: Partial<Campaign> = {}): Campaign {
  return {
    id: 'c1',
    slug: 'demo',
    name: 'Demo',
    entryMessage: 'Hola {{folio}}',
    flowDefinition: { nodes: {} },
    origins: ['Facebook', 'Instagram'],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...over,
  }
}

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <CampaignsListPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('CampaignsListPage — columna Plataformas', () => {
  it('muestra el conteo de plataformas y el primer badge', async () => {
    vi.mocked(campaignsApi.fetchCampaigns).mockResolvedValue([mkCampaign()])
    renderPage()
    await waitFor(() => expect(screen.getByText('Plataformas')).toBeInTheDocument())
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('Facebook')).toBeInTheDocument()
  })

  it('campaña sin orígenes muestra 0', async () => {
    vi.mocked(campaignsApi.fetchCampaigns).mockResolvedValue([mkCampaign({ origins: [] })])
    renderPage()
    await waitFor(() => expect(screen.getByText('Plataformas')).toBeInTheDocument())
    expect(screen.getByText('0')).toBeInTheDocument()
  })
})