import { useInfiniteQuery } from '@tanstack/react-query'
import { listMessages } from '@/lib/api/whatsapp'

const MESSAGES_PAGE_SIZE = 50
const FALLBACK_POLL_INTERVAL_MS = 60_000

export function useMessages(conversationId: string | undefined) {
  return useInfiniteQuery({
    queryKey: ['whatsapp', 'messages', conversationId],
    queryFn: ({ pageParam }) =>
      listMessages(conversationId!, {
        limit: MESSAGES_PAGE_SIZE,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(conversationId),
    refetchInterval: conversationId ? FALLBACK_POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
  })
}