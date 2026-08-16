import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DictionariesPage } from './DictionariesPage'
import * as dictApi from '@/lib/api/matcher-dictionaries'

vi.mock('@/lib/api/matcher-dictionaries', () => ({
  fetchDictionaries: vi.fn(),
  cloneDictionary: vi.fn(),
  deleteDictionary: vi.fn(),
}))

const mockDicts = [
  { id: 'd1', slug: 'estados-de-mexico', name: 'Estados de México', categories: [{ id: 'jalisco', label: 'Jalisco', aliases: ['jalisco'] }], isSystem: true },
  { id: 'd2', slug: 'mi-dic', name: 'Mi diccionario', categories: [{ id: 'a', label: 'A', aliases: ['a'] }, { id: 'b', label: 'B', aliases: ['b'] }], isSystem: false },
]

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <DictionariesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(dictApi.fetchDictionaries).mockResolvedValue(mockDicts)
})

describe('DictionariesPage', () => {
  it('muestra los diccionarios con su tipo (Sistema/Propio) y conteo de categorías', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByText('Estados de México')).toBeInTheDocument())
    expect(screen.getByText('Sistema')).toBeInTheDocument()
    expect(screen.getByText('Propio')).toBeInTheDocument()
    // conteo
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('muestra estado vacío cuando no hay diccionarios', async () => {
    vi.mocked(dictApi.fetchDictionaries).mockResolvedValue([])
    renderPage()
    await waitFor(() => expect(screen.getByText('Aún no hay diccionarios. Crea el primero.')).toBeInTheDocument())
  })

  it('clona al hacer click en clonar', async () => {
    vi.mocked(dictApi.cloneDictionary).mockResolvedValue({ id: 'd3', slug: 'mi-dic-copia', name: 'Mi diccionario (copia)', categories: mockDicts[1].categories, isSystem: false })
    renderPage()
    await waitFor(() => expect(screen.getByText('Estados de México')).toBeInTheDocument())
    const cloneButtons = screen.getAllByLabelText('Clonar')
    fireEvent.click(cloneButtons[1]) // el propio (d2)
    await waitFor(() => expect(dictApi.cloneDictionary).toHaveBeenCalledWith('d2'))
  })

  it('sólo los diccionarios propios muestran botón de eliminar', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByText('Estados de México')).toBeInTheDocument())
    expect(screen.getAllByLabelText('Eliminar')).toHaveLength(1) // solo el propio d2
  })
})