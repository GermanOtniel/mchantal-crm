import type { QueryClient } from '@tanstack/react-query'
import {
  mergeIncomingMessage,
  type MessagesCache,
} from '@/lib/whatsapp/messageCache'
import {
  isConversationUpdatedPayload,
  isMessageCreatedPayload,
  isMessageStatusUpdatedPayload,
  type WhatsAppRealtimeEventType,
} from '@/lib/realtime/whatsappEvents'

export function applyWhatsAppRealtimeEvent(
  queryClient: QueryClient,
  eventType: WhatsAppRealtimeEventType,
  payload: unknown,
  options: {
    activeConversationId: string | undefined
  },
): boolean {
  const { activeConversationId } = options

  if (eventType === 'message.created' && isMessageCreatedPayload(payload)) {
    const { conversationId, message } = payload
    void activeConversationId // kept for API parity; no read-state in this iteration

    queryClient.setQueriesData<MessagesCache>(
      { queryKey: ['whatsapp', 'messages', conversationId] },
      (old) => mergeIncomingMessage(old, message),
    )

    return true
  }

  if (
    eventType === 'message.status_updated' &&
    isMessageStatusUpdatedPayload(payload)
  ) {
    const { conversationId, providerMessageId, status } = payload

    queryClient.setQueriesData<MessagesCache>(
      { queryKey: ['whatsapp', 'messages', conversationId] },
      (old) => {
        if (!old) return old
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            items: page.items.map((m) =>
              m.providerMessageId === providerMessageId ? { ...m, status } : m,
            ),
          })),
        }
      },
    )

    return true
  }

  if (eventType === 'conversation.updated' && isConversationUpdatedPayload(payload)) {
    // No conversation list in this iteration; the realtime hook handles
    // lead/timeline invalidation. Nothing to apply here.
    return false
  }

  return false
}