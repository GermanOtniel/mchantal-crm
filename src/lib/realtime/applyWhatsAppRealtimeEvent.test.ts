import { describe, it, expect } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import type { Message } from '@/lib/api/whatsapp'
import {
  applyWhatsAppRealtimeEvent,
} from './applyWhatsAppRealtimeEvent'
import type { MessagesCache } from '@/lib/whatsapp/messageCache'

function msg(partial: Partial<Message> = {}): Message {
  const id = partial.id ?? 'm1'
  return {
    id,
    conversationId: 'c1',
    direction: 'inbound',
    providerMessageId: `p-${id}`,
    type: 'text',
    bodyText: 'hi',
    status: 'delivered',
    sentAt: '2026-01-01T00:00:00Z',
    ...partial,
  }
}

function seedMessages(qc: QueryClient, conversationId: string, items: Message[]) {
  const data: MessagesCache = {
    pages: [{ items, nextCursor: null }],
    pageParams: [undefined],
  }
  qc.setQueryData(['whatsapp', 'messages', conversationId], data)
}

function readMessages(qc: QueryClient, conversationId: string): Message[] {
  return qc.getQueryData<MessagesCache>([
    'whatsapp',
    'messages',
    conversationId,
  ])!.pages[0]!.items
}

describe('applyWhatsAppRealtimeEvent', () => {
  it('message.created mergea el mensaje entrante', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    seedMessages(qc, 'c1', [msg({ id: 'm1' })])

    const applied = applyWhatsAppRealtimeEvent(
      qc,
      'message.created',
      { conversationId: 'c1', message: msg({ id: 'm2', direction: 'inbound' }) },
      { activeConversationId: 'c1' },
    )

    expect(applied).toBe(true)
    expect(readMessages(qc, 'c1').map((m) => m.id)).toEqual(['m2', 'm1'])
  })

  it('message.status_updated actualiza el status del mensaje', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    seedMessages(qc, 'c1', [msg({ id: 'm1', providerMessageId: 'p1', status: 'sent' })])

    const applied = applyWhatsAppRealtimeEvent(
      qc,
      'message.status_updated',
      { conversationId: 'c1', providerMessageId: 'p1', status: 'delivered' },
      { activeConversationId: 'c1' },
    )

    expect(applied).toBe(true)
    const items = readMessages(qc, 'c1')
    expect(items[0]!.status).toBe('delivered')
  })

  it('conversation.updated retorna false y no toca el cache de mensajes', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    seedMessages(qc, 'c1', [msg({ id: 'm1' })])
    const before = qc.getQueryData(['whatsapp', 'messages', 'c1'])

    const applied = applyWhatsAppRealtimeEvent(
      qc,
      'conversation.updated',
      {
        conversationId: 'c1',
        lastMessageAt: '2026-01-02T00:00:00Z',
        lastMessageDirection: 'inbound',
        needsReply: true,
      },
      { activeConversationId: 'c1' },
    )

    expect(applied).toBe(false)
    expect(qc.getQueryData(['whatsapp', 'messages', 'c1'])).toBe(before)
  })

  it('evento desconocido retorna false', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const applied = applyWhatsAppRealtimeEvent(
      qc,
      'conversation.read' as never,
      {},
      { activeConversationId: 'c1' },
    )
    expect(applied).toBe(false)
  })
})