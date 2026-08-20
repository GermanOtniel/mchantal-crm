import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MessageBubble } from './MessageBubble'
import type { Message } from '@/lib/api/whatsapp'

const inbound = (over: Partial<Message> = {}): Message => ({
  id: 'm1',
  conversationId: 'c1',
  direction: 'inbound',
  providerMessageId: 'p1',
  type: 'text',
  bodyText: 'Hola desde el inbound',
  status: 'read',
  sentAt: '2026-08-18T10:00:00Z',
  ...over,
})

const outbound = (over: Partial<Message> = {}): Message => ({
  id: 'm2',
  conversationId: 'c1',
  direction: 'outbound',
  providerMessageId: 'p2',
  type: 'text',
  bodyText: 'Hola desde el outbound',
  status: 'sent',
  sentAt: '2026-08-18T10:01:00Z',
  ...over,
})

describe('MessageBubble', () => {
  it('renderiza el texto y la hora de un mensaje inbound', () => {
    render(<MessageBubble message={inbound()} />)
    expect(screen.getByText('Hola desde el inbound')).toBeInTheDocument()
    expect(screen.getByText(/\d{2}:\d{2}/)).toBeInTheDocument()
  })

  it('renderiza el texto y la hora de un mensaje outbound', () => {
    render(<MessageBubble message={outbound()} />)
    expect(screen.getByText('Hola desde el outbound')).toBeInTheDocument()
    expect(screen.getByText(/\d{2}:\d{2}/)).toBeInTheDocument()
  })

  it('muestra el ícono de estado para mensajes outbound', () => {
    render(<MessageBubble message={outbound({ status: 'read' })} />)
    expect(screen.getByLabelText(/leído/i)).toBeInTheDocument()
  })

  it('no muestra ícono de estado para mensajes inbound', () => {
    render(<MessageBubble message={inbound()} />)
    expect(screen.queryByLabelText(/enviado|entregado|leído|pendiente|fallido/i)).not.toBeInTheDocument()
  })
})