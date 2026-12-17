import { useMutation, useQueryClient } from '@tanstack/react-query'
import { sendMediaMessage, type SendMediaMessagePayload } from '@/lib/api/whatsapp'
import {
  createOptimisticMediaMessage,
  OPTIMISTIC_MESSAGE_PREFIX,
  prependMessageToCache,
  type MessagesCache,
} from '@/lib/whatsapp/messageCache'

export function useSendMediaMessage(conversationId: string | undefined, leadId?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SendMediaMessagePayload) => sendMediaMessage(payload),
    onMutate: async (payload) => {
      if (!conversationId) return

      await queryClient.cancelQueries({
        queryKey: ['whatsapp', 'messages', conversationId],
      })

      const previousMessages = queryClient.getQueryData<MessagesCache>([
        'whatsapp',
        'messages',
        conversationId,
      ])

      // Necesitamos la info del documento para el mensaje optimista.
      // La pasamos desde el composer via el payload extendido.
      const optimisticId = `${OPTIMISTIC_MESSAGE_PREFIX}${crypto.randomUUID()}`
      const docInfo = (payload as SendMediaMessagePayload & {
        _optimistic?: { cloudinaryUrl: string; mimeType: string; fileName: string }
      })._optimistic

      if (docInfo) {
        const mediaType = docInfo.mimeType.startsWith('image/') ? 'image' : 'document'
        const optimisticMessage = createOptimisticMediaMessage(
          conversationId,
          optimisticId,
          docInfo.cloudinaryUrl,
          mediaType,
          docInfo.fileName,
          payload.caption ?? null,
        )

        queryClient.setQueryData<MessagesCache>(
          ['whatsapp', 'messages', conversationId],
          (old) => prependMessageToCache(old, optimisticMessage),
        )
      }

      return { previousMessages, optimisticId }
    },
    onSuccess: async (_result, _payload, context) => {
      if (!conversationId || !context) return
      await queryClient.invalidateQueries({
        queryKey: ['whatsapp', 'messages', conversationId],
      })
      // Enviar archivo también limpia needsReply en el API: refrescar listados,
      // contador del bell y el lead atendido (badge del encabezado).
      void queryClient.invalidateQueries({ queryKey: ['leads'] })
      void queryClient.invalidateQueries({ queryKey: ['unread-count'] })
      if (leadId) {
        void queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      }
    },
    onError: (_error, _payload, context) => {
      if (!conversationId || !context?.previousMessages) return
      queryClient.setQueryData(
        ['whatsapp', 'messages', conversationId],
        context.previousMessages,
      )
    },
  })
}