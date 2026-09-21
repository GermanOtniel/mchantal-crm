import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as leadsApi from '@/lib/api/leads'
import { LeadStatusDialog } from './LeadStatusDialog'

vi.mock('@/lib/api/leads', () => ({
  changeLeadStatus: vi.fn(),
}))

vi.mock('@/lib/api/auth', () => ({
  getApiErrorMessage: vi.fn((_e: unknown, fallback: string) => fallback),
}))

function renderDialog(
  leadStatus: string = 'new',
  siblings: { campaignName: string; assignedExecutiveName: string }[] = [],
) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const lead = { id: 'l1', status: leadStatus }
  return render(
    <QueryClientProvider client={qc}>
      <LeadStatusDialog lead={lead} open={true} onOpenChange={() => {}} siblings={siblings} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(leadsApi.changeLeadStatus).mockResolvedValue(undefined)
})

describe('LeadStatusDialog', () => {
  it('muestra 4 estatus (excluye el actual)', async () => {
    renderDialog('new')
    const select = screen.getByLabelText('Estatus') as HTMLSelectElement
    const opts = Array.from(select.options).map((o) => o.value)
    expect(opts).not.toContain('new')
    expect(opts).toEqual(['in_progress', 'on_hold', 'qualified', 'disqualified'])
  })

  it('Guardar deshabilitado hasta escribir una razón', async () => {
    renderDialog('new')
    const save = screen.getByRole('button', { name: /guardar/i })
    expect(save).toBeDisabled()
    const reason = screen.getByLabelText(/razón/i) as HTMLTextAreaElement
    await userEvent.type(reason, 'Cliente cualificado')
    await waitFor(() => expect(save).toBeEnabled())
  })

  it('cambia el estatus con {status, reason}', async () => {
    const onOpenChange = vi.fn()
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <LeadStatusDialog lead={{ id: 'l1', status: 'new' }} open={true} onOpenChange={onOpenChange} />
      </QueryClientProvider>,
    )
    const select = screen.getByLabelText('Estatus') as HTMLSelectElement
    await userEvent.selectOptions(select, 'qualified')
    const reason = screen.getByLabelText(/razón/i) as HTMLTextAreaElement
    await userEvent.type(reason, 'Cualificado tras llamada')
    await userEvent.click(screen.getByRole('button', { name: /guardar/i }))
    await waitFor(() => expect(leadsApi.changeLeadStatus).toHaveBeenCalledWith('l1', { status: 'qualified', reason: 'Cualificado tras llamada' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('muestra aviso de coordinación cuando hay siblings asignados a otros ejecutivos', () => {
    renderDialog('new', [
      { campaignName: 'Campaña B', assignedExecutiveName: 'Juan Pérez' },
      { campaignName: 'Campaña C', assignedExecutiveName: 'María Gómez' },
    ])
    expect(screen.getByText(/otros leads en curso/i)).toBeInTheDocument()
    expect(screen.getByText('Campaña B — Juan Pérez')).toBeInTheDocument()
    expect(screen.getByText('Campaña C — María Gómez')).toBeInTheDocument()
  })

  it('no muestra aviso cuando no hay siblings', () => {
    renderDialog('new', [])
    expect(screen.queryByText(/otros leads en curso/i)).not.toBeInTheDocument()
  })
})