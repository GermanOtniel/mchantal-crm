import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { LeadAttendHeader } from './LeadAttendHeader'
import * as leadsApi from '@/lib/api/leads'
import { getApiErrorMessage } from '@/lib/api/auth'
import { useAuthStore } from '@/store/authStore'
import type { LeadDetail } from '@/lib/api/leads'

vi.mock('@/lib/api/leads', () => ({
  clearNeedsReply: vi.fn(),
  resumeLeadFlow: vi.fn(),
}))

vi.mock('@/lib/api/auth', () => ({
  getApiErrorMessage: vi.fn((_e: unknown, fallback: string) => fallback),
}))

vi.mock('@/components/leads/LeadReassignDialog', () => ({
  LeadReassignDialog: (props: { open: boolean }) =>
    props.open ? <div data-testid="reassign-dialog">Reasignar lead</div> : null,
}))

vi.mock('@/components/leads/LeadStatusDialog', () => ({
  LeadStatusDialog: (props: { open: boolean }) =>
    props.open ? <div data-testid="status-dialog">Cambiar estatus</div> : null,
}))

const ALL_PERMS = [
  'leads.reassign',
  'leads.change_status',
  'leads.clear_needs_reply',
  'leads.attend',
]

const base = (over: Partial<LeadDetail> = {}): LeadDetail => ({
  id: 'l1',
  folio: 'MC-ABC',
  campaignId: 'c1',
  campaignName: 'Demo',
  contact: { name: 'Juan Pérez', waId: '5215555555' },
  status: 'new',
  assignedExecutive: { id: 'u1', fullName: 'Pepe Grillo' },
  needsReply: true,
  enrolledAt: '2026-08-16T00:00:00Z',
  flowState: 'paused',
  conversationId: 'c1',
  answers: [],
  siblings: [],
  ...over,
})

function renderHeader(lead: LeadDetail = base()) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <LeadAttendHeader lead={lead} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function setUser(perms: string[]) {
  useAuthStore.setState({
    user: { id: 'u1', name: 'A', email: 'a@b.com', roles: [], permissions: perms },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: null })
  vi.mocked(leadsApi.clearNeedsReply).mockResolvedValue(undefined)
  vi.mocked(leadsApi.resumeLeadFlow).mockResolvedValue(undefined)
})

