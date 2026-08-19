import { useRef, useState } from 'react'
import { SendHorizonal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage } from '@/lib/api/auth'
import { useSendMessage } from '@/hooks/useSendMessage'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { toast } from 'sonner'

interface MessageComposerProps {
  conversationId: string
}

function focusTextarea(textarea: HTMLTextAreaElement | null) {
  requestAnimationFrame(() => {
    textarea?.focus()
  })
}

export function MessageComposer({ conversationId }: MessageComposerProps) {
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const sendMessage = useSendMessage(conversationId)
  const canSend = usePermission(PERMISSIONS.LEADS_ATTEND)

  if (!canSend) {
    return null
  }

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault()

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
    <form
      onSubmit={handleSubmit}
      className="flex shrink-0 items-end gap-2 border-t border-surface-border bg-surface-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4"
    >
      <Textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Escribe un mensaje..."
        rows={2}
        className="min-h-[44px] resize-none"
      />
      <Button
        type="submit"
        size="icon"
        disabled={!text.trim()}
        className="shrink-0 bg-brand-primary text-white hover:bg-brand-primary-hover"
        aria-label="Enviar mensaje"
      >
        <SendHorizonal />
      </Button>
    </form>
  )
}