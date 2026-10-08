import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RolesPage } from './RolesPage'
import * as rbacApi from '@/lib/api/rbac'
import type { Role, Permission } from '@/lib/api/rbac'

vi.mock('@/lib/api/rbac', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/rbac')>('@/lib/api/rbac')
  return {
    ...actual,
    fetchRoles: vi.fn(),
    fetchPermissions: vi.fn(),
    createRole: vi.fn(),
    updateRole: vi.fn(),
    deleteRole: vi.fn(),
    setRolePermissions: vi.fn(),
  }
})

const permissions: Permission[] = [
  { id: 'p1', key: 'leads.read', module: 'leads', description: 'Ver leads' },
  { id: 'p2', key: 'roles.manage', module: 'rbac', description: 'Gestionar roles' },
]

const systemRole: Role = {
  id: 'r1', name: 'General Admin', slug: 'general-admin', description: 'Admin total',
  isSystem: true, permissions,
}
const customRole: Role = {
  id: 'r2', name: 'Soporte', slug: 'soporte', description: 'Soporte L1',
  isSystem: false, permissions: [permissions[0]],
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <RolesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('RolesPage', () => {
  beforeEach(() => {
    vi.mocked(rbacApi.fetchRoles).mockResolvedValue([systemRole, customRole])
    vi.mocked(rbacApi.fetchPermissions).mockResolvedValue(permissions)
    vi.mocked(rbacApi.deleteRole).mockResolvedValue(undefined)
  })

  it('lista los roles con nombre y slug', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('General Admin').at(0)).toBeInTheDocument())
    expect(screen.getAllByText('Soporte').at(0)).toBeInTheDocument()
    expect(screen.getAllByText('general-admin').at(0)).toBeInTheDocument()
  })

  it('muestra badge Sistema para roles del sistema', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Sistema').at(0)).toBeInTheDocument())
  })

  it('rol del sistema no tiene botones editar/eliminar', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('General Admin').at(0)).toBeInTheDocument())
    expect(screen.queryByLabelText('Editar General Admin')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Eliminar General Admin')).not.toBeInTheDocument()
  })

  it('rol personalizado tiene editar y eliminar', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Soporte').at(0)).toBeInTheDocument())
    expect(screen.getAllByLabelText('Editar Soporte').at(0)).toBeInTheDocument()
    expect(screen.getAllByLabelText('Eliminar Soporte').at(0)).toBeInTheDocument()
  })

  it('botón Nuevo rol abre el formulario', async () => {
    const user = userEvent.setup()
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Soporte').at(0)).toBeInTheDocument())
    await user.click(screen.getAllByRole('button', { name: /nuevo rol/i }).at(0))
    expect(await screen.findByText('Nuevo rol', { selector: '[data-slot="dialog-title"]' })).toBeInTheDocument()
  })

  it('eliminar abre confirmación y al confirmar llama deleteRole', async () => {
    const user = userEvent.setup()
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Soporte').at(0)).toBeInTheDocument())
    await user.click(screen.getAllByLabelText('Eliminar Soporte').at(0))
    expect(await screen.findByText(/Eliminar rol/i)).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Eliminar' }).at(0))
    await waitFor(() => expect(rbacApi.deleteRole).toHaveBeenCalledWith('r2'))
  })
})