import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DictionaryEditorPage } from './DictionaryEditorPage'
import * as dictApi from '@/lib/api/matcher-dictionaries'

vi.mock('@/lib/api/matcher-dictionaries', () => ({
  fetchDictionary: vi.fn(),
  createDictionary: vi.fn(),
  updateDictionary: vi.fn(),
  cloneDictionary: vi.fn(),
  deleteDictionary: vi.fn(),
  fetchDictionaries: vi.fn(),
}))

function renderNew() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/dictionaries/new']}>
        <Routes>
          <Route path="/dictionaries/new" element={<DictionaryEditorPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function renderEdit(dict: { id: string; slug: string; name: string; categories: { id: string; label: string; aliases: string[] }[]; isSystem: boolean }) {
  vi.mocked(dictApi.fetchDictionary).mockResolvedValue(dict)
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[`/dictionaries/${dict.id}/edit`]}>
        <Routes>
          <Route path="/dictionaries/:id/edit" element={<DictionaryEditorPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => vi.clearAllMocks())

describe('DictionaryEditorPage — crear', () => {
  it('crea un diccionario válido', async () => {
    vi.mocked(dictApi.createDictionary).mockResolvedValue({ id: 'dnew', slug: 'mi-dic', name: 'Mi dic', categories: [], isSystem: false })
    renderNew()
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Mi dic' } })
    fireEvent.change(screen.getByLabelText('Slug'), { target: { value: 'mi-dic' } })
    // primera categoría
    fireEvent.change(screen.getByLabelText('ID'), { target: { value: 'a' } })
    fireEvent.change(screen.getByLabelText('Etiqueta'), { target: { value: 'A' } })
    // añadir alias: escribir en el input del alias y Enter
    const aliasInput = screen.getByPlaceholderText('Escribe un alias y Enter…')
    fireEvent.change(aliasInput, { target: { value: 'alfa' } })
    fireEvent.keyDown(aliasInput, { key: 'Enter' })
    fireEvent.click(screen.getByText('Crear'))
    await waitFor(() => expect(dictApi.createDictionary).toHaveBeenCalledWith({
      slug: 'mi-dic', name: 'Mi dic', categories: [{ id: 'a', label: 'A', aliases: ['alfa'] }],
    }))
  })
})

describe('DictionaryEditorPage — editar', () => {
  it('carga el diccionario y permite editar (propio)', async () => {
    renderEdit({ id: 'd1', slug: 'mi-dic', name: 'Mi dic', categories: [{ id: 'a', label: 'A', aliases: ['alfa'] }], isSystem: false })
    await waitFor(() => expect(screen.getByDisplayValue('Mi dic')).toBeInTheDocument())
    expect(screen.getByDisplayValue('mi-dic')).toBeInTheDocument()
    expect(screen.getByText('Guardar')).toBeInTheDocument()
  })

  it('diccionario de sistema: bloquea edición (no muestra Guardar) y avisa', async () => {
    renderEdit({ id: 'ds', slug: 'estados-de-mexico', name: 'Estados de México', categories: [{ id: 'jalisco', label: 'Jalisco', aliases: ['jalisco'] }], isSystem: true })
    await waitFor(() => expect(screen.getByDisplayValue('Estados de México')).toBeInTheDocument())
    expect(screen.getByText('Sistema')).toBeInTheDocument()
    expect(screen.queryByText('Guardar')).not.toBeInTheDocument()
    expect(screen.getByText(/diccionarios de sistema no se pueden editar/i)).toBeInTheDocument()
    // campos deshabilitados
    expect(screen.getByLabelText('Nombre')).toBeDisabled()
  })
})