import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SimpleAssignmentBox } from './AssignmentBox'
import type { AssignmentDirective } from '@/lib/matcher/types'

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