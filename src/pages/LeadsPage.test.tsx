import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LeadsPage } from './LeadsPage'
import * as leadsApi from '@/lib/api/leads'
import { useAuthStore } from '@/store/authStore'
import type { Lead, LeadsPageResult, LeadFilterOptions } from '@/lib/api/leads'

vi.mock('@/lib/api/leads', () => ({
  fetchLeads: vi.fn(),
  fetchLeadFilterOptions: vi.fn(),
  clearNeedsReply: vi.fn(),
}))

const lead = (over: Partial<Lead> = {}): Lead => ({
  id: 'l1', folio: 'MC-ABC', campaignId: 'c1', campaignName: 'Demo',
  contactWaId: '52155', contactName: 'Juan', answers: { estado: 'jalisco' },
  assignmentMode: 'pool', assignedExecutiveId: 'u1', assignedExecutiveName: 'Pepe',
  assignedAt: '2026-08-16T00:00:00Z', enrolledAt: '2026-08-16T00:00:00Z',
  status: 'new', needsReply: false, ...over,
})

const page = (items: Lead[], total = items.length): LeadsPageResult => ({
  items, page: 1, pageSize: 50, total, totalPages: Math.ceil(total / 50) || 0,
})

const filterOpts: LeadFilterOptions = {
  campaigns: [{ id: 'c1', name: 'Demo' }, { id: 'c2', name: 'Otra' }],
  executives: [{ id: 'u1', fullName: 'Pepe' }],
}

function renderPage(initialRoute = '/leads') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <LeadsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useRealTimers()
  useAuthStore.setState({ user: null })
  vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead()]))
  vi.mocked(leadsApi.fetchLeadFilterOptions).mockResolvedValue(filterOpts)
  vi.mocked(leadsApi.clearNeedsReply).mockResolvedValue(undefined)
})

function setUser(perms: string[]) {
  useAuthStore.setState({
    user: { id: 'u1', name: 'A', email: 'a@b.com', roles: [], permissions: perms },
  })
}

describe('LeadsPage — filtros por permiso', () => {
  it('admin ve filtros campaña, estatus, asignación y búsqueda', async () => {
    setUser(['leads.read', 'leads.read.all', 'leads.filter.campaign', 'leads.filter.status', 'leads.filter.assignment'])
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.getByLabelText(/campaña/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/estatus/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/asignación/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/buscar/i)).toBeInTheDocument()
  })

  it('sin leads.filter.assignment no ve filtro asignación', async () => {
    setUser(['leads.read', 'leads.read.all', 'leads.filter.campaign'])
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.queryByLabelText(/asignación/i)).not.toBeInTheDocument()
  })

  it('sin leads.filter.campaign no ve filtro campaña', async () => {
    setUser(['leads.read', 'leads.read.all'])
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.queryByLabelText(/campaña/i)).not.toBeInTheDocument()
  })

  it('filtro asignación incluye opción Sin asignar y ejecutivos activos', async () => {
    setUser(['leads.read', 'leads.read.all', 'leads.filter.assignment'])
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    const select = screen.getByLabelText(/asignación/i) as HTMLSelectElement
    const opts = Array.from(select.options).map((o) => o.value)
    expect(opts).toContain('')
    expect(opts).toContain('unassigned')
    expect(opts).toContain('user:u1')
  })
})

describe('LeadsPage — render de filas', () => {
  it('muestra folio, campaña, estatus y badge de asignación', async () => {
    setUser(['leads.read'])
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.getByText('Demo')).toBeInTheDocument()
    expect(screen.getByText('Nuevo')).toBeInTheDocument()
    expect(screen.getByText('Pepe')).toBeInTheDocument()
  })

  it('estatus in_progress → muestra "En progreso"', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead({ status: 'in_progress' })]))
    renderPage()
    await waitFor(() => expect(screen.getByText('En progreso')).toBeInTheDocument())
  })

  it('needsReply false → muestra "Respondido"', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead({ needsReply: false })]))
    renderPage()
    await waitFor(() => expect(screen.getByText('Respondido')).toBeInTheDocument())
  })

  it('estado vacío cuando no hay leads', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([]))
    renderPage()
    await waitFor(() => expect(screen.getByText(/aún no hay leads/i)).toBeInTheDocument())
  })
})

describe('LeadsPage — needsReply y Marcar como atendido', () => {
  it('muestra indicador Requiere respuesta cuando needsReply true', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead({ needsReply: true })]))
    renderPage()
    await waitFor(() => expect(screen.getByText(/requiere respuesta/i)).toBeInTheDocument())
  })

  it('muestra botón Marcar como atendido con leads.clear_needs_reply', async () => {
    setUser(['leads.read', 'leads.clear_needs_reply'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead({ needsReply: true })]))
    renderPage()
    const btn = await screen.findByRole('button', { name: /marcar como atendido/i })
    await userEvent.click(btn)
    await waitFor(() => expect(leadsApi.clearNeedsReply).toHaveBeenCalledWith('l1'))
  })

  it('sin leads.clear_needs_reply no muestra el botón aunque needsReply sea true', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead({ needsReply: true })]))
    renderPage()
    await waitFor(() => expect(screen.getByText(/requiere respuesta/i)).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /marcar como atendido/i })).not.toBeInTheDocument()
  })
})

