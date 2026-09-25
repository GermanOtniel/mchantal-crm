import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { fetchLead, fetchLeadTimeline, clearNeedsReply } from '@/lib/api/leads'
import { LeadAttendHeader } from '@/components/leads/LeadAttendHeader'
import { LeadChat } from '@/components/leads/LeadChat'
import { LeadQASummary } from '@/components/leads/LeadQASummary'
import { LeadTimeline } from '@/components/leads/LeadTimeline'

export function LeadAttendPage() {
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()

  const leadQuery = useQuery({
    queryKey: ['lead', id],
    queryFn: () => fetchLead(id!),
    enabled: Boolean(id),
  })

  const timelineQuery = useQuery({
    queryKey: ['lead-timeline', id],
    queryFn: () => fetchLeadTimeline(id!),
    enabled: Boolean(id),
  })

  // Auto-clear needsReply when attending the lead
  useEffect(() => {
    if (leadQuery.data?.needsReply && id) {
      void clearNeedsReply(id).then(() => {
        void queryClient.invalidateQueries({ queryKey: ['lead', id] })
        void queryClient.invalidateQueries({ queryKey: ['leads'] })
        void queryClient.invalidateQueries({ queryKey: ['unread-count'] })
      })
    }
  }, [leadQuery.data?.needsReply, id, queryClient])

  if (leadQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-text-muted">
        <Loader2 className="size-4 animate-spin" /> Cargando lead…
      </div>
    )
  }

  if (leadQuery.isError) {
    return (
      <div className="rounded-lg border border-surface-border bg-surface-card p-6 text-sm text-text-muted">
        No se pudo cargar el lead.
      </div>
    )
  }

  const lead = leadQuery.data
  if (!lead) return null

  return (
    <div className="flex flex-col gap-4">
      <LeadAttendHeader
        lead={lead}
        onMutated={() => {
          void leadQuery.refetch()
          void timelineQuery.refetch()
        }}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:h-[calc(100vh-13rem)]">
        {/* Chat */}
        <div className="h-[60vh] min-h-0 lg:h-full">
          <LeadChat conversationId={lead.conversationId} leadId={lead.id} campaignId={lead.campaignId} />
        </div>

        {/* Panel derecho: Q&A + timeline, ambos visibles con scroll interno */}
        <div className="flex h-full min-h-0 flex-col gap-4">
          <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-surface-border bg-surface-card">
            <div className="border-b border-surface-border px-4 py-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
              RESPUESTAS DEL FLUJO AUTOMATICO
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
              <LeadQASummary items={lead.answers} />
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-surface-border bg-surface-card">
            <div className="border-b border-surface-border px-4 py-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
              Actividad
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
              <LeadTimeline events={timelineQuery.data ?? []} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}