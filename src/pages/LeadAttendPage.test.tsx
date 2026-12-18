import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LeadAttendPage } from './LeadAttendPage'
import * as leadsApi from '@/lib/api/leads'
import { useAuthStore } from '@/store/authStore'
import type { LeadDetail, LeadEvent, LeadQAItem } from '@/lib/api/leads'

vi.mock('@/lib/api/leads', () => ({
  fetchLead: vi.fn(),
  fetchLeadTimeline: vi.fn(),
  clearNeedsReply: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/hooks/useWhatsAppRealtime', () => ({
  useWhatsAppRealtime: vi.fn(() => {}),
}))

vi.mock('@/lib/api/whatsapp', () => ({
  listMessages: vi.fn().mockResolvedValue({ items: [], page: 1, pageSize: 50, total: 0, totalPages: 0 }),
}))

const answers: LeadQAItem[] = [
  { storeAs: 'estado', prompt: '¿Estado?', value: 'Jalisco' },
]

const lead = (over: Partial<LeadDetail> = {}): LeadDetail => ({
  id: 'l1',
  folio: 'MC-ABC',
  campaignId: 'c1',
  campaignName: 'Demo',
  contact: { name: 'Juan', waId: '52155' },
  status: 'new',
  assignedExecutive: { id: 'u1', fullName: 'Pepe' },
  needsReply: true,
  enrolledAt: '2026-08-16T00:00:00Z',
  flowState: 'paused',
  conversationId: 'c1',
  answers,
  ...over,
})

const events: LeadEvent[] = [
  {
    id: 'e1',
    leadId: 'l1',
    type: 'enrolled',
    fromValue: null,
    toValue: null,
    reason: null,
    milestoneKind: null,
    actorUserId: 'u1',
    createdAt: '2026-08-16T00:00:00Z',
  },
]

function setUser(perms: string[]) {
  useAuthStore.setState({
    user: { id: 'u1', name: 'A', email: 'a@b.com', roles: [], permissions: perms },
  })
}

function renderPage(initialRoute = '/leads/l1/attend') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/leads/:id/attend" element={<LeadAttendPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: null })
  vi.mocked(leadsApi.fetchLead).mockResolvedValue(lead())
  vi.mocked(leadsApi.fetchLeadTimeline).mockResolvedValue(events)
})

describe('LeadAttendPage', () => {
  it('muestra estado de carga mientras fetchLead está pendiente', () => {
    setUser(['leads.attend'])
    vi.mocked(leadsApi.fetchLead).mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(screen.getByText(/cargando lead/i)).toBeInTheDocument()
  })

  it('renderiza header (folio), chat, Q&A y timeline al cargar', async () => {
    setUser(['leads.attend'])
    renderPage()
    await waitFor(() => expect(screen.getAllByText('MC-ABC').at(0)).toBeInTheDocument())
    // Q&A panel header (desktop only — mobile is behind a toggle)
    expect(screen.getAllByText('RESPUESTAS DEL FLUJO AUTOMATICO').length).toBeGreaterThan(0)
    // Q&A
    expect(screen.getAllByText('¿Estado?').at(0)).toBeInTheDocument()
    expect(screen.getAllByText('Jalisco').at(0)).toBeInTheDocument()
    // Timeline (event title "Inscrito") — header also has an "Inscrito" label
    expect(screen.getAllByText('Inscrito').length).toBeGreaterThanOrEqual(2)
    // Chat composer present (conversationId c1)
    expect(screen.getAllByRole('button', { name: /enviar mensaje/i }).at(0)).toBeInTheDocument()
  })

  it('conversationId null → muestra estado vacío del chat', async () => {
    setUser(['leads.attend'])
    vi.mocked(leadsApi.fetchLead).mockResolvedValue(lead({ conversationId: null }))
    renderPage()
    await waitFor(() =>
      expect(screen.getAllByText(/no tiene conversación de whatsapp activa/i).at(0)).toBeInTheDocument(),
    )
  })

  it('flowState paused → muestra botón Reanudar flujo', async () => {
    setUser(['leads.attend'])
    renderPage()
    expect(await screen.findAllByRole('button', { name: /reanudar flujo/i }).then(els => els[0])).toBeInTheDocument()
  })

  it('con sólo leads.view (visor) → muestra historial y "Solo lectura", sin botón de enviar', async () => {
    setUser(['leads.read', 'leads.read.all', 'leads.view'])
    renderPage()
    await waitFor(() => expect(screen.getAllByText('MC-ABC').at(0)).toBeInTheDocument())
    expect(screen.getAllByText(/solo lectura: no tienes permiso para responder/i).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /enviar mensaje/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /enviar plantilla/i })).not.toBeInTheDocument()
  })

  it('el visor tampoco puede reanudar el flujo (acción de atención)', async () => {
    setUser(['leads.read', 'leads.read.all', 'leads.view'])
    renderPage()
    await waitFor(() => expect(screen.getAllByText('MC-ABC').at(0)).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /reanudar flujo/i })).not.toBeInTheDocument()
  })

  it('error → muestra mensaje de error', async () => {
    setUser(['leads.attend'])
    vi.mocked(leadsApi.fetchLead).mockRejectedValue(new Error('boom'))
    renderPage()
    await waitFor(() => expect(screen.getByText(/no se pudo cargar el lead/i)).toBeInTheDocument())
  })
})