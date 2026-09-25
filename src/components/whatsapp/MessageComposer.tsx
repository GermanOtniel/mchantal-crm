import { useRef, useState, useMemo } from 'react'
import { SendHorizonal, Paperclip, FileText, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage } from '@/lib/api/auth'
import { useSendMessage } from '@/hooks/useSendMessage'
import { useSendMediaMessage } from '@/hooks/useSendMediaMessage'
import { useCampaignDocuments } from '@/hooks/useCampaignDocuments'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { CampaignDocument } from '@/lib/api/campaign-documents'

interface MessageComposerProps {
  conversationId: string
  campaignId?: string
}

function focusTextarea(textarea: HTMLTextAreaElement | null) {
  requestAnimationFrame(() => {
    textarea?.focus()
  })
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function MessageComposer({ conversationId, campaignId }: MessageComposerProps) {
  const [text, setText] = useState('')
  const [showDocPicker, setShowDocPicker] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<CampaignDocument | null>(null)
  const [caption, setCaption] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const sendMessage = useSendMessage(conversationId)
  const sendMedia = useSendMediaMessage(conversationId)
  const canSend = usePermission(PERMISSIONS.LEADS_ATTEND)
  const { data: documents, isLoading: docsLoading } = useCampaignDocuments(campaignId)

  const activeDocs = useMemo(
    () => documents?.filter((d) => !('deletedAt' in d) || !(d as Record<string, unknown>).deletedAt) ?? [],
    [documents],
  )

  if (!canSend) {
    return null
  }

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault()

    // If a document is selected, send media
    if (selectedDoc) {
      const captionText = caption.trim()
      sendMedia.mutate(
        {
          conversationId,
          campaignDocumentId: selectedDoc.id,
          caption: captionText || undefined,
          _optimistic: {
            cloudinaryUrl: selectedDoc.cloudinaryUrl,
            mimeType: selectedDoc.mimeType,
            fileName: selectedDoc.fileName,
          },
        } as Parameters<typeof sendMedia.mutate>[0],
        {
          onSuccess: () => {
            setSelectedDoc(null)
            setCaption('')
            setShowDocPicker(false)
            focusTextarea(textareaRef.current)
          },
          onError: (error) => {
            toast.error(getApiErrorMessage(error, 'No se pudo enviar el documento.'))
          },
        },
      )
      return
    }

    const trimmed = text.trim()
    if (!trimmed) return

    const textToSend = trimmed
    setText('')
    focusTextarea(textareaRef.current)

    sendMessage.mutate(textToSend, {
      onError: (error) => {
        setText((current) => current || textToSend)
        focusTextarea(textareaRef.current)
        toast.error(getApiErrorMessage(error, 'No se pudo enviar el mensaje.'))
      },
    })
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="shrink-0">
      {/* Document picker popover */}
      {showDocPicker && (
        <div className="border-t border-surface-border bg-surface-card p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted">Documentos de la campaña</span>
            <button
              type="button"
              onClick={() => { setShowDocPicker(false); setSelectedDoc(null) }}
              className="text-text-muted hover:text-text-base"
            >
              <X className="size-4" />
            </button>
          </div>
          {docsLoading && (
            <p className="text-xs text-text-muted">Cargando…</p>
          )}
          {!docsLoading && activeDocs.length === 0 && (
            <p className="text-xs text-text-muted">No hay documentos en esta campaña.</p>
          )}
          <div className="flex max-h-48 flex-col gap-1 overflow-y-auto">
            {activeDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => { setSelectedDoc(doc); setShowDocPicker(false); setCaption('') }}
                className={cn(
                  'flex items-center gap-2 rounded-lg border p-2 text-left text-xs transition-colors',
                  selectedDoc?.id === doc.id
                    ? 'border-brand-primary bg-brand-primary/5'
                    : 'border-surface-border hover:bg-surface-hover',
                )}
              >
                {doc.mimeType.startsWith('image/') ? (
                  <img
                    src={doc.cloudinaryUrl}
                    alt={doc.displayName}
                    className="size-10 rounded object-cover"
                  />
                ) : (
                  <div className="flex size-10 items-center justify-center rounded bg-surface-hover">
                    <FileText className="size-5 text-text-muted" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-text-base">{doc.displayName}</p>
                  <p className="truncate text-text-muted">{doc.fileName} · {formatFileSize(doc.fileSize)}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Selected document preview */}
      {selectedDoc && (
        <div className="flex items-center gap-2 border-t border-surface-border bg-surface-card p-2">
          {selectedDoc.mimeType.startsWith('image/') ? (
            <img
              src={selectedDoc.cloudinaryUrl}
              alt={selectedDoc.displayName}
              className="size-10 rounded object-cover"
            />
          ) : (
            <div className="flex size-10 items-center justify-center rounded bg-surface-hover">
              <FileText className="size-5 text-text-muted" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-text-base">{selectedDoc.displayName}</p>
            <p className="truncate text-xs text-text-muted">{selectedDoc.fileName}</p>
          </div>
          <button
            type="button"
            onClick={() => { setSelectedDoc(null); setCaption('') }}
            className="text-text-muted hover:text-text-base"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border-t border-surface-border bg-surface-card p-3 pb-2 sm:p-4"
      >
        {campaignId && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setShowDocPicker((v) => !v)}
            className="shrink-0 text-text-muted hover:text-text-base"
            aria-label="Adjuntar documento"
          >
            <Paperclip />
          </Button>
        )}
        {selectedDoc ? (
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Caption (opcional)…"
            className="min-h-[44px] flex-1 rounded-md border border-surface-border bg-surface-card px-3 py-2 text-sm"
          />
        ) : (
          <Textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Escribe un mensaje..."
            rows={2}
            className="min-h-[44px] resize-none"
          />
        )}
        <Button
          type="submit"
          size="icon"
          disabled={(!text.trim() && !selectedDoc) || sendMedia.isPending}
          className="shrink-0 bg-brand-primary text-white hover:bg-brand-primary-hover"
          aria-label={selectedDoc ? 'Enviar documento' : 'Enviar mensaje'}
        >
          {sendMedia.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <SendHorizonal />
          )}
        </Button>
      </form>
    </div>
  )
}