import { useMutation, useQueryClient } from '@tanstack/react-query'
import { sendTemplateMessage, type SendMessageResult } from '@/lib/api/whatsapp'

export type SendTemplateVariables = {
  templateId: string
  variables: string[] | Record<string, string>
}

/**
 * Envío de plantilla (re-engagement). Sin envío optimista: el dialog muestra
 * el preview y el mensaje real llega al refetch de mensajes. Refresca el lead
 * para que `templateLock` (cooldown) y el banner se actualicen.
 */
export function useSendTemplate(conversationId: string | undefined, leadId?: string) {
  const queryClient = useQueryClient()

  return useMutation<SendMessageResult, Error, SendTemplateVariables>({
    mutationFn: ({ templateId, variables }) =>
      sendTemplateMessage({ conversationId: conversationId!, templateId, variables }),
    onSuccess: async () => {
      if (!conversationId) return
      await queryClient.invalidateQueries({
        queryKey: ['whatsapp', 'messages', conversationId],
      })
      if (leadId) {
        void queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      }
    },
  })
}