describe('LeadsPage — menú Acciones (tres puntitos)', () => {
  it('botón Acciones abre menú con opción Atender que enlaza a /leads/:id/attend', async () => {
    setUser(['leads.read', 'leads.attend'])
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    // Inicialmente el link Atender no está visible
    expect(screen.queryByRole('link', { name: /atender/i })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /acciones/i }))
    const link = await screen.findByRole('link', { name: /atender/i })
    expect(link).toHaveAttribute('href', '/leads/l1/attend')
  })

  it('sin leads.attend no muestra el botón Acciones ni el link Atender', async () => {
    setUser(['leads.read'])
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /acciones/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /atender/i })).not.toBeInTheDocument()
  })
})

describe('LeadsPage — badge de asignación (nombre primero)', () => {
  it('muestra el ejecutivo asignado aunque el mode sea manual', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead({ assignmentMode: 'manual', assignedExecutiveName: 'Pepe' })]))
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.getByText('Pepe')).toBeInTheDocument()
    expect(screen.queryByText(/pendiente manual/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/sin asignar/i)).not.toBeInTheDocument()
  })

  it('muestra el ejecutivo asignado aunque el mode sea null', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead({ assignmentMode: null, assignedExecutiveName: 'Pepe' })]))
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.getByText('Pepe')).toBeInTheDocument()
    expect(screen.queryByText(/sin asignar/i)).not.toBeInTheDocument()
  })

  it('sin ejecutivo y mode manual muestra Pendiente manual', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead({ assignmentMode: 'manual', assignedExecutiveId: null, assignedExecutiveName: null })]))
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.getByText(/pendiente manual/i)).toBeInTheDocument()
  })

  it('sin ejecutivo y sin mode muestra Sin asignar', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue(page([lead({ assignmentMode: null, assignedExecutiveId: null, assignedExecutiveName: null })]))
    renderPage()
    await waitFor(() => expect(screen.getByText('MC-ABC')).toBeInTheDocument())
    expect(screen.getByText(/sin asignar/i)).toBeInTheDocument()
  })
})

describe('LeadsPage — paginación', () => {
  it('muestra Página X / Y y total', async () => {
    setUser(['leads.read'])
    vi.mocked(leadsApi.fetchLeads).mockResolvedValue({ items: [lead()], page: 2, pageSize: 50, total: 120, totalPages: 3 })
    renderPage()
    await waitFor(() => expect(screen.getByText(/página 2 \/ 3/i)).toBeInTheDocument())
    expect(screen.getByText(/120 leads/i)).toBeInTheDocument()
  })
})

describe('LeadsPage — URL sync', () => {
  it('lee filtros iniciales desde la URL', async () => {
    setUser(['leads.read', 'leads.filter.campaign'])
    renderPage('/leads?campaignId=c2&status=new&page=1')
    await waitFor(() => expect(leadsApi.fetchLeads).toHaveBeenCalledWith(expect.objectContaining({ campaignId: 'c2' })))
  })
})

describe('LeadsPage — búsqueda por folio (debounce + mín. 6)', () => {
  it('no borra el input al escribir menos de 6 caracteres (regresión debounce)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    setUser(['leads.read'])
    renderPage()
    await waitFor(() => expect(leadsApi.fetchLeads).toHaveBeenCalled())
    const input = screen.getByLabelText(/buscar/i) as HTMLInputElement
    await userEvent.type(input, 'MC', { delay: null })
    act(() => { vi.advanceTimersByTime(500) })
    expect(input.value).toBe('MC')
    vi.useRealTimers()
  })

  it('no envía q con menos de 6 caracteres', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    setUser(['leads.read'])
    renderPage()
    await waitFor(() => expect(leadsApi.fetchLeads).toHaveBeenCalled())
    vi.mocked(leadsApi.fetchLeads).mockClear()
    const input = screen.getByLabelText(/buscar/i)
    await userEvent.type(input, 'MC', { delay: null })
    act(() => { vi.advanceTimersByTime(500) })
    // q='MC' (<6) no debe disparar request con q
    expect(leadsApi.fetchLeads).not.toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('envía q después de 6 caracteres (tras debounce)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    setUser(['leads.read'])
    renderPage()
    await waitFor(() => expect(leadsApi.fetchLeads).toHaveBeenCalled())
    vi.mocked(leadsApi.fetchLeads).mockClear()
    const input = screen.getByLabelText(/buscar/i)
    await userEvent.type(input, 'MC-ABCDEF', { delay: null })
    act(() => { vi.advanceTimersByTime(500) })
    await waitFor(() => expect(leadsApi.fetchLeads).toHaveBeenCalledWith(expect.objectContaining({ q: 'MC-ABCDEF' })))
    vi.useRealTimers()
  })
})