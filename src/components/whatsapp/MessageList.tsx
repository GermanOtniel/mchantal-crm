import { useCallback, useEffect, useRef } from 'react'
import { Loader2 } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import type { Message } from '@/lib/api/whatsapp'
import { MessageBubble } from './MessageBubble'

interface MessageListProps {
  messages: Message[]
  isLoading: boolean
  isFetchingNextPage: boolean
  hasNextPage: boolean
  onLoadOlder: () => void
}

export function MessageList({
  messages,
  isLoading,
  isFetchingNextPage,
  hasNextPage,
  onLoadOlder,
}: MessageListProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const prevMessageCountRef = useRef(0)
  const prevScrollHeightRef = useRef(0)
  const isPrependingRef = useRef(false)

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const el = viewportRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior })
  }, [])

  useEffect(() => {
    const el = viewportRef.current
    if (!el || isLoading) return

    const prevCount = prevMessageCountRef.current
    const currentCount = messages.length

    if (currentCount === 0) {
      prevMessageCountRef.current = 0
      return
    }

    if (isPrependingRef.current) {
      const heightDiff = el.scrollHeight - prevScrollHeightRef.current
      el.scrollTop = heightDiff
      isPrependingRef.current = false
    } else if (currentCount > prevCount || prevCount === 0) {
      scrollToBottom(prevCount === 0 ? 'auto' : 'smooth')
    }

    prevMessageCountRef.current = currentCount
  }, [messages, isLoading, scrollToBottom])

  function handleScroll() {
    const el = viewportRef.current
    if (!el || !hasNextPage || isFetchingNextPage) return

    if (el.scrollTop <= 48) {
      prevScrollHeightRef.current = el.scrollHeight
      isPrependingRef.current = true
      onLoadOlder()
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton
            key={i}
            className={`h-14 rounded-2xl ${i % 2 === 0 ? 'mr-auto w-2/3' : 'ml-auto w-1/2'}`}
          />
        ))}
      </div>
    )
  }

  if (messages.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6 text-sm text-text-muted">
        No hay mensajes en esta conversación.
      </div>
    )
  }

  return (
    <div
      ref={viewportRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 overflow-y-auto p-4"
    >
      <div className="flex flex-col gap-3">
        {isFetchingNextPage && (
          <div className="flex justify-center py-2">
            <Loader2 className="size-5 animate-spin text-text-muted" />
          </div>
        )}
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
      </div>
    </div>
  )
}