describe('LeadAttendHeader', () => {
  it('renderiza folio, contacto, campaña, estatus, asignación, respuesta e inscrito', () => {
    setUser(ALL_PERMS)
    renderHeader()
    expect(screen.getByText('MC-ABC')).toBeInTheDocument()
    expect(screen.getByText(/Juan Pérez/)).toBeInTheDocument()
    expect(screen.getByText('Demo')).toBeInTheDocument()
    expect(screen.getByText('Nuevo')).toBeInTheDocument()
    expect(screen.getByText('Pepe Grillo')).toBeInTheDocument()
    expect(screen.getByText(/Requiere respuesta/i)).toBeInTheDocument()
    // enrolledAt formateado con toLocaleDateString (formato locale-dependiente en jsdom)
    expect(screen.getByText(/2026/)).toBeInTheDocument()
  })

  it('con todos los permisos + needsReply + flowState paused muestra 4 botones', () => {
    setUser(ALL_PERMS)
    renderHeader()
    expect(screen.getByRole('button', { name: /reasignar/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cambiar estatus/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /marcar como atendido/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /reanudar flujo/i })).toBeInTheDocument()
  })

  it('Marcar como atendido llama a clearNeedsReply', async () => {
    setUser(ALL_PERMS)
    const user = userEvent.setup()
    renderHeader()
    await user.click(screen.getByRole('button', { name: /marcar como atendido/i }))
    await waitFor(() =>
      expect(leadsApi.clearNeedsReply).toHaveBeenCalledWith('l1'),
    )
  })

  it('Reanudar flujo llama a resumeLeadFlow', async () => {
    setUser(ALL_PERMS)
    const user = userEvent.setup()
    renderHeader()
    await user.click(screen.getByRole('button', { name: /reanudar flujo/i }))
    await waitFor(() =>
      expect(leadsApi.resumeLeadFlow).toHaveBeenCalledWith('l1'),
    )
  })

  it('Reasignar abre el diálogo de reasignación', async () => {
    setUser(ALL_PERMS)
    const user = userEvent.setup()
    renderHeader()
    await user.click(screen.getByRole('button', { name: /reasignar/i }))
    await waitFor(() =>
      expect(screen.getByTestId('reassign-dialog')).toBeInTheDocument(),
    )
  })

  it('Cambiar estatus abre el diálogo de estatus', async () => {
    setUser(ALL_PERMS)
    const user = userEvent.setup()
    renderHeader()
    await user.click(screen.getByRole('button', { name: /cambiar estatus/i }))
    await waitFor(() =>
      expect(screen.getByTestId('status-dialog')).toBeInTheDocument(),
    )
  })

  it('sin LEADS_REASSIGN no muestra el botón Reasignar', () => {
    setUser([
      'leads.change_status',
      'leads.clear_needs_reply',
      'leads.attend',
    ])
    renderHeader()
    expect(screen.queryByRole('button', { name: /reasignar/i })).not.toBeInTheDocument()
  })

  it('needsReply false oculta Marcar como atendido', () => {
    setUser(ALL_PERMS)
    renderHeader(base({ needsReply: false }))
    expect(
      screen.queryByRole('button', { name: /marcar como atendido/i }),
    ).not.toBeInTheDocument()
  })

  it('flowState distinto de paused oculta Reanudar flujo', () => {
    setUser(ALL_PERMS)
    renderHeader(base({ flowState: 'active' }))
    expect(
      screen.queryByRole('button', { name: /reanudar flujo/i }),
    ).not.toBeInTheDocument()
  })

  it('un error en clearNeedsReply muestra toast.error', async () => {
    setUser(ALL_PERMS)
    vi.mocked(leadsApi.clearNeedsReply).mockRejectedValueOnce(new Error('boom'))
    const user = userEvent.setup()
    renderHeader()
    await user.click(screen.getByRole('button', { name: /marcar como atendido/i }))
    await waitFor(() =>
      expect(getApiErrorMessage).toHaveBeenCalledWith(expect.any(Error), 'No se pudo marcar como atendido.'),
    )
  })

  it('un error en resumeLeadFlow muestra toast.error', async () => {
    setUser(ALL_PERMS)
    vi.mocked(leadsApi.resumeLeadFlow).mockRejectedValueOnce(new Error('boom'))
    const user = userEvent.setup()
    renderHeader()
    await user.click(screen.getByRole('button', { name: /reanudar flujo/i }))
    await waitFor(() =>
      expect(getApiErrorMessage).toHaveBeenCalledWith(expect.any(Error), 'No se pudo reanudar el flujo.'),
    )
  })

  describe('contadores de costo del lead (Fase 3)', () => {
    it('muestra los chips con messageStats', () => {
      setUser(ALL_PERMS)
      renderHeader(
        base({
          messageStats: { outboundSent: 9, delivered: 8, charged: 2, templatesSent: 2, templateSpendMxn: 1.46 },
        })
      )
      expect(screen.getByText(/Enviados:/)).toHaveTextContent('9')
      expect(screen.getByText(/Con costo:/)).toHaveTextContent('2')
      expect(screen.getByText(/Plantillas:/)).toHaveTextContent('2')
      expect(screen.getByText(/Costo aprox\./)).toHaveTextContent('MX$ 1.46')
    })

    it('sin messageStats no muestra la fila (leads sin conversación)', () => {
      setUser(ALL_PERMS)
      renderHeader(base({ messageStats: null }))
      expect(screen.queryByText(/Costo aprox\./)).not.toBeInTheDocument()
    })
  })
})