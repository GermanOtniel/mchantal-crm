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

  it('renderiza un status_change con etiqueta, from→to, razón y tiempo relativo', () => {
    render(
      <LeadTimeline
        events={[
          base({
            type: 'status_change',
            fromValue: 'nuevo',
            toValue: 'contactado',
            reason: 'Primera respuesta',
            createdAt: '2026-08-18T10:00:00Z',
          }),
        ]}
      />,
    )
    expect(screen.getByText('Estatus cambiado')).toBeInTheDocument()
    expect(screen.getByText('nuevo → contactado')).toBeInTheDocument()
    expect(screen.getByText('Primera respuesta')).toBeInTheDocument()
    expect(screen.getByText('rel:2026-08-18T10:00:00Z')).toBeInTheDocument()
  })

  it('renderiza reassignment con etiqueta y from→to', () => {
    render(
      <LeadTimeline
        events={[base({ type: 'reassignment', fromValue: 'Ana', toValue: 'Beto' })]}
      />,
    )
    expect(screen.getByText('Reasignado')).toBeInTheDocument()
    expect(screen.getByText('Ana → Beto')).toBeInTheDocument()
  })

  it('renderiza needs_reply_cleared con su etiqueta', () => {
    render(<LeadTimeline events={[base({ type: 'needs_reply_cleared' })]} />)
    expect(screen.getByText('Marcado como atendido')).toBeInTheDocument()
  })

  it('renderiza enrolled con su etiqueta', () => {
    render(<LeadTimeline events={[base({ type: 'enrolled' })]} />)
    expect(screen.getByText('Inscrito')).toBeInTheDocument()
  })

  it('renderiza message_milestone con etiqueta Mensaje', () => {
    render(
      <LeadTimeline
        events={[base({ type: 'message_milestone', milestoneKind: 'first_inbound' })]}
      />,
    )
    expect(screen.getByText('Mensaje')).toBeInTheDocument()
  })

  it('renderiza múltiples eventos en el orden dado (más reciente primero)', () => {
    render(
      <LeadTimeline
        events={[
          base({ id: 'e1', type: 'status_change', toValue: 'contactado', createdAt: '2026-08-18T10:00:00Z' }),
          base({ id: 'e2', type: 'enrolled', createdAt: '2026-08-17T10:00:00Z' }),
        ]}
      />,
    )
    const times = screen.getAllByText(/rel:/)
    expect(times[0]).toHaveTextContent('rel:2026-08-18T10:00:00Z')
    expect(times[1]).toHaveTextContent('rel:2026-08-17T10:00:00Z')
  })
})