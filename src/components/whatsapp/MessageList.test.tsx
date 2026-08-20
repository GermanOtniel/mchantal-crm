import { describe, it, expect, beforeAll } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MessageList } from './MessageList'
import type { Message } from '@/lib/api/whatsapp'

// jsdom no implementa scrollTo; lo polyfillamos para el hook de auto-scroll.
beforeAll(() => {
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = () => {}
  }
})

const msg = (over: Partial<Message> = {}): Message => ({
  id: 'm1',
  conversationId: 'c1',
  direction: 'inbound',
  providerMessageId: 'p1',
  type: 'text',
  bodyText: 'Hola mundo',
  status: 'read',
  sentAt: '2026-08-18T10:00:00Z',
  ...over,
})

// MessageList is a presentational component (takes messages as props),
// so we drive its props directly instead of mocking listMessages.

describe('MessageList — render de mensajes', () => {
  it('renderiza los MessageBubble con los mensajes dados', () => {
    render(
      <MessageList
        messages={[msg({ id: 'm1', bodyText: 'Hola uno' }), msg({ id: 'm2', bodyText: 'Hola dos', direction: 'outbound' })]}
        isLoading={false}
        isFetchingNextPage={false}
        hasNextPage={false}
        onLoadOlder={() => {}}
      />,
    )
    expect(screen.getByText('Hola uno')).toBeInTheDocument()
    expect(screen.getByText('Hola dos')).toBeInTheDocument()
  })

  it('muestra skeletons de carga cuando isLoading', () => {
    const { container } = render(
      <MessageList
        messages={[]}
        isLoading={true}
        isFetchingNextPage={false}
        hasNextPage={false}
        onLoadOlder={() => {}}
      />,
    )
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(6)
    expect(screen.queryByText(/no hay mensajes/i)).not.toBeInTheDocument()
  })

  it('muestra estado vacío cuando no hay mensajes y no está cargando', () => {
    render(
      <MessageList
        messages={[]}
        isLoading={false}
        isFetchingNextPage={false}
        hasNextPage={false}
        onLoadOlder={() => {}}
      />,
    )
    expect(screen.getByText(/no hay mensajes en esta conversación/i)).toBeInTheDocument()
  })
})