import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { toast } from 'sonner'
import { CampaignFormPage } from './CampaignFormPage'
import * as campaignsApi from '@/lib/api/campaigns'

const validFlow = {
  nodes: {
    welcome: {
      id: 'welcome',
      type: 'interactive_buttons',
      body: '¿Qué te trae aquí?',
      buttons: [{ id: 'comprar', title: 'Quiero comprar' }],
      transitions: { comprar: 'closing' },
      onFreeText: 'reprompt',
    },
    closing: { id: 'closing', type: 'text_message', body: '¡Gracias!' },
  },
}

const mockCampaign = {
  id: 'c1',
  slug: 'demo',
  name: 'Demo',
  entryMessage: 'Hola, mi folio es {{folio}}',
  flowDefinition: validFlow,
  origins: ['Facebook'],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}))

vi.mock('@/lib/api/campaigns', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api/campaigns')>()
  return {
    ...actual,
    fetchCampaign: vi.fn(async () => mockCampaign),
    fetchCampaigns: vi.fn(async () => []),
    createCampaign: vi.fn(async () => ({ id: 'new1', slug: 'new-camp', name: 'Nueva', entryMessage: 'Hola', flowDefinition: { nodes: {} }, origins: [] })),
    updateCampaign: vi.fn(async () => ({ id: 'c1' })),
  }
})

function renderEdit() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/campaigns/c1/edit']}>
        <Routes>
          <Route path="/campaigns/:id/edit" element={<CampaignFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('CampaignFormPage — guardado confiable (anti-bug)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('carga el flow y al pulsar "Guardar cambios" envía el flow completo en un PATCH', async () => {
    renderEdit()
    await waitFor(() => expect(screen.getByRole('button', { name: /Guardar cambios/ })).toBeInTheDocument())
    // el flow cargado se muestra en el editor (body del welcome)
    await waitFor(() => expect(screen.getByDisplayValue('¿Qué te trae aquí?')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/ }))

    await waitFor(() => expect(campaignsApi.updateCampaign).toHaveBeenCalledTimes(1))
    const [idArg, payload] = (campaignsApi.updateCampaign as unknown as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(idArg).toBe('c1')
    expect(payload.flowDefinition).toEqual(validFlow)
  })

  it('un click dentro del editor (Agregar respuesta) NO dispara el save', async () => {
    renderEdit()
    await waitFor(() => expect(screen.getByRole('button', { name: /Guardar cambios/ })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /^Respuesta$/ }))
    expect(campaignsApi.updateCampaign).not.toHaveBeenCalled()
  })

  it('Enter en el campo nombre NO dispara el save (no hay <form>)', async () => {
    renderEdit()
    await waitFor(() => expect(screen.getByRole('button', { name: /Guardar cambios/ })).toBeInTheDocument())
    const nameInput = screen.getByLabelText('Nombre')
    fireEvent.change(nameInput, { target: { value: 'Otro nombre' } })
    fireEvent.keyDown(nameInput, { key: 'Enter', code: 'Enter' })
    expect(campaignsApi.updateCampaign).not.toHaveBeenCalled()
  })
})

describe('CampaignFormPage — orígenes/plataformas', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('hidrata plataformas y muestra la URL de captura por plataforma en edit', async () => {
    renderEdit()
    // La URL con el parámetro origin aparece (prueba hidratación de origins + slug)
    await waitFor(() => expect(screen.getByText(/\/go\/demo\?origin=Facebook/)).toBeInTheDocument())
  })

  it('incluye origins en el payload al guardar', async () => {
    renderEdit()
    await waitFor(() => expect(screen.getByRole('button', { name: /Guardar cambios/ })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/ }))
    await waitFor(() => expect(campaignsApi.updateCampaign).toHaveBeenCalledTimes(1))
    const [, payload] = (campaignsApi.updateCampaign as unknown as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(payload.origins).toEqual(['Facebook'])
  })
})

describe('CampaignFormPage — warnings post-guardado', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra toast.warning (no bloqueante) cuando updateCampaign responde con warnings', async () => {
    ;(campaignsApi.updateCampaign as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: 'c1',
      warnings: [
        {
          field: 'flow.nodes.closing',
          code: 'BRANCH_WITHOUT_ASSIGNMENT',
          message: 'Esta rama termina sin asignación automática.',
          severity: 'warning',
        },
      ],
    })

    renderEdit()
    await waitFor(() => expect(screen.getByRole('button', { name: /Guardar cambios/ })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/ }))

    await waitFor(() => expect(campaignsApi.updateCampaign).toHaveBeenCalledTimes(1))
    // El save sigue siendo exitoso (toast.success) y se añade un toast.warning no bloqueante.
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Campaña actualizada'))
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith('Esta rama termina sin asignación automática.'),
    )
  })

  it('resume varios warnings en un único toast.warning con conteo', async () => {
    ;(campaignsApi.updateCampaign as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: 'c1',
      warnings: [
        { field: 'flow.nodes.a', code: 'BRANCH_WITHOUT_ASSIGNMENT', message: 'Rama A sin asignación.', severity: 'warning' },
        { field: 'flow.nodes.b', code: 'BRANCH_WITHOUT_ASSIGNMENT', message: 'Rama B sin asignación.', severity: 'warning' },
      ],
    })

    renderEdit()
    await waitFor(() => expect(screen.getByRole('button', { name: /Guardar cambios/ })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/ }))

    await waitFor(() => expect(toast.warning).toHaveBeenCalledWith('2 avisos en el flujo (ej. ramas sin asignación)'))
  })

  it('no muestra toast.warning cuando la respuesta no trae warnings', async () => {
    renderEdit()
    await waitFor(() => expect(screen.getByRole('button', { name: /Guardar cambios/ })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/ }))
    await waitFor(() => expect(campaignsApi.updateCampaign).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Campaña actualizada'))
    expect(toast.warning).not.toHaveBeenCalled()
  })
})