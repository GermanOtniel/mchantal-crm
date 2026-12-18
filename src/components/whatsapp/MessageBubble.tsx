import { useState } from 'react'
import { FileText, Download, Loader2, X, AudioLines, Video } from 'lucide-react'
import type { Message } from '@/lib/api/whatsapp'
import { formatMessageTime } from '@/lib/formatRelativeTime'
import { cn } from '@/lib/utils'
import { cloudinaryDownloadUrl } from '@/lib/cloudinary'
import { MessageStatusIcon } from './MessageStatusIcon'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'

interface MessageBubbleProps {
  message: Message
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isOutbound = message.direction === 'outbound'
  const text = message.bodyText?.trim() || `[${message.type}]`

  const hasImage = message.mediaType === 'image' && message.mediaUrl
  const hasDocument = message.mediaType === 'document' && message.mediaUrl
  // Audio/video: no se descargan (ahorro de espacio en Cloudinary free) —
  // solo se anuncia qué mandó el lead para que el operador lo sepa.
  const unsupportedMedia =
    message.type === 'audio' ? { label: 'Audio', Icon: AudioLines }
      : message.type === 'video' ? { label: 'Video', Icon: Video }
        : null
  const isQuickReply = message.type === 'button'
  const isPending = message.status === 'pending'
  const [lightboxOpen, setLightboxOpen] = useState(false)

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
        {/* Image media — click opens lightbox */}
        {hasImage && (
          <div className="relative mb-1">
            <button
              type="button"
              onClick={() => !isPending && setLightboxOpen(true)}
              className="block w-full cursor-zoom-in disabled:cursor-default"
              disabled={isPending}
            >
              <img
                src={message.mediaUrl!}
                alt={message.mediaCaption ?? 'Imagen'}
                className={cn('max-h-64 w-full rounded-lg object-cover', isPending && 'opacity-60')}
                loading="lazy"
              />
            </button>
            {!isPending && (
              <a
                href={cloudinaryDownloadUrl(message.mediaUrl!)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity hover:bg-black/70',
                  'group-hover:opacity-100',
                )}
                aria-label="Descargar imagen"
                onClick={(e) => e.stopPropagation()}
              >
                <Download className="size-3.5" />
              </a>
            )}
            {isPending && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="size-6 animate-spin text-white drop-shadow" />
              </div>
            )}
          </div>
        )}

        {/* Document media — card with download + open buttons */}
        {hasDocument && (
          <div className="relative mb-1">
            <div
              className={cn(
                'flex items-center gap-2 rounded-lg border p-2 text-xs',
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
              {!isPending && (
                <a
                  href={cloudinaryDownloadUrl(message.mediaUrl!)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'ml-auto flex size-6 items-center justify-center rounded transition-colors',
                    isOutbound ? 'hover:bg-white/20' : 'hover:bg-surface-border',
                  )}
                  aria-label="Descargar archivo"
                >
                  <Download className="size-3.5" />
                </a>
              )}
            </div>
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
            ) : unsupportedMedia ? (
              <p className="flex items-center gap-1.5 whitespace-pre-wrap break-words opacity-80">
                <unsupportedMedia.Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{unsupportedMedia.label}</span>
              </p>
            ) : (
              <>
                {message.type === 'template' && (
                  <p className="mb-0.5 inline-flex items-center gap-1 rounded-full border border-white/20 px-1.5 py-0.5 text-[10px] leading-none text-white/80">
                    Plantilla
                  </p>
                )}
                {isQuickReply && (
                  <p
                    className={cn(
                      'mb-0.5 inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] leading-none',
                      isOutbound
                        ? 'border-white/20 text-white/80'
                        : 'border-surface-border bg-surface-hover text-text-muted',
                    )}
                  >
                    Respuesta rápida
                  </p>
                )}
                <p className="whitespace-pre-wrap break-words">{text}</p>
              </>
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

      {/* Lightbox dialog for images */}
      {hasImage && (
        <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
          <DialogContent
            className="max-w-[90vw] max-h-[90vh] border-surface-border bg-black/90 p-0 sm:max-w-[800px]"
            showCloseButton={false}
          >
            <DialogTitle className="sr-only">
              {message.mediaFileName ?? 'Imagen'}
            </DialogTitle>
            <div className="relative flex items-center justify-center">
              <img
                src={message.mediaUrl!}
                alt={message.mediaCaption ?? message.mediaFileName ?? 'Imagen'}
                className="max-h-[85vh] max-w-full rounded-lg object-contain"
              />
              <div className="absolute right-3 top-3 flex gap-2">
                <a
                  href={cloudinaryDownloadUrl(message.mediaUrl!)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/30"
                  aria-label="Descargar imagen"
                >
                  <Download className="size-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/30"
                  aria-label="Cerrar"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
            {message.mediaCaption && (
              <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-black/60 px-4 py-1.5 text-sm text-white backdrop-blur-sm">
                {message.mediaCaption}
              </p>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}