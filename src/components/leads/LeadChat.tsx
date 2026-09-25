import { MessageList } from '@/components/whatsapp/MessageList'
import { MessageComposer } from '@/components/whatsapp/MessageComposer'
import { useMessages } from '@/hooks/useMessages'

interface LeadChatProps {
  conversationId: string | null
  leadId: string
  campaignId?: string
}

interface ChatContentProps {
  conversationId: string
  leadId: string
  campaignId?: string
}

export function LeadChat({ conversationId, leadId, campaignId }: LeadChatProps) {
  if (conversationId == null) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center">
        <div className="rounded-lg border border-surface-border bg-surface-card px-6 py-8 text-center text-sm text-text-muted">
          Este lead no tiene conversación de WhatsApp activa
        </div>
      </div>
    )
  }

  return <ChatContent conversationId={conversationId} leadId={leadId} campaignId={campaignId} />
}

function ChatContent({ conversationId, leadId: _leadId, campaignId }: ChatContentProps) {
  const q = useMessages(conversationId)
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
      <MessageComposer conversationId={conversationId} campaignId={campaignId} />
    </div>
  )
}