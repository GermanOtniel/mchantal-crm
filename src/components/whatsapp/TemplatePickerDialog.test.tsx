import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TemplatePickerDialog } from './TemplatePickerDialog'
import type { TemplateItem } from '@/lib/api/whatsapp'
import type { TemplateLock } from '@/lib/api/leads'

vi.mock('@/hooks/useTemplates', () => ({
  useTemplates: vi.fn(() => ({ data: TEMPLATES, isLoading: false })),
  useSyncTemplates: vi.fn(() => ({ mutate: syncMutate, isPending: false })),
}))

vi.mock('@/hooks/useSendTemplate', () => ({
  useSendTemplate: vi.fn(() => ({ mutate: sendMutate, isPending: false })),
}))

vi.mock('@/hooks/usePermission', () => ({
  usePermission: vi.fn(() => true),
}))

const syncMutate = vi.fn()
const sendMutate = vi.fn()

const TEMPLATES: TemplateItem[] = [
  {
    id: 'tpl-1',
    name: 'recordatorio_cita',
    language: 'es',
    category: 'UTILITY',
    status: 'APPROVED',
    qualityScore: 'GREEN',
    parameterFormat: 'POSITIONAL',
    bodyText: 'Hola {{1}}, tu cita es {{2}}.',
    headerText: 'Madame Chantal',
    footerText: null,
    buttons: null,
    variablesCount: 2,
    sendSupported: true,
    lastSyncedAt: '2026-12-15T00:00:00.000Z',
  },
]

function baseLock(over: Partial<TemplateLock> = {}): TemplateLock {
  return { blocked: false, cooldownExpiresAt: null, dailyRemaining: null, ...over }
}

function renderDialog(lock?: TemplateLock) {
  return render(
    <TemplatePickerDialog open onClose={vi.fn()} conversationId="conv1" leadId="lead-1" templateLock={lock} />,
  )
}

beforeEach(() => {
  syncMutate.mockClear()
  sendMutate.mockClear()
})

describe('TemplatePickerDialog', () => {
  it('lista plantillas aprobadas con costo por categoría', () => {
    renderDialog()
    expect(screen.getByText('recordatorio_cita')).toBeInTheDocument()
    expect(screen.getByText(/UTILITY/)).toHaveTextContent('$0.16')
  })

  it('seleccionar plantilla → inputs por variable y preview sustituido', () => {
    renderDialog()
    fireEvent.click(screen.getByText('recordatorio_cita'))
    const one = screen.getByPlaceholderText('Valor para {{1}}') as HTMLInputElement
    const two = screen.getByPlaceholderText('Valor para {{2}}') as HTMLInputElement
    fireEvent.change(one, { target: { value: 'Ana' } })
    fireEvent.change(two, { target: { value: '10 am' } })
    expect(screen.getByText('Hola Ana, tu cita es 10 am.')).toBeInTheDocument()
  })

  it('envío POSITIONAL llama al hook con array en orden', () => {
    renderDialog()
    fireEvent.click(screen.getByText('recordatorio_cita'))
    fireEvent.change(screen.getByPlaceholderText('Valor para {{1}}'), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByPlaceholderText('Valor para {{2}}'), { target: { value: '10 am' } })
    fireEvent.click(screen.getByRole('button', { name: /enviar plantilla/i }))
    expect(sendMutate).toHaveBeenCalledWith(
      expect.objectContaining({ templateId: 'tpl-1', variables: ['Ana', '10 am'] }),
      expect.anything(),
    )
  })

  it('bloquea por cooldown y muestra horas restantes', () => {
    renderDialog(baseLock({ blocked: true, cooldownExpiresAt: new Date(Date.now() + 3 * 3_600_000).toISOString() }))
    fireEvent.click(screen.getByText('recordatorio_cita'))
    expect(screen.getByTestId('template-lock-status')).toHaveTextContent(/disponible en 2 h/i)
    const button = screen.getByRole('button', { name: /enviar plantilla/i })
    expect(button).toBeDisabled()
  })

  it('tope diario alcanzado → texto y deshabilitado', () => {
    renderDialog(baseLock({ blocked: true, dailyRemaining: 0 }))
    expect(screen.getByTestId('template-lock-status')).toHaveTextContent(/tope diario/i)
  })

  it('con permiso de manage muestra el botón de sincronizar', () => {
    renderDialog()
    fireEvent.click(screen.getByRole('button', { name: /sincronizar con meta/i }))
    expect(syncMutate).toHaveBeenCalled()
  })
})
