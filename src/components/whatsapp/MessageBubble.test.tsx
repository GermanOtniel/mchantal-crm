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

  it('audio entrante: muestra que el lead envió un audio, no el literal [audio]', () => {
    render(<MessageBubble message={inbound({ type: 'audio', bodyText: null })} />)
    expect(screen.getByText('Audio')).toBeInTheDocument()
    expect(screen.queryByText('[audio]')).not.toBeInTheDocument()
  })

  it('video entrante: muestra que el lead envió un video', () => {
    render(<MessageBubble message={inbound({ type: 'video', bodyText: null })} />)
    expect(screen.getByText('Video')).toBeInTheDocument()
    expect(screen.queryByText('[video]')).not.toBeInTheDocument()
  })

  it('respuesta rápida de plantilla: muestra el label como texto del lead con chip propio', () => {
    render(<MessageBubble message={inbound({ type: 'button', bodyText: 'Quiero información' })} />)
    expect(screen.getByText('Quiero información')).toBeInTheDocument()
    expect(screen.getByText('Respuesta rápida')).toBeInTheDocument()
  })
})