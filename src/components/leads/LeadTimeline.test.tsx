import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LeadTimeline } from './LeadTimeline'
import type { LeadEvent } from '@/lib/api/leads'

vi.mock('@/lib/formatRelativeTime', () => ({
  formatRelativeTime: (iso: string) => `rel:${iso}`,
}))

const base = (over: Partial<LeadEvent>): LeadEvent => ({
  id: 'e1',
  leadId: 'l1',
  type: 'status_change',
  fromValue: null,
  toValue: null,
  reason: null,
  milestoneKind: null,
  actorUserId: null,
  createdAt: '2026-08-18T10:00:00Z',
  ...over,
})

describe('LeadTimeline', () => {
  it('muestra el estado vacío cuando no hay eventos', () => {
    render(<LeadTimeline events={[]} />)
    expect(screen.getByText('Sin actividad registrada.')).toBeInTheDocument()
  })

  it('renderiza un status_change con etiquetas legibles, razón y tiempo relativo', () => {
    render(
      <LeadTimeline
        events={[
          base({
            type: 'status_change',
            fromValue: 'new',
            toValue: 'in_progress',
            reason: 'Primera respuesta',
            createdAt: '2026-08-18T10:00:00Z',
          }),
        ]}
      />,
    )
    expect(screen.getByText('Estatus cambiado')).toBeInTheDocument()
    expect(screen.getByText('Nuevo → En progreso')).toBeInTheDocument()
    expect(screen.getByText('Primera respuesta')).toBeInTheDocument()
    expect(screen.getByText('rel:2026-08-18T10:00:00Z')).toBeInTheDocument()
  })

  it('status_change con clave desconocida cae al valor crudo', () => {
    render(
      <LeadTimeline
        events={[
          base({ type: 'status_change', fromValue: 'new', toValue: 'misterioso' }),
        ]}
      />,
    )
    expect(screen.getByText('Nuevo → misterioso')).toBeInTheDocument()
  })

  it('reassignment de Sin asignar a un ejecutivo muestra "Sin asignar → Juan"', () => {
    render(
      <LeadTimeline
        events={[base({ type: 'reassignment', fromValue: null, toValue: 'Juan' })]}
      />,
    )
    expect(screen.getByText('Reasignado')).toBeInTheDocument()
    expect(screen.getByText('Sin asignar → Juan')).toBeInTheDocument()
  })

  it('reassignment entre ejecutivos muestra "Pepe → Juan"', () => {
    render(
      <LeadTimeline
        events={[base({ type: 'reassignment', fromValue: 'Pepe', toValue: 'Juan' })]}
      />,
    )
    expect(screen.getByText('Pepe → Juan')).toBeInTheDocument()
  })

  it('reassignment a null (desasignar) muestra "Pepe → Sin asignar"', () => {
    render(
      <LeadTimeline
        events={[base({ type: 'reassignment', fromValue: 'Pepe', toValue: null })]}
      />,
    )
    expect(screen.getByText('Pepe → Sin asignar')).toBeInTheDocument()
  })

  it('needs_reply_cleared no renderiza línea de transición', () => {
    render(<LeadTimeline events={[base({ type: 'needs_reply_cleared' })]} />)
    expect(screen.getByText('Marcado como atendido')).toBeInTheDocument()
    expect(screen.queryByText(/→/)).not.toBeInTheDocument()
  })

  it('enrolled no renderiza línea de transición', () => {
    render(<LeadTimeline events={[base({ type: 'enrolled' })]} />)
    expect(screen.getByText('Inscrito')).toBeInTheDocument()
    expect(screen.queryByText(/→/)).not.toBeInTheDocument()
  })

  it('message_milestone no renderiza línea de transición', () => {
    render(
      <LeadTimeline
        events={[base({ type: 'message_milestone', milestoneKind: 'first_inbound' })]}
      />,
    )
    expect(screen.getByText('Mensaje')).toBeInTheDocument()
    expect(screen.queryByText(/→/)).not.toBeInTheDocument()
  })

  it('tipo de evento desconocido renderiza "Evento" sin caer', () => {
    render(<LeadTimeline events={[base({ type: 'unknown_xyz' as LeadEvent['type'] })]} />)
    expect(screen.getByText('Evento')).toBeInTheDocument()
  })

  it('renderiza múltiples eventos en el orden dado (más reciente primero)', () => {
    render(
      <LeadTimeline
        events={[
          base({ id: 'e1', type: 'status_change', fromValue: 'new', toValue: 'in_progress', createdAt: '2026-08-18T10:00:00Z' }),
          base({ id: 'e2', type: 'enrolled', createdAt: '2026-08-17T10:00:00Z' }),
        ]}
      />,
    )
    const times = screen.getAllByText(/rel:/)
    expect(times[0]).toHaveTextContent('rel:2026-08-18T10:00:00Z')
    expect(times[1]).toHaveTextContent('rel:2026-08-17T10:00:00Z')
  })
})