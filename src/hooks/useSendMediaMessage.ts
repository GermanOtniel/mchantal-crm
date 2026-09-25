import { useMutation, useQueryClient } from '@tanstack/react-query'
import { sendMediaMessage, type SendMediaMessagePayload } from '@/lib/api/whatsapp'

export function useSendMediaMessage(conversationId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SendMediaMessagePayload) => sendMediaMessage(payload),
    onSuccess: async () => {
      if (!conversationId) return
      await queryClient.invalidateQueries({
        queryKey: ['whatsapp', 'messages', conversationId],
      })
    },
  })
}