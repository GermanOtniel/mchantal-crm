import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useAuthStore } from '@/store/authStore'

function renderSidebar() {
  return render(
    <MemoryRouter>
      <Sidebar />
    </MemoryRouter>,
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
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('oculta "Dashboard" sin analytics.read', () => {
    setUser(['leads.read', 'leads.read.all'])
    renderSidebar()
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
  })
})