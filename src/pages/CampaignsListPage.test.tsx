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

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>()
  return { ...actual, useNavigate: () => mockNavigate }
})

function mkCampaign(over: Partial<Campaign> = {}): Campaign {
  return {
    id: 'c1',
    slug: 'demo',
    name: 'Demo',
    entryMessage: 'Hola {{folio}}',
    flowDefinition: { nodes: {} },
    origins: ['Facebook', 'Instagram'],
    kind: 'normal',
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
    await waitFor(() => expect(screen.getAllByText('Plataformas').at(0)).toBeInTheDocument())
    expect(screen.getAllByText('2').at(0)).toBeInTheDocument()
    expect(screen.getAllByText('Facebook').at(0)).toBeInTheDocument()
  })

  it('campaña sin orígenes muestra 0', async () => {
    vi.mocked(campaignsApi.fetchCampaigns).mockResolvedValue([mkCampaign({ origins: [] })])
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Plataformas').at(0)).toBeInTheDocument())
    expect(screen.getAllByText('0').at(0)).toBeInTheDocument()
  })
})

describe('CampaignsListPage — campaña base', () => {
  it('muestra banner de aviso cuando no hay campaña base', async () => {
    vi.mocked(campaignsApi.fetchCampaigns).mockResolvedValue([mkCampaign({ kind: 'normal' })])
    renderPage()
    expect(await screen.findAllByText(/No hay campaña base configurada/i).then(els => els[0])).toBeInTheDocument()
  })

  it('no muestra banner cuando existe una campaña base', async () => {
    vi.mocked(campaignsApi.fetchCampaigns).mockResolvedValue([
      mkCampaign({ id: 'b1', kind: 'base', name: 'Base', entryMessage: '', origins: [] }),
      mkCampaign({ id: 'c1', kind: 'normal' }),
    ])
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Demo').at(0)).toBeInTheDocument())
    expect(screen.queryByText(/No hay campaña base configurada/i)).not.toBeInTheDocument()
  })

  it('muestra badge Base en la fila de la campaña base', async () => {
    vi.mocked(campaignsApi.fetchCampaigns).mockResolvedValue([
      mkCampaign({ id: 'b1', kind: 'base', name: 'Orphans fallback', entryMessage: '', origins: [] }),
    ])
    renderPage()
    expect(await screen.findAllByText('Orphans fallback').then(els => els[0])).toBeInTheDocument()
    expect(screen.getAllByText('Base').at(0)).toBeInTheDocument()
  })

  it('botón Nueva campaña lleva a ?kind=base cuando no hay base', async () => {
    vi.mocked(campaignsApi.fetchCampaigns).mockResolvedValue([mkCampaign({ kind: 'normal' })])
    renderPage()
    await screen.findAllByText('Demo').then(els => els[0])
    const btn = screen.getAllByRole('button', { name: /Nueva campaña/i }).at(0)
    btn.click()
    expect(mockNavigate).toHaveBeenCalledWith('/campaigns/new?kind=base')
  })

  it('botón Nueva campaña lleva a /campaigns/new cuando ya hay base', async () => {
    vi.mocked(campaignsApi.fetchCampaigns).mockResolvedValue([
      mkCampaign({ id: 'b1', kind: 'base', name: 'Orphans fallback', entryMessage: '', origins: [] }),
    ])
    renderPage()
    await screen.findAllByText('Orphans fallback').then(els => els[0])
    const btn = screen.getAllByRole('button', { name: /Nueva campaña/i }).at(0)
    btn.click()
    expect(mockNavigate).toHaveBeenCalledWith('/campaigns/new')
  })

  it('el banner tiene un enlace "Crear campaña base" que navega a ?kind=base', async () => {
    vi.mocked(campaignsApi.fetchCampaigns).mockResolvedValue([mkCampaign({ kind: 'normal' })])
    renderPage()
    const link = await screen.findByRole('button', { name: /Crear campaña base/i })
    link.click()
    expect(mockNavigate).toHaveBeenCalledWith('/campaigns/new?kind=base')
  })
})