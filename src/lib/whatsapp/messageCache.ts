import type { InfiniteData } from '@tanstack/react-query'
import type { Message, PaginatedResponse } from '@/lib/api/whatsapp'

export type MessagesCache = InfiniteData<PaginatedResponse<Message>>

export const OPTIMISTIC_MESSAGE_PREFIX = 'optimistic-'

export function isOptimisticMessageId(id: string): boolean {
  return id.startsWith(OPTIMISTIC_MESSAGE_PREFIX)
}

export function createOptimisticMessage(
  conversationId: string,
  text: string,
  optimisticId: string,
): Message {
  return {
    id: optimisticId,
    conversationId,
    direction: 'outbound',
    providerMessageId: '',
    type: 'text',
    bodyText: text,
    status: 'pending',
    sentAt: new Date().toISOString(),
    mediaUrl: null,
    mediaType: null,
    mediaCaption: null,
    mediaFileName: null,
    leadId: null,
    contactName: null,
  }
}

export function createOptimisticMediaMessage(
  conversationId: string,
  optimisticId: string,
  mediaUrl: string,
  mediaType: 'image' | 'document',
  mediaFileName: string,
  mediaCaption: string | null,
): Message {
  return {
    id: optimisticId,
    conversationId,
    direction: 'outbound',
    providerMessageId: '',
    type: mediaType,
    bodyText: mediaCaption,
    status: 'pending',
    sentAt: new Date().toISOString(),
    mediaUrl,
    mediaType,
    mediaCaption,
    mediaFileName,
    leadId: null,
    contactName: null,
  }
}

export function prependMessageToCache(
  old: MessagesCache | undefined,
  message: Message,
): MessagesCache {
  if (!old?.pages.length) {
    return {
      pages: [{ items: [message], nextCursor: null }],
      pageParams: [undefined],
    }
  }

  const [first, ...rest] = old.pages
  const exists = old.pages.some((page) =>
    page.items.some((m) => m.id === message.id),
  )
  if (exists) return old

  return {
    ...old,
    pages: [{ ...first!, items: [message, ...first!.items] }, ...rest],
  }
}

function isDuplicateOfIncoming(existing: Message, incoming: Message): boolean {
  if (existing.id === incoming.id) return true
  if (
    existing.providerMessageId &&
    incoming.providerMessageId &&
    existing.providerMessageId === incoming.providerMessageId
  ) {
    return true
  }
  if (
    isOptimisticMessageId(existing.id) &&
    existing.direction === 'outbound' &&
    incoming.direction === 'outbound' &&
    existing.bodyText === incoming.bodyText
  ) {
    return true
  }
  return false
}

export function mergeIncomingMessage(
  old: MessagesCache | undefined,
  message: Message,
): MessagesCache | undefined {
  if (!old?.pages.length) return old

  const exists = old.pages.some((page) =>
    page.items.some((m) => m.id === message.id),
  )
  if (exists) return old

  const [first, ...rest] = old.pages
  const filteredItems = first!.items.filter(
    (m) => !isDuplicateOfIncoming(m, message),
  )

  return {
    ...old,
    pages: [{ ...first!, items: [message, ...filteredItems] }, ...rest],
  }
}