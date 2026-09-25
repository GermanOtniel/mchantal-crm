import { useQuery } from '@tanstack/react-query'
import { fetchUnreadCount } from '@/lib/api/leads'

export function useUnreadCount() {
  return useQuery({
    queryKey: ['unread-count'],
    queryFn: fetchUnreadCount,
    refetchInterval: 30_000,
  })
}