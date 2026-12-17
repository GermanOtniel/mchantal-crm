import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { TemplateEditorDialog } from './TemplateEditorDialog'
import type { TemplateItem } from '@/lib/api/whatsapp'

vi.mock('@/lib/api/auth', () => ({
  getApiErrorMessage: (_e: unknown, fallback: string) => fallback,
}))

const createMutate = vi.fn(async () => ({ id: '9', status: 'PENDING', category: 'UTILITY' }))
const editMutate = vi.fn(async () => ({ id: 'tpl-1', status: 'PENDING', category: 'UTILITY' }))

vi.mock('@/hooks/useTemplates', () => ({
  useCreateTemplate: () => ({ mutateAsync: createMutate, isPending: false }),
  useEditTemplate: () => ({ mutateAsync: editMutate, isPending: false }),
}))

function templateFixture(over: Partial<TemplateItem> = {}): TemplateItem {
  return {
    id: 'tpl-1',
    name: 'seguimiento_cita',
    language: 'es',
    category: 'UTILITY',
    status: 'REJECTED',
    qualityScore: null,
    parameterFormat: 'POSITIONAL',
    bodyText: 'Hola {{1}}, su cita es {{2}}.',
    headerText: 'Madame Chantal',
    footerText: null,
    buttons: null,
    variablesCount: 2,
    sendSupported: true,
    lastSyncedAt: '2026-12-17T00:00:00.000Z',
    ...over,
  }
}

beforeEach(() => {
  createMutate.mockClear()
  editMutate.mockClear()
})

describe('TemplateEditorDialog — crear', () => {
  it('nombre con espacios → save deshabilitado; slug válido → enabled y payload correcto', async () => {
    render(<TemplateEditorDialog open onClose={vi.fn()} />)
    const name = screen.getByTestId('tpl-name') as HTMLInputElement
    fireEvent.change(name, { target: { value: 'Nombre Bonito' } })
    expect(name.value).toBe('nombre_bonito')

    const save = screen.getByTestId('tpl-save') as HTMLButtonElement
    expect(save).toBeDisabled() // falta body

    fireEvent.change(screen.getByTestId('tpl-body'), { target: { value: 'Hola {{1}}, cita {{2}}.' } })
    fireEvent.change(screen.getByPlaceholderText('Ejemplo para {{1}}'), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByPlaceholderText('Ejemplo para {{2}}'), { target: { value: '10 am' } })
    expect(screen.getByTestId('tpl-preview')).toHaveTextContent('Hola Ana, cita 10 am.')

    fireEvent.click(save)
    await waitFor(() => expect(createMutate).toHaveBeenCalledWith(expect.objectContaining({
      name: 'nombre_bonito',
      category: 'UTILITY',
      language: 'es',
      body: 'Hola {{1}}, cita {{2}}.',
      examples: ['Ana', '10 am'],
    })))
  })

  it('variables no consecutivas → save deshabilitado', () => {
    render(<TemplateEditorDialog open onClose={vi.fn()} />)
    fireEvent.change(screen.getByTestId('tpl-body'), { target: { value: 'Hola {{1}}, ver {{3}}' } })
    fireEvent.change(screen.getByPlaceholderText('Ejemplo para {{1}}'), { target: { value: 'x' } })
    fireEvent.change(screen.getByPlaceholderText('Ejemplo para {{3}}'), { target: { value: 'y' } })
    expect((screen.getByTestId('tpl-save') as HTMLButtonElement)).toBeDisabled()
  })
})

describe('TemplateEditorDialog — editar', () => {
  it('prefill del template y envío a editTemplate con id', async () => {
    render(<TemplateEditorDialog open onClose={vi.fn()} template={templateFixture()} />)
    expect((screen.getByTestId('tpl-body') as HTMLTextAreaElement).value).toBe('Hola {{1}}, su cita es {{2}}.')

    fireEvent.change(screen.getByPlaceholderText('Ejemplo para {{1}}'), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByPlaceholderText('Ejemplo para {{2}}'), { target: { value: '10 am' } })
    fireEvent.click(screen.getByTestId('tpl-save'))
    await waitFor(() => expect(editMutate).toHaveBeenCalledWith({
      id: 'tpl-1',
      payload: expect.objectContaining({ body: 'Hola {{1}}, su cita es {{2}}.', headerText: 'Madame Chantal' }),
    }))
  })

  it('APPROVED → categoría bloqueada; PENDING → no editable con aviso y save disabled', () => {
    const { unmount } = render(<TemplateEditorDialog open onClose={vi.fn()} template={templateFixture({ status: 'APPROVED' })} />)
    expect((screen.getByTestId('tpl-category') as HTMLSelectElement)).toBeDisabled()
    unmount()

    render(<TemplateEditorDialog open onClose={vi.fn()} template={templateFixture({ status: 'DELETED' })} />)
    expect(screen.getByText(/no se pueden editar/i)).toBeInTheDocument()
    expect((screen.getByTestId('tpl-save') as HTMLButtonElement)).toBeDisabled()
  })
})
