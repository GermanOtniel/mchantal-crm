import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Loader2, Info, MessageSquareText, Activity } from 'lucide-react'
import { fetchLead, fetchLeadTimeline } from '@/lib/api/leads'
import { LeadAttendHeader } from '@/components/leads/LeadAttendHeader'
import { LeadChat } from '@/components/leads/LeadChat'
import { LeadQASummary } from '@/components/leads/LeadQASummary'
import { LeadTimeline } from '@/components/leads/LeadTimeline'
import { cn } from '@/lib/utils'

type MobilePanel = 'none' | 'info' | 'qa' | 'activity'

export function LeadAttendPage() {
  const { id } = useParams<{ id: string }>()
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>('none')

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

  const onMutated = () => {
    void leadQuery.refetch()
    void timelineQuery.refetch()
  }

  return (
    <>
      {/* ── Desktop layout (≥ lg): same as before ── */}
      <div className="hidden flex-col gap-4 lg:flex">
        <LeadAttendHeader lead={lead} onMutated={onMutated} />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:h-[calc(100dvh-13rem)]">
          {/* Chat */}
          <div className="h-full min-h-0">
            <LeadChat
              conversationId={lead.conversationId}
              leadId={lead.id}
              campaignId={lead.campaignId}
              messagingWindow={lead.messagingWindow}
              templateLock={lead.templateLock}
            />
          </div>

          {/* Panel derecho: Q&A + timeline */}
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

      {/* ── Mobile layout (< lg): chat fills screen, panels via buttons ── */}
      <div className="flex h-[calc(100dvh-3.5rem)] flex-col lg:hidden">
        {/* Quick action bar */}
        <div className="flex items-center gap-2 border-b border-surface-border bg-surface-card px-2 py-2">
          <button
            onClick={() => setMobilePanel(mobilePanel === 'info' ? 'none' : 'info')}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              mobilePanel === 'info' ? 'bg-brand-primary text-white' : 'text-text-muted hover:bg-muted',
            )}
          >
            <Info className="size-3.5" /> Info
          </button>
          <button
            onClick={() => setMobilePanel(mobilePanel === 'qa' ? 'none' : 'qa')}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              mobilePanel === 'qa' ? 'bg-brand-primary text-white' : 'text-text-muted hover:bg-muted',
            )}
          >
            <MessageSquareText className="size-3.5" /> Respuestas
          </button>
          <button
            onClick={() => setMobilePanel(mobilePanel === 'activity' ? 'none' : 'activity')}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              mobilePanel === 'activity' ? 'bg-brand-primary text-white' : 'text-text-muted hover:bg-muted',
            )}
          >
            <Activity className="size-3.5" /> Actividad
          </button>
        </div>

        {/* Expandable panel */}
        {mobilePanel !== 'none' && (
          <div className="max-h-[40dvh] shrink-0 overflow-y-auto border-b border-surface-border bg-surface-card">
            {mobilePanel === 'info' && <LeadAttendHeader lead={lead} onMutated={onMutated} />}
            {mobilePanel === 'qa' && (
              <div className="p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">Respuestas del flujo automático</p>
                <LeadQASummary items={lead.answers} />
              </div>
            )}
            {mobilePanel === 'activity' && (
              <div className="p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">Actividad</p>
                <LeadTimeline events={timelineQuery.data ?? []} />
              </div>
            )}
          </div>
        )}

        {/* Chat fills remaining space */}
        <div className="min-h-0 flex-1">
          <LeadChat
            conversationId={lead.conversationId}
            leadId={lead.id}
            campaignId={lead.campaignId}
            messagingWindow={lead.messagingWindow}
            templateLock={lead.templateLock}
          />
        </div>
      </div>
    </>
  )
}