import type { Message } from '@/lib/api/whatsapp'
import { formatMessageTime } from '@/lib/formatRelativeTime'
import { cn } from '@/lib/utils'
import { MessageStatusIcon } from './MessageStatusIcon'

interface MessageBubbleProps {
  message: Message
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isOutbound = message.direction === 'outbound'
  const text = message.bodyText?.trim() || `[${message.type}]`

  return (
    <div
      className={cn(
        'flex w-full',
        isOutbound ? 'justify-end' : 'justify-start',
      )}
    >
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm sm:max-w-[75%]',
          isOutbound
            ? 'rounded-br-md bg-brand-primary text-white'
            : 'rounded-bl-md border border-surface-border bg-surface-card text-text-base',
        )}
      >
        <p className="whitespace-pre-wrap break-words">{text}</p>
        <div
          className={cn(
            'mt-1 flex items-center justify-end gap-1 text-[10px]',
            isOutbound ? 'text-white/70' : 'text-text-muted',
          )}
        >
          <span>{formatMessageTime(message.sentAt)}</span>
          {isOutbound && <MessageStatusIcon status={message.status} />}
        </div>
      </div>
    </div>
  )
}