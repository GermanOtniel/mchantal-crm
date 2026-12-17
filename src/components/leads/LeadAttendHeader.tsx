import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { LeadReassignDialog } from './LeadReassignDialog'
import { LeadStatusDialog } from './LeadStatusDialog'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { clearNeedsReply, resumeLeadFlow, type LeadDetail } from '@/lib/api/leads'
import { getApiErrorMessage } from '@/lib/api/auth'
import { STATUS_LABELS } from '@/lib/leads/statusLabels'

interface LeadAttendHeaderProps {
  lead: LeadDetail
  onMutated?: () => void
}

export function LeadAttendHeader({ lead, onMutated }: LeadAttendHeaderProps) {
  const canReassign = usePermission(PERMISSIONS.LEADS_REASSIGN)
  const canChangeStatus = usePermission(PERMISSIONS.LEADS_CHANGE_STATUS)
  const canClear = usePermission(PERMISSIONS.LEADS_CLEAR_NEEDS_REPLY)
  const canAttend = usePermission(PERMISSIONS.LEADS_ATTEND)

  const queryClient = useQueryClient()
  const [reassignOpen, setReassignOpen] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)

  const clearMutation = useMutation({
    mutationFn: () => clearNeedsReply(lead.id),
    onSuccess: () => {
      toast.success('Marcado como atendido')
      void queryClient.invalidateQueries({ queryKey: ['lead', lead.id] })
      void queryClient.invalidateQueries({ queryKey: ['leads'] })
      void queryClient.invalidateQueries({ queryKey: ['lead-timeline', lead.id] })
      onMutated?.()
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, 'No se pudo marcar como atendido.')),
  })

  const resumeMutation = useMutation({
    mutationFn: () => resumeLeadFlow(lead.id),
    onSuccess: () => {
      toast.success('Flujo reanudado')
      void queryClient.invalidateQueries({ queryKey: ['lead', lead.id] })
      void queryClient.invalidateQueries({ queryKey: ['lead-timeline', lead.id] })
      onMutated?.()
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, 'No se pudo reanudar el flujo.')),
  })

  return (
    <div className="rounded-lg border border-surface-border bg-surface-card p-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <Info label="Folio">
          <code className="font-mono text-text-base">{lead.folio ?? '—'}</code>
        </Info>
        <Info label="Contacto">
          <span className="text-text-base">
            {lead.contact.name ?? lead.contact.waId}
            <span className="ml-1 text-text-muted">({lead.contact.waId})</span>
          </span>
        </Info>
        <Info label="Campaña">
          <span className="text-text-base">{lead.campaignName}</span>
        </Info>
        <Info label="Estatus">
          <Badge variant="outline">{STATUS_LABELS[lead.status] ?? lead.status}</Badge>
        </Info>
        <Info label="Asignación">
          <span className="text-text-base">
            {lead.assignedExecutive?.fullName ?? 'Sin asignar'}
          </span>
        </Info>
        <Info label="Respuesta">
          {lead.needsReply ? (
            <Badge className="bg-warning/10 text-warning">Requiere respuesta</Badge>
          ) : (
            <span className="text-text-muted">—</span>
          )}
        </Info>
        <Info label="Inscrito">
          <span className="text-text-muted">
            {new Date(lead.enrolledAt).toLocaleDateString()}
          </span>
        </Info>
      </div>

      {lead.messageStats && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-text-muted">
          <span className="rounded-full border border-surface-border bg-surface-muted/30 px-2 py-0.5">
            Enviados: <span className="tabular-nums text-text-base">{lead.messageStats.outboundSent}</span>
          </span>
          <span className="rounded-full border border-surface-border bg-surface-muted/30 px-2 py-0.5">
            Con costo: <span className="tabular-nums text-text-base">{lead.messageStats.charged}</span>
          </span>
          <span className="rounded-full border border-surface-border bg-surface-muted/30 px-2 py-0.5">
            Plantillas: <span className="tabular-nums text-text-base">{lead.messageStats.templatesSent}</span>
          </span>
          <span className="rounded-full border border-surface-border bg-surface-muted/30 px-2 py-0.5">
            Costo aprox.: <span className="tabular-nums text-text-base">MX$ {lead.messageStats.templateSpendMxn.toFixed(2)}</span>
          </span>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {canReassign && (
          <Button variant="outline" onClick={() => setReassignOpen(true)}>
            Reasignar
          </Button>
        )}
        {canChangeStatus && (
          <Button variant="outline" onClick={() => setStatusOpen(true)}>
            Cambiar estatus
          </Button>
        )}
        {canClear && lead.needsReply && (
          <Button
            variant="outline"
            disabled={clearMutation.isPending}
            onClick={() => clearMutation.mutate()}
          >
            {clearMutation.isPending ? 'Marcando…' : 'Marcar como atendido'}
          </Button>
        )}
        {canAttend && lead.flowState === 'paused' && (
          <Button
            variant="outline"
            disabled={resumeMutation.isPending}
            onClick={() => resumeMutation.mutate()}
          >
            {resumeMutation.isPending ? 'Reanudando…' : 'Reanudar flujo'}
          </Button>
        )}
      </div>

      {canReassign && (
        <LeadReassignDialog
          lead={{ id: lead.id, folio: lead.folio, campaignName: lead.campaignName }}
          open={reassignOpen}
          onOpenChange={setReassignOpen}
        />
      )}
      {canChangeStatus && (
        <LeadStatusDialog
          lead={{ id: lead.id, status: lead.status }}
          open={statusOpen}
          onOpenChange={setStatusOpen}
          siblings={lead.siblings}
        />
      )}
    </div>
  )
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-text-muted">{label}</span>
      <div>{children}</div>
    </div>
  )
}