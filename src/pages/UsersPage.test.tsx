import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { UsersPage } from './UsersPage'
import * as rbacApi from '@/lib/api/rbac'
import type { Role, UserWithRoles } from '@/lib/api/rbac'

vi.mock('@/lib/api/rbac', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/rbac')>('@/lib/api/rbac')
  return {
    ...actual,
    fetchUsersWithRoles: vi.fn(),
    fetchRoles: vi.fn(),
    setUserRoles: vi.fn(),
  }
})

vi.mock('@/lib/api/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/auth')>('@/lib/api/auth')
  return { ...actual, fetchMe: vi.fn() }
})

const roles: Role[] = [
  { id: 'r1', name: 'General Admin', slug: 'general-admin', description: 'Admin', isSystem: true, permissions: [] },
  { id: 'r2', name: 'Soporte', slug: 'soporte', description: 'Soporte L1', isSystem: false, permissions: [] },
]

const users: UserWithRoles[] = [
  { id: 'u1', email: 'a@b.com', fullName: 'Ana López', roles: [roles[0]] },
  { id: 'u2', email: 'c@d.com', fullName: 'Carlos Pérez', roles: [] },
]

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('UsersPage', () => {
  beforeEach(() => {
    vi.mocked(rbacApi.fetchUsersWithRoles).mockResolvedValue(users)
    vi.mocked(rbacApi.fetchRoles).mockResolvedValue(roles)
    vi.mocked(rbacApi.setUserRoles).mockResolvedValue([])
  })

  it('lista usuarios con nombre y email', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Ana López').at(0)).toBeInTheDocument())
    expect(screen.getAllByText('a@b.com').at(0)).toBeInTheDocument()
  })

  it('muestra badges de roles asignados', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Ana López').at(0)).toBeInTheDocument())
    expect(screen.getAllByText('General Admin').at(0)).toBeInTheDocument()
  })

  it('muestra "Sin rol" cuando el usuario no tiene roles', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Carlos Pérez').at(0)).toBeInTheDocument())
    expect(screen.getAllByText('Sin rol').at(0)).toBeInTheDocument()
  })

  it('al gestionar roles y guardar llama setUserRoles', async () => {
    const user = userEvent.setup()
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Carlos Pérez').at(0)).toBeInTheDocument())
    await user.click(screen.getAllByLabelText('Gestionar roles de Carlos Pérez').at(0))
    expect(await screen.findByText(/Roles de Carlos Pérez/i)).toBeInTheDocument()
    // selecciona "Soporte"
    await user.click(screen.getAllByText('Soporte').at(0))
    await user.click(screen.getAllByRole('button', { name: 'Guardar' }).at(0))
    await waitFor(() => expect(rbacApi.setUserRoles).toHaveBeenCalledWith('u2', ['r2']))
  })
})