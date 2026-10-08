import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DictionariesPage } from './DictionariesPage'
import * as dictApi from '@/lib/api/matcher-dictionaries'
import { useAuthStore } from '@/store/authStore'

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
  useAuthStore.setState({ user: null })
})

function setManagePerm() {
  useAuthStore.setState({
    user: { id: 'u1', name: 'Admin', email: 'a@b.com', roles: [], permissions: ['matcher_dictionaries.manage'] },
  })
}

describe('DictionariesPage', () => {
  it('muestra los diccionarios con su tipo (Sistema/Propio) y conteo de categorías', async () => {
    setManagePerm()
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Estados de México').at(0)).toBeInTheDocument())
    expect(screen.getAllByText('Sistema').at(0)).toBeInTheDocument()
    expect(screen.getAllByText('Propio').at(0)).toBeInTheDocument()
    // conteo
    expect(screen.getAllByText('1').at(0)).toBeInTheDocument()
    expect(screen.getAllByText('2').at(0)).toBeInTheDocument()
  })

  it('muestra estado vacío cuando no hay diccionarios', async () => {
    setManagePerm()
    vi.mocked(dictApi.fetchDictionaries).mockResolvedValue([])
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Aún no hay diccionarios. Crea el primero.').at(0)).toBeInTheDocument())
  })

  it('clona al hacer click en clonar', async () => {
    setManagePerm()
    vi.mocked(dictApi.cloneDictionary).mockResolvedValue({ id: 'd3', slug: 'mi-dic-copia', name: 'Mi diccionario (copia)', categories: mockDicts[1].categories, isSystem: false })
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Estados de México').at(0)).toBeInTheDocument())
    const cloneButtons = screen.getAllByLabelText('Clonar')
    fireEvent.click(cloneButtons[1]) // el propio (d2)
    await waitFor(() => expect(dictApi.cloneDictionary).toHaveBeenCalledWith('d2'))
  })

  it('sólo los diccionarios propios muestran botón de eliminar', async () => {
    setManagePerm()
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Estados de México').at(0)).toBeInTheDocument())
    expect(screen.getAllByLabelText('Eliminar')).toHaveLength(2) // 1 en mobile + 1 en desktop (mismo diccionario)
  })
})

describe('DictionariesPage — modo solo lectura (matcher_dictionaries.read)', () => {
  it('oculta el botón "Nuevo diccionario" sin matcher_dictionaries.manage', async () => {
    useAuthStore.setState({
      user: { id: 'u1', name: 'Admin', email: 'a@b.com', roles: [], permissions: ['matcher_dictionaries.read'] },
    })
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Estados de México').at(0)).toBeInTheDocument())
    expect(screen.queryByText('Nuevo diccionario')).not.toBeInTheDocument()
  })

  it('oculta los botones de editar, clonar y eliminar sin matcher_dictionaries.manage', async () => {
    useAuthStore.setState({
      user: { id: 'u1', name: 'Admin', email: 'a@b.com', roles: [], permissions: ['matcher_dictionaries.read'] },
    })
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Estados de México').at(0)).toBeInTheDocument())
    expect(screen.queryByLabelText('Editar')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Clonar')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Eliminar')).not.toBeInTheDocument()
  })
})