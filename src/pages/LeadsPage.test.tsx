import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LeadsPage } from './LeadsPage'
import * as leadsApi from '@/lib/api/leads'

vi.mock('@/lib/api/leads', () => ({
  fetchLeads: vi.fn(),
}))

const mockLeads = [
  {
    id: 'l1', folio: 'MC-ABC', campaignId: 'c1', campaignName: 'Demo',
    contactWaId: '52155', contactName: 'Juan',
    answers: { estado: 'jalisco' },
    assignmentMode: 'pool', assignedExecutiveId: 'u1', assignedExecutiveName: 'Pepe',
    assignedAt: '2026-08-16T00:00:00Z', enrolledAt: '2026-08-16T00:00:00Z',
  },
  {
    id: 'l2', folio: 'MC-XYZ', campaignId: 'c1', campaignName: 'Demo',
    contactWaId: '52156', contactName: null,
    answers: {},
    assignmentMode: 'manual', assignedExecutiveId: null, assignedExecutiveName: null,
    assignedAt: null, enrolledAt: '2026-08-15T00:00:00Z',
  },
]

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <LeadsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(leadsApi.fetchLeads).mockResolvedValue(mockLeads)
})

describe('LeadsPage', () => {
  it('lista leads con folio, respuestas detectadas y badge de asignación', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.getByText('estado=jalisco')).toBeInTheDocument()
    expect(screen.getByText('Pepe')).toBeInTheDocument()
    expect(screen.getByText('Pendiente manual')).toBeInTheDocument()
    expect(screen.queryByText('Sin asignar')).not.toBeInTheDocument()
  })

  it('estado vacío cuando no hay leads', async () => {
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue([])
    renderPage()
    await waitFor(() => expect(screen.getByText('Aún no hay leads inscritos.')).toBeInTheDocument())
  })
})