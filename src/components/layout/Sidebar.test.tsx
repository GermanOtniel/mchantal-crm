import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Sidebar } from './Sidebar'
import { useAuthStore } from '@/store/authStore'

vi.mock('@/lib/api/leads', () => ({
  fetchLeads: vi.fn().mockResolvedValue({ items: [], page: 1, pageSize: 50, total: 0, totalPages: 0 }),
  fetchUnreadCount: vi.fn().mockResolvedValue(0),
}))

function renderSidebar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function setUser(perms: string[]) {
  useAuthStore.setState({
    user: { id: 'u1', name: 'Admin', email: 'a@b.com', roles: [], permissions: perms },
  })
}

beforeEach(() => {
  useAuthStore.setState({ user: null })
})

describe('Sidebar — entrada Dashboard', () => {
  it('muestra "Dashboard" cuando el usuario tiene analytics.read', () => {
    setUser(['analytics.read'])
    renderSidebar()
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0)
  })

  it('oculta "Dashboard" sin analytics.read', () => {
    setUser(['leads.read', 'leads.read.all'])
    renderSidebar()
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
  })

  it('muestra "Diccionarios" con matcher_dictionaries.read (sin manage)', () => {
    setUser(['matcher_dictionaries.read'])
    renderSidebar()
    expect(screen.getAllByText('Diccionarios').length).toBeGreaterThan(0)
  })

  it('muestra "Diccionarios" con matcher_dictionaries.manage', () => {
    setUser(['matcher_dictionaries.manage'])
    renderSidebar()
    expect(screen.getAllByText('Diccionarios').length).toBeGreaterThan(0)
  })

  it('oculta "Diccionarios" sin ningún permiso de diccionarios', () => {
    setUser(['leads.read'])
    renderSidebar()
    expect(screen.queryByText('Diccionarios')).not.toBeInTheDocument()
  })
})