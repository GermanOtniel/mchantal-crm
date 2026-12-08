import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { MessagingWindowBanner } from './MessagingWindowBanner'
import type { CustomerWindow } from '@/lib/api/leads'

const MIN = 60 * 1000
const HOUR = 60 * MIN

function windowFrom(over: Partial<CustomerWindow> = {}): CustomerWindow {
  const expiresAt = new Date(Date.now() + 5 * HOUR + 12 * MIN).toISOString()
  return {
    status: 'open',
    lastInboundAt: new Date().toISOString(),
    expiresAt,
    remainingMs: 5 * HOUR + 12 * MIN,
    ...over,
  }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('MessagingWindowBanner', () => {
  it('open → invita a responder y muestra el tiempo restante', () => {
    render(<MessagingWindowBanner window={windowFrom()} />)
    expect(screen.getByRole('status')).toHaveTextContent(/ventana de whatsapp abierta/i)
    expect(screen.getByRole('status')).toHaveTextContent(/cierra en 5 h 12 min/i)
  })

  it('closing (< 1 h) → avisa que después solo hay plantillas', () => {
    render(<MessagingWindowBanner window={windowFrom({ status: 'closing', remainingMs: 34 * MIN, expiresAt: new Date(Date.now() + 34 * MIN).toISOString() })} />)
    expect(screen.getByRole('status')).toHaveTextContent(/la ventana cierra en 34 min/i)
    expect(screen.getByRole('status')).toHaveTextContent(/plantilla/i)
  })

  it('closed → solo plantillas aprobadas', () => {
    render(<MessagingWindowBanner window={windowFrom({ status: 'closed', remainingMs: 0, expiresAt: new Date(Date.now() - MIN).toISOString() })} />)
    expect(screen.getByRole('status')).toHaveTextContent(/la ventana de 24 h se cerró/i)
    expect(screen.getByRole('status')).toHaveTextContent(/plantilla aprobada/i)
  })

  it('never → el contacto no ha escrito', () => {
    render(<MessagingWindowBanner window={{ status: 'never', lastInboundAt: null, expiresAt: null, remainingMs: 0 }} />)
    expect(screen.getByRole('status')).toHaveTextContent(/no ha iniciado conversación/i)
  })

  it('si el reloj local pasa el expiresAt, muestra cerrado aunque el API diga open', () => {
    vi.useFakeTimers()
    render(<MessagingWindowBanner window={windowFrom({ expiresAt: new Date(Date.now() + 2 * MIN).toISOString() })} />)
    expect(screen.getByRole('status')).toHaveTextContent(/cierra en 2 min/i)

    act(() => {
      vi.advanceTimersByTime(5 * MIN)
    })

    expect(screen.getByRole('status')).toHaveTextContent(/se cerró/i)
  })
})
