import type { Message } from '@/lib/api/whatsapp'

export type MessageCreatedPayload = {
  conversationId: string
  message: Message
}

export type MessageStatusUpdatedPayload = {
  conversationId: string
  providerMessageId: string
  status: Message['status']
}

export type ConversationUpdatedPayload = {
  conversationId: string
  lastMessageAt: string
  lastMessageDirection: 'inbound' | 'outbound'
  needsReply: boolean
  leadId: string | null
  contactName: string | null
  contactWaId: string
}

export type WhatsAppRealtimeEventType =
  | 'message.created'
  | 'message.status_updated'
  | 'conversation.updated'

export function parseWhatsAppRealtimeEvent(
  eventType: string,
  rawData: string,
): { type: WhatsAppRealtimeEventType; payload: unknown } | null {
  const validTypes: WhatsAppRealtimeEventType[] = [
    'message.created',
    'message.status_updated',
    'conversation.updated',
  ]

  if (!validTypes.includes(eventType as WhatsAppRealtimeEventType)) {
    return null
  }

  try {
    return {
      type: eventType as WhatsAppRealtimeEventType,
      payload: JSON.parse(rawData) as unknown,
    }
  } catch {
    return null
  }
}

export function isMessageCreatedPayload(
  payload: unknown,
): payload is MessageCreatedPayload {
  if (!payload || typeof payload !== 'object') return false
  const p = payload as MessageCreatedPayload
  return Boolean(p.conversationId && p.message?.id)
}

export function isMessageStatusUpdatedPayload(
  payload: unknown,
): payload is MessageStatusUpdatedPayload {
  if (!payload || typeof payload !== 'object') return false
  const p = payload as MessageStatusUpdatedPayload
  return Boolean(p.conversationId && p.providerMessageId && p.status)
}

export function isConversationUpdatedPayload(
  payload: unknown,
): payload is ConversationUpdatedPayload {
  if (!payload || typeof payload !== 'object') return false
  const p = payload as ConversationUpdatedPayload
  return Boolean(p.conversationId && p.lastMessageAt && p.lastMessageDirection)
}