import { MessageList } from '@/components/whatsapp/MessageList'
import { MessageComposer } from '@/components/whatsapp/MessageComposer'
import { useMessages } from '@/hooks/useMessages'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import type { CustomerWindow, TemplateLock } from '@/lib/api/leads'

interface LeadChatProps {
  conversationId: string | null
  leadId: string
  campaignId?: string
  messagingWindow?: CustomerWindow
  templateLock?: TemplateLock
}

interface ChatContentProps {
  conversationId: string
  leadId: string
  campaignId?: string
  messagingWindow?: CustomerWindow
  templateLock?: TemplateLock
}

export function LeadChat({ conversationId, leadId, campaignId, messagingWindow, templateLock }: LeadChatProps) {
  if (conversationId == null) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center">
        <div className="rounded-lg border border-surface-border bg-surface-card px-6 py-8 text-center text-sm text-text-muted">
          Este lead no tiene conversación de WhatsApp activa
        </div>
      </div>
    )
  }

  return <ChatContent conversationId={conversationId} leadId={leadId} campaignId={campaignId} messagingWindow={messagingWindow} templateLock={templateLock} />
}

function ChatContent({ conversationId, leadId, campaignId, messagingWindow, templateLock }: ChatContentProps) {
  const q = useMessages(conversationId)
  // Visor (`leads.view` sin `leads.attend`): ve el historial, no puede responder.
  const canAttend = usePermission(PERMISSIONS.LEADS_ATTEND)
  const messages = q.data
    ? q.data.pages.flatMap((p) => p.items).slice().reverse()
    : []

  return (
    <div className="flex h-full min-h-0 flex-col">
      <MessageList
        messages={messages}
        isLoading={q.isLoading}
        isFetchingNextPage={q.isFetchingNextPage}
        hasNextPage={Boolean(q.hasNextPage)}
        onLoadOlder={() => void q.fetchNextPage()}
      />
      {canAttend ? (
        <MessageComposer
          conversationId={conversationId}
          campaignId={campaignId}
          messagingWindow={messagingWindow}
          leadId={leadId}
          templateLock={templateLock}
        />
      ) : (
        <div className="shrink-0 border-t border-surface-border bg-surface-muted/20 px-4 py-3 text-center text-xs text-text-muted">
          Solo lectura: no tienes permiso para responder este lead.
        </div>
      )}
    </div>
  )
}