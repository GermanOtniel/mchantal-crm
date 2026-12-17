import { useRef, useState, useMemo } from 'react'
import { SendHorizonal, Paperclip, FileText, X, Loader2 } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage } from '@/lib/api/auth'
import { useSendMessage } from '@/hooks/useSendMessage'
import { useSendMediaMessage } from '@/hooks/useSendMediaMessage'
import { useCampaignDocuments } from '@/hooks/useCampaignDocuments'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { cn } from '@/lib/utils'
import { isWindowBlocked, useWindowClock } from '@/lib/whatsapp/window'
import { MessagingWindowBanner } from './MessagingWindowBanner'
import { TemplatePickerDialog } from './TemplatePickerDialog'
import { toast } from 'sonner'
import type { CampaignDocument } from '@/lib/api/campaign-documents'
import type { CustomerWindow, TemplateLock } from '@/lib/api/leads'

interface MessageComposerProps {
  conversationId: string
  campaignId?: string
  /** Ventana de 24 h derivada del API; si falta, el composer no se bloquea. */
  messagingWindow?: CustomerWindow
  /** Candado de costo de plantillas (cooldown/tope) del lead. */
  templateLock?: TemplateLock
  /** Necesario para refrescar el lead cuando Meta rechaza por ventana cerrada. */
  leadId?: string
}

const OPEN_WINDOW: CustomerWindow = {
  status: 'open',
  lastInboundAt: null,
  expiresAt: null,
  remainingMs: 0,
}

const WINDOW_BLOCKED_PLACEHOLDER =
  'La ventana de 24 h se cerró: solo puedes enviar plantillas aprobadas por Meta.'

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

export function MessageComposer({ conversationId, campaignId, messagingWindow, leadId, templateLock }: MessageComposerProps) {
  const [text, setText] = useState('')
  const [showDocPicker, setShowDocPicker] = useState(false)
  const [showTemplatePicker, setShowTemplatePicker] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<CampaignDocument | null>(null)
  const [caption, setCaption] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const sendMessage = useSendMessage(conversationId, leadId)
  const sendMedia = useSendMediaMessage(conversationId, leadId)
  const canSend = usePermission(PERMISSIONS.LEADS_ATTEND)
  // Enviar plantillas es UN permiso aparte: leads.attend ya no lo hereda.
  const canSendTemplates = usePermission(PERMISSIONS.WHATSAPP_TEMPLATES_SEND)
  const { data: documents, isLoading: docsLoading } = useCampaignDocuments(campaignId)
  const queryClient = useQueryClient()
  const { state: windowState } = useWindowClock(messagingWindow ?? OPEN_WINDOW)
  const windowBlocked = messagingWindow != null && isWindowBlocked(windowState)

  const activeDocs = useMemo(
    () => documents?.filter((d) => !('deletedAt' in d) || !(d as Record<string, unknown>).deletedAt) ?? [],
    [documents],
  )

  if (!canSend) {
    return null
  }

  /**
   * Meta rechazó por ventana cerrada (carrera entre render y envío, o caché
   * stale): se explica el motivo y se refresca el lead para que el banner y el
   * composer se bloqueen con el estado real.
   */
  function handleSendError(error: unknown, fallback: string) {
    const code = isAxiosError(error)
      ? (error.response?.data as { code?: string } | undefined)?.code
      : undefined

    if (code === 'WINDOW_CLOSED') {
      toast.error('La ventana de 24 h se cerró. Solo puedes contactar al lead con una plantilla aprobada.')
      if (leadId) {
        void queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      }
      return
    }

    toast.error(getApiErrorMessage(error, fallback))
  }

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault()
    if (windowBlocked) return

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
            handleSendError(error, 'No se pudo enviar el documento.')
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
        handleSendError(error, 'No se pudo enviar el mensaje.')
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
      {messagingWindow != null && <MessagingWindowBanner window={messagingWindow} />}
      {/* Re-engagement: solo con el permiso whatsapp_templates.send (separado de leads.attend). */}
      {windowBlocked && canSendTemplates && (
        <div className="flex items-center justify-between gap-2 border-t border-surface-border bg-amber-50 px-3 py-2 sm:px-4">
          <p className="truncate text-xs text-amber-800">
            Contacta al lead con una plantilla aprobada (tiene costo por mensaje entregado).
          </p>
          <button
            type="button"
            onClick={() => setShowTemplatePicker(true)}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-primary-hover"
            aria-label="Enviar plantilla"
          >
            <FileText className="size-3.5" />
            Enviar plantilla
          </button>
        </div>
      )}
      {showTemplatePicker && (
        <TemplatePickerDialog
          open
          onClose={() => setShowTemplatePicker(false)}
          conversationId={conversationId}
          leadId={leadId}
          templateLock={templateLock}
        />
      )}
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
            disabled={windowBlocked}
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
            disabled={windowBlocked}
            className="min-h-[44px] flex-1 rounded-md border border-surface-border bg-surface-card px-3 py-2 text-sm"
          />
        ) : (
          <Textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={windowBlocked ? WINDOW_BLOCKED_PLACEHOLDER : 'Escribe un mensaje...'}
            disabled={windowBlocked}
            rows={2}
            className="min-h-[44px] resize-none"
          />
        )}
        <Button
          type="submit"
          size="icon"
          disabled={windowBlocked || (!text.trim() && !selectedDoc) || sendMedia.isPending}
          className="shrink-0 bg-brand-primary text-white hover:bg-brand-primary-hover"
          aria-label={selectedDoc ? 'Enviar documento' : 'Enviar mensaje'}
          title={windowBlocked ? 'Ventana de 24 h cerrada: solo plantillas aprobadas' : undefined}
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