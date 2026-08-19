import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { fetchLeadExecutives, reassignLead } from '@/lib/api/leads'
import { getApiErrorMessage } from '@/lib/api/auth'

interface Props {
  lead: { id: string; folio: string | null; campaignName: string }
  open: boolean
  onOpenChange: (open: boolean) => void
  onReassigned?: () => void
}

export function LeadReassignDialog({ lead, open, onOpenChange, onReassigned }: Props) {
  const queryClient = useQueryClient()
  const [selectedUserId, setSelectedUserId] = useState('')
  const [reason, setReason] = useState('')

  const executivesQuery = useQuery({
    queryKey: ['lead', lead.id, 'executives'],
    queryFn: () => fetchLeadExecutives(lead.id),
    enabled: open,
  })

  useEffect(() => {
    if (open) {
      setSelectedUserId('')
      setReason('')
    }
  }, [open])

  useEffect(() => {
    if (open && executivesQuery.isError) {
      toast.error('No se pudo cargar la lista de ejecutivos.')
    }
  }, [open, executivesQuery.isError])

  const mutation = useMutation({
    mutationFn: () =>
      reassignLead(lead.id, {
        assigneeUserId: selectedUserId ? selectedUserId : null,
        reason,
      }),
    onSuccess: () => {
      toast.success('Lead reasignado')
      void queryClient.invalidateQueries({ queryKey: ['lead', lead.id] })
      void queryClient.invalidateQueries({ queryKey: ['lead-timeline', lead.id] })
      void queryClient.invalidateQueries({ queryKey: ['leads'] })
      onReassigned?.()
      onOpenChange(false)
      setSelectedUserId('')
      setReason('')
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'No se pudo reasignar el lead.'))
    },
  })

  const disabled = reason.trim() === '' || mutation.isPending

  const contextLine = [lead.campaignName, lead.folio].filter(Boolean).join(' · ')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reasignar lead</DialogTitle>
          {contextLine && <DialogDescription>{contextLine}</DialogDescription>}
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (disabled) return
            mutation.mutate()
          }}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="reassign-executive">Ejecutivo</Label>
            <select
              id="reassign-executive"
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              disabled={executivesQuery.isLoading}
            >
              <option value="">Sin asignar</option>
              {(executivesQuery.data ?? []).map((exec) => (
                <option key={exec.userId} value={exec.userId}>
                  {exec.fullName} ({exec.activeLeads} activos)
                </option>
              ))}
            </select>
            {executivesQuery.isLoading && (
              <p className="text-xs text-muted-foreground">Cargando ejecutivos…</p>
            )}
            {executivesQuery.isError && (
              <p className="text-sm text-destructive">
                No se pudo cargar la lista de ejecutivos. Intenta cerrar y abrir el diálogo.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reassign-reason">Razón</Label>
            <Textarea
              id="reassign-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe el motivo de la reasignación"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={disabled}
              className="bg-brand-primary text-white hover:bg-brand-primary-hover"
            >
              {mutation.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}