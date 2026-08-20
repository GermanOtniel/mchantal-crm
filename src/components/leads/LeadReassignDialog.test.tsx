import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { toast } from 'sonner'
import * as leadsApi from '@/lib/api/leads'
import { LeadReassignDialog } from './LeadReassignDialog'
import type { LeadExecutive } from '@/lib/api/leads'

vi.mock('@/lib/api/leads', () => ({
  fetchLeadExecutives: vi.fn(),
  reassignLead: vi.fn(),
}))

vi.mock('@/lib/api/auth', () => ({
  getApiErrorMessage: vi.fn((_e: unknown, fallback: string) => fallback),
}))

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}))

const executives: LeadExecutive[] = [
  { userId: 'u1', fullName: 'Pepe', activeLeads: 3 },
  { userId: 'u2', fullName: 'Ana', activeLeads: 0 },
]

function renderDialog(over: Partial<Parameters<typeof LeadReassignDialog>[0]['lead']> = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const lead = { id: 'l1', folio: 'MC-ABC', campaignName: 'Demo', ...over }
  return render(
    <QueryClientProvider client={qc}>
      <LeadReassignDialog lead={lead} open={true} onOpenChange={() => {}} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(leadsApi.fetchLeadExecutives).mockResolvedValue(executives)
  vi.mocked(leadsApi.reassignLead).mockResolvedValue(undefined)
})

describe('LeadReassignDialog', () => {
  it('renderiza las opciones de ejecutivos y la opción Sin asignar', async () => {
    renderDialog()
    await screen.findByText('Pepe (3 activos)')
    const select = screen.getByLabelText(/ejecutivo/i) as HTMLSelectElement
    const opts = Array.from(select.options).map((o) => o.value)
    expect(opts).toContain('') // Sin asignar
    expect(opts).toContain('u1')
    expect(opts).toContain('u2')
    expect(Array.from(select.options).map((o) => o.textContent ?? '')).toContain(
      'Pepe (3 activos)',
    )
  })

  it('Guardar deshabilitado hasta escribir una razón', async () => {
    renderDialog()
    const save = await screen.findByRole('button', { name: /guardar/i })
    expect(save).toBeDisabled()
    const reason = screen.getByLabelText(/razón/i) as HTMLTextAreaElement
    await userEvent.type(reason, 'Cambio de zona')
    await waitFor(() => expect(save).toBeEnabled())
  })

  it('reasigna a un ejecutivo con assigneeUserId y reason', async () => {
    const onOpenChange = vi.fn()
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <LeadReassignDialog lead={{ id: 'l1', folio: 'MC-ABC', campaignName: 'Demo' }} open={true} onOpenChange={onOpenChange} />
      </QueryClientProvider>,
    )
    const select = await screen.findByLabelText(/ejecutivo/i) as HTMLSelectElement
    await screen.findByText('Pepe (3 activos)')
    await userEvent.selectOptions(select, 'u1')
    const reason = screen.getByLabelText(/razón/i) as HTMLTextAreaElement
    await userEvent.type(reason, 'Reasignación de zona')
    const save = screen.getByRole('button', { name: /guardar/i })
    await userEvent.click(save)
    await waitFor(() => expect(leadsApi.reassignLead).toHaveBeenCalledWith('l1', { assigneeUserId: 'u1', reason: 'Reasignación de zona' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('reasigna a Sin asignar con assigneeUserId null', async () => {
    const onOpenChange = vi.fn()
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <LeadReassignDialog lead={{ id: 'l1', folio: 'MC-ABC', campaignName: 'Demo' }} open={true} onOpenChange={onOpenChange} />
      </QueryClientProvider>,
    )
    await screen.findByLabelText(/ejecutivo/i)
    const reason = screen.getByLabelText(/razón/i) as HTMLTextAreaElement
    await userEvent.type(reason, 'Sin ejecutivo disponible')
    await userEvent.click(screen.getByRole('button', { name: /guardar/i }))
    await waitFor(() => expect(leadsApi.reassignLead).toHaveBeenCalledWith('l1', { assigneeUserId: null, reason: 'Sin ejecutivo disponible' }))
  })

  it('muestra el contexto Campaña · Folio', async () => {
    renderDialog()
    await waitFor(() => expect(screen.getByText('Demo · MC-ABC')).toBeInTheDocument())
  })

  it('muestra un mensaje de error si la lista de ejecutivos no carga', async () => {
    vi.mocked(leadsApi.fetchLeadExecutives).mockRejectedValue(new Error('boom'))
    renderDialog()
    await waitFor(() =>
      expect(
        screen.getByText(/No se pudo cargar la lista de ejecutivos. Intenta cerrar y abrir el diálogo\./),
      ).toBeInTheDocument(),
    )
    expect(toast.error).toHaveBeenCalledWith('No se pudo cargar la lista de ejecutivos.')
  })
})