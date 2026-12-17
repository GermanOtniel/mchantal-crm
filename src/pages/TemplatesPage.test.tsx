import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { TemplatesPage } from './TemplatesPage'
import type { TemplateItem } from '@/lib/api/whatsapp'

vi.mock('@/lib/api/auth', () => ({
  getApiErrorMessage: (_e: unknown, fallback: string) => fallback,
}))

const syncMutate = vi.fn()
const deleteMutate = vi.fn(async () => ({ deleted: true }))
const editMutate = vi.fn()
const createMutate = vi.fn()

vi.mock('@/hooks/useTemplates', () => ({
  useTemplatesAll: () => ({ data: TEMPLATES, isLoading: false }),
  useSyncTemplates: () => ({ mutate: syncMutate, isPending: false }),
  useDeleteTemplate: () => ({ mutate: deleteMutate, isPending: false }),
  useCreateTemplate: () => ({ mutateAsync: createMutate, isPending: false }),
  useEditTemplate: () => ({ mutateAsync: editMutate, isPending: false }),
}))

const TEMPLATES: TemplateItem[] = [
  {
    id: 'tpl-1',
    name: 'recordatorio_cita',
    language: 'es',
    category: 'UTILITY',
    status: 'APPROVED',
    qualityScore: 'GREEN',
    parameterFormat: 'POSITIONAL',
    bodyText: 'Hola {{1}}.',
    headerText: null,
    footerText: null,
    buttons: null,
    variablesCount: 1,
    sendSupported: true,
    lastSyncedAt: '2026-12-17T00:00:00.000Z',
  },
  {
    id: 'tpl-2',
    name: 'promo_borrador',
    language: 'es',
    category: 'MARKETING',
    status: 'PENDING',
    qualityScore: null,
    parameterFormat: 'POSITIONAL',
    bodyText: 'Hola {{1}}.',
    headerText: null,
    footerText: null,
    buttons: null,
    variablesCount: 1,
    sendSupported: true,
    lastSyncedAt: '2026-12-17T00:00:00.000Z',
  },
]

beforeEach(() => {
  syncMutate.mockClear()
  deleteMutate.mockClear()
})

describe('TemplatesPage', () => {
  it('tabla con chips de estatus y costo por categoría', () => {
    render(<TemplatesPage />)
    expect(screen.getByText('recordatorio_cita')).toBeInTheDocument()
    expect(screen.getByText('promo_borrador')).toBeInTheDocument()
    expect(screen.getAllByText('APPROVED').length).toBeGreaterThan(0)
    expect(screen.getByText('$0.16')).toBeInTheDocument() // utility
    expect(screen.getByText('$0.73')).toBeInTheDocument() // marketing
  })

  it('editar deshabilitado en PENDING; delete abre confirm y llama al hook', async () => {
    render(<TemplatesPage />)
    expect((screen.getByRole('button', { name: /editar promo_borrador/i }) as HTMLButtonElement)).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: /borrar recordatorio_cita/i }))
    expect(screen.getByTestId('tpl-delete-confirm')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Borrar$/ }))

    await waitFor(() => expect(deleteMutate).toHaveBeenCalledWith('tpl-1', expect.anything()))
  })

  it('botón Nueva plantilla abre el editor', () => {
    render(<TemplatesPage />)
    fireEvent.click(screen.getByRole('button', { name: /nueva plantilla/i }))
    expect(screen.getByTestId('template-editor-overlay')).toBeInTheDocument()
  })
})
