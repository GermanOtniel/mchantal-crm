import { describe, it, expect } from 'vitest'
import type { Message } from '@/lib/api/whatsapp'
import {
  createOptimisticMessage,
  isOptimisticMessageId,
  mergeIncomingMessage,
  OPTIMISTIC_MESSAGE_PREFIX,
  prependMessageToCache,
  type MessagesCache,
} from './messageCache'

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

function cache(items: Message[]): MessagesCache {
  return {
    pages: [{ items, nextCursor: null }],
    pageParams: [undefined],
  }
}

describe('isOptimisticMessageId', () => {
  it('true para ids con prefix optimistic-', () => {
    expect(isOptimisticMessageId(`${OPTIMISTIC_MESSAGE_PREFIX}abc`)).toBe(true)
  })
  it('false para ids reales', () => {
    expect(isOptimisticMessageId('m1')).toBe(false)
  })
})

describe('createOptimisticMessage', () => {
  it('genera un mensaje outbound pendiente con el id optimista', () => {
    const m = createOptimisticMessage('c1', 'hola', 'optimistic-x')
    expect(m.id).toBe('optimistic-x')
    expect(m.conversationId).toBe('c1')
    expect(m.direction).toBe('outbound')
    expect(m.bodyText).toBe('hola')
    expect(m.status).toBe('pending')
    expect(m.providerMessageId).toBe('')
    expect(m.type).toBe('text')
    expect(typeof m.sentAt).toBe('string')
  })
})

describe('prependMessageToCache', () => {
  it('añade el mensaje al inicio de la primera página', () => {
    const old = cache([msg({ id: 'm1' })])
    const next = prependMessageToCache(old, msg({ id: 'm2' }))
    expect(next.pages[0]!.items.map((m) => m.id)).toEqual(['m2', 'm1'])
  })

  it('no duplica si el id ya existe', () => {
    const old = cache([msg({ id: 'm1' })])
    const next = prependMessageToCache(old, msg({ id: 'm1' }))
    expect(next).toBe(old)
  })

  it('crea una cache nueva si old es undefined', () => {
    const next = prependMessageToCache(undefined, msg({ id: 'm1' }))
    expect(next.pages[0]!.items.map((m) => m.id)).toEqual(['m1'])
    expect(next.pageParams).toEqual([undefined])
  })
})

describe('mergeIncomingMessage', () => {
  it('prepende sin duplicar por id', () => {
    const old = cache([msg({ id: 'm1' })])
    const next = mergeIncomingMessage(old, msg({ id: 'm2' }))!
    expect(next.pages[0]!.items.map((m) => m.id)).toEqual(['m2', 'm1'])
  })

  it('no agrega si ya existe por id', () => {
    const old = cache([msg({ id: 'm1' })])
    expect(mergeIncomingMessage(old, msg({ id: 'm1' }))).toBe(old)
  })

  it('dedup por providerMessageId', () => {
    const old = cache([msg({ id: 'm1', providerMessageId: 'pX' })])
    const incoming = msg({ id: 'm9', providerMessageId: 'pX' })
    const next = mergeIncomingMessage(old, incoming)!
    // el entrante reemplaza al existente (mantiene ids del entrante) y no duplica
    expect(next.pages[0]!.items.map((m) => m.id)).toEqual(['m9'])
  })

  it('dedup mensaje optimista outbound por bodyText', () => {
    const optimistic = msg({
      id: 'optimistic-1',
      direction: 'outbound',
      providerMessageId: '',
      bodyText: 'hola',
    })
    const old = cache([optimistic])
    const incoming = msg({
      id: 'real-1',
      direction: 'outbound',
      providerMessageId: 'pReal',
      bodyText: 'hola',
    })
    const next = mergeIncomingMessage(old, incoming)!
    expect(next.pages[0]!.items.map((m) => m.id)).toEqual(['real-1'])
  })

  it('no dedup inbound con mismo bodyText', () => {
    const a = msg({ id: 'm1', direction: 'inbound', bodyText: 'hola' })
    const old = cache([a])
    const incoming = msg({ id: 'm2', direction: 'inbound', bodyText: 'hola' })
    const next = mergeIncomingMessage(old, incoming)!
    expect(next.pages[0]!.items.map((m) => m.id)).toEqual(['m2', 'm1'])
  })

  it('devuelve old sin cambios si no hay cache', () => {
    expect(mergeIncomingMessage(undefined, msg())).toBeUndefined()
  })
})