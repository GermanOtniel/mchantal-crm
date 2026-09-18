import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { SimpleAssignmentBox } from './AssignmentBox'
import type { AssignmentDirective } from '@/lib/matcher/types'
import { fetchExecutives } from '@/lib/api/executives'

const mockExecs = [
  { id: 'u1', fullName: 'Ana Aguilar', email: 'ana@x.com', isActive: true, coverage: { states: ['CA'] }, lastAssignedAt: null },
  { id: 'u2', fullName: 'Ben Bravo', email: 'ben@x.com', isActive: true, coverage: { states: ['TX'] }, lastAssignedAt: null },
  { id: 'u3', fullName: 'Carl Inactivo', email: 'carl@x.com', isActive: false, coverage: {}, lastAssignedAt: null },
]

vi.mock('@/lib/api/executives', () => ({
  fetchExecutives: vi.fn(async () => []),
}))

function renderBox(props: React.ComponentProps<typeof SimpleAssignmentBox>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <SimpleAssignmentBox {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('SimpleAssignmentBox', () => {
  it('en readOnly muestra el badge de heredada y ningún control editable', () => {
    renderBox({ value: undefined, onChange: () => {}, readOnly: true, inheritedFrom: 'nodo-x' })
    expect(screen.getByText(/Asignación heredada de nodo-x/)).toBeInTheDocument()
    // no hay botones de modo
    expect(screen.queryByRole('button', { name: 'Sin asignar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Pool por cobertura' })).not.toBeInTheDocument()
  })

  it('sin readOnly muestra los 4 botones de modo', () => {
    renderBox({ value: undefined, onChange: () => {} })
    expect(screen.getByRole('button', { name: 'Sin asignar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pool por cobertura' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ejecutivo fijo' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pendiente manual' })).toBeInTheDocument()
  })

  it('al pulsar "Pendiente manual" emite { mode: "manual" }', () => {
    let next: AssignmentDirective | undefined
    renderBox({ value: undefined, onChange: (a) => (next = a) })
    fireEvent.click(screen.getByRole('button', { name: 'Pendiente manual' }))
    expect(next).toEqual({ mode: 'manual' })
  })

  it('al pulsar "Sin asignar" emite undefined', () => {
    let next: AssignmentDirective | undefined = { mode: 'manual' }
    renderBox({ value: { mode: 'manual' }, onChange: (a) => (next = a) })
    fireEvent.click(screen.getByRole('button', { name: 'Sin asignar' }))
    expect(next).toBeUndefined()
  })

  it('al pulsar "Pool por cobertura" emite directive pool con coverage por storeAs', () => {
    let next: AssignmentDirective | undefined
    renderBox({ value: undefined, onChange: (a) => (next = a), storeAs: 'estado' })
    fireEvent.click(screen.getByRole('button', { name: 'Pool por cobertura' }))
    expect(next).toEqual({
      mode: 'pool',
      selector: { kind: 'coverage', attribute: 'states', value: '{{answers.estado}}' },
      strategy: 'round_robin',
    })
  })

  it('no rendera UI de overrides por categoría', () => {
    renderBox({ value: { mode: 'manual' }, onChange: () => {} })
    expect(screen.queryByText(/Excepciones por categoría/)).not.toBeInTheDocument()
  })
})

describe('SimpleAssignmentBox — pool executive_ids multiselect', () => {
  it('muestra ejecutivos activos por nombre y permite marcarlos', async () => {
    (fetchExecutives as ReturnType<typeof vi.fn>).mockResolvedValue(mockExecs)
    let last: AssignmentDirective | undefined
    function Harness() {
      const [value, setValue] = useState<AssignmentDirective | undefined>(undefined)
      return (
        <SimpleAssignmentBox
          value={value}
          onChange={(a) => { last = a; setValue(a) }}
        />
      )
    }
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <Harness />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Pool por cobertura' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Lista de ejecutivos' })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Lista de ejecutivos' }))

    // activos aparecen por nombre; el inactivo no
    await waitFor(() => expect(screen.getByText('Ana Aguilar')).toBeInTheDocument())
    expect(screen.getByText('Ben Bravo')).toBeInTheDocument()
    expect(screen.queryByText('Carl Inactivo')).not.toBeInTheDocument()

    // marcar a Ana → ids = ['u1']
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ana Aguilar' }))
    expect(last).toEqual({
      mode: 'pool',
      selector: { kind: 'executive_ids', ids: ['u1'] },
      strategy: 'round_robin',
    })

    // marcar a Ben → ids incluye ambos
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ben Bravo' }))
    expect(last).toEqual({
      mode: 'pool',
      selector: { kind: 'executive_ids', ids: ['u1', 'u2'] },
      strategy: 'round_robin',
    })

    // desmarcar a Ana → ids = ['u2']
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ana Aguilar' }))
    expect(last).toEqual({
      mode: 'pool',
      selector: { kind: 'executive_ids', ids: ['u2'] },
      strategy: 'round_robin',
    })
  })
})