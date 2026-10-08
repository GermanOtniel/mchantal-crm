import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ExecutivesPage } from './ExecutivesPage'
import * as execApi from '@/lib/api/executives'
import * as dictApi from '@/lib/api/matcher-dictionaries'

vi.mock('@/lib/api/executives', () => ({
  fetchExecutives: vi.fn(),
  updateExecutive: vi.fn(),
}))
vi.mock('@/lib/api/matcher-dictionaries', () => ({
  fetchDictionaries: vi.fn(),
}))

const mockExecs = [
  { id: 'u1', fullName: 'Pepe Pérez', email: 'pepe@x.com', isActive: true, coverage: { states: ['jalisco'] }, lastAssignedAt: null },
  { id: 'u2', fullName: 'Ana López', email: 'ana@x.com', isActive: false, coverage: {}, lastAssignedAt: null },
]
const mockDicts = [
  { id: 'd1', slug: 'estados-de-mexico', name: 'Estados de México', categories: [{ id: 'jalisco', label: 'Jalisco', aliases: ['jalisco'] }, { id: 'nuevo_leon', label: 'Nuevo León', aliases: ['nuevo leon'] }], isSystem: true },
]

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <ExecutivesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(execApi.fetchExecutives).mockResolvedValue(mockExecs)
  vi.mocked(dictApi.fetchDictionaries).mockResolvedValue(mockDicts)
  vi.mocked(execApi.updateExecutive).mockResolvedValue(mockExecs[0])
})

describe('ExecutivesPage', () => {
  it('lista todos los usuarios con su estado (Ejecutivo/Inactivo) y resumen de cobertura', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Pepe Pérez').at(0)).toBeInTheDocument())
    expect(screen.getAllByText('Ejecutivo').at(0)).toBeInTheDocument()
    expect(screen.getAllByText('Inactivo').at(0)).toBeInTheDocument()
    expect(screen.getAllByText('states: 1').at(0)).toBeInTheDocument()
  })

  it('toggle activar/desactivar llama a updateExecutive con isActive invertido', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Pepe Pérez').at(0)).toBeInTheDocument())
    const desactivarBtn = screen.getAllByText('Desactivar').at(0)
    fireEvent.click(desactivarBtn)
    await waitFor(() => expect(execApi.updateExecutive).toHaveBeenCalledWith('u1', { isActive: false }))
  })

  it('abre el editor de cobertura al hacer click en Cobertura', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Pepe Pérez').at(0)).toBeInTheDocument())
    fireEvent.click(screen.getAllByRole('button', { name: 'Cobertura' })[0])
    expect(screen.getAllByText(/Cobertura de Pepe/).at(0)).toBeInTheDocument()
    // el diccionario estados-de-mexico está seleccionado por defecto
    expect(screen.getAllByText('Jalisco').at(0)).toBeInTheDocument()
  })

  it('selecciona categorías del diccionario y guarda la cobertura', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Pepe Pérez').at(0)).toBeInTheDocument())
    fireEvent.click(screen.getAllByRole('button', { name: 'Cobertura' })[0])
    // el atributo states ya existe (cobertura previa); clic en una categoría la alterna
    const nuevo = screen.getAllByText('Nuevo León').at(0)
    fireEvent.click(nuevo)
    fireEvent.click(screen.getAllByText('Guardar cobertura').at(0))
    await waitFor(() =>
      expect(execApi.updateExecutive).toHaveBeenCalledWith('u1', expect.objectContaining({ coverage: expect.objectContaining({ states: expect.arrayContaining(['nuevo_leon']) }) }))
    )
  })
})