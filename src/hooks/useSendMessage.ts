import { useMutation, useQueryClient } from '@tanstack/react-query'
import { sendMessage } from '@/lib/api/whatsapp'
import {
  createOptimisticMessage,
  OPTIMISTIC_MESSAGE_PREFIX,
  prependMessageToCache,
  type MessagesCache,
} from '@/lib/whatsapp/messageCache'

export function useSendMessage(conversationId: string | undefined, leadId?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (text: string) =>
      sendMessage({ conversationId: conversationId!, text }),
    onMutate: async (text) => {
      if (!conversationId) return

      await queryClient.cancelQueries({
        queryKey: ['whatsapp', 'messages', conversationId],
      })

      const optimisticId = `${OPTIMISTIC_MESSAGE_PREFIX}${crypto.randomUUID()}`
      const previousMessages = queryClient.getQueryData<MessagesCache>([
        'whatsapp',
        'messages',
        conversationId,
      ])
      const optimisticMessage = createOptimisticMessage(
        conversationId,
        text,
        optimisticId,
      )

      queryClient.setQueryData<MessagesCache>(
        ['whatsapp', 'messages', conversationId],
        (old) => prependMessageToCache(old, optimisticMessage),
      )

      return { previousMessages, optimisticId }
    },
    onSuccess: async (_result, _text, context) => {
      if (!conversationId || !context) return
      // API returns { providerMessageId, conversationId } (no `message`).
      // Invalidate the messages query so the real message is refetched
      // (SSE/poll) and replaces the optimistic one.
      await queryClient.invalidateQueries({
        queryKey: ['whatsapp', 'messages', conversationId],
      })
      // La respuesta puede limpiar needsReply → invalidar cachés de leads
      // (listados + panel de notificaciones del bell) y el lead atendido,
      // que es donde vive el badge "requiere respuesta" del encabezado.
      void queryClient.invalidateQueries({ queryKey: ['leads'] })
      void queryClient.invalidateQueries({ queryKey: ['unread-count'] })
      if (leadId) {
        void queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      }
    },
    onError: (_error, _text, context) => {
      if (!conversationId || !context?.previousMessages) return

      queryClient.setQueryData(
        ['whatsapp', 'messages', conversationId],
        context.previousMessages,
      )
    },
  })
}