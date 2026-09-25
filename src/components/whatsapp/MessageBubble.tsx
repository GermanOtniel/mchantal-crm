import { FileText, Download, Loader2 } from 'lucide-react'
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

  const hasImage = message.mediaType === 'image' && message.mediaUrl
  const hasDocument = message.mediaType === 'document' && message.mediaUrl
  const isPending = message.status === 'pending'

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
        {/* Image media */}
        {hasImage && (
          <div className="relative mb-1">
            <img
              src={message.mediaUrl!}
              alt={message.mediaCaption ?? 'Imagen'}
              className={cn('max-h-64 w-full rounded-lg object-cover', isPending && 'opacity-60')}
              loading="lazy"
            />
            {isPending && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="size-6 animate-spin text-white drop-shadow" />
              </div>
            )}
          </div>
        )}

        {/* Document media */}
        {hasDocument && (
          <div className="relative mb-1">
            <a
              href={message.mediaUrl!}
              download={message.mediaFileName ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'flex items-center gap-2 rounded-lg border p-2 text-xs no-underline',
                isOutbound
                  ? 'border-white/20 bg-white/10 text-white'
                  : 'border-surface-border bg-surface-hover text-text-base',
                isPending && 'opacity-60',
              )}
            >
              <FileText className="size-8 shrink-0" />
              <span className="truncate font-medium">
                {message.mediaFileName ?? 'documento.pdf'}
              </span>
              <Download className="ml-auto size-4 shrink-0 opacity-60" />
            </a>
            {isPending && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className={cn('size-5 animate-spin', isOutbound ? 'text-white' : 'text-text-muted')} />
              </div>
            )}
          </div>
        )}

        {/* Text, caption, or media placeholder fallback */}
        {(!hasImage && !hasDocument) && (
          <>
            {(message.mediaType === 'image' || message.mediaType === 'document') && !message.mediaUrl ? (
              <p className="flex items-center gap-1.5 whitespace-pre-wrap break-words opacity-60">
                <FileText className="size-4 shrink-0" />
                <span>{message.mediaFileName ?? `[${message.mediaType}]`}</span>
              </p>
            ) : (
              <p className="whitespace-pre-wrap break-words">{text}</p>
            )}
          </>
        )}
        {(hasImage || hasDocument) && message.mediaCaption && (
          <p className="whitespace-pre-wrap break-words">{message.mediaCaption}</p>
        )}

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