import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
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
import { changeLeadStatus } from '@/lib/api/leads'
import { getApiErrorMessage } from '@/lib/api/auth'

const STATUS_LABELS: Record<string, string> = {
  new: 'Nuevo',
  in_progress: 'En progreso',
  on_hold: 'En espera',
  qualified: 'Calificado',
  disqualified: 'Descartado',
}

const ALL_STATUSES = ['new', 'in_progress', 'on_hold', 'qualified', 'disqualified']

interface Props {
  lead: { id: string; status: string }
  open: boolean
  onOpenChange: (open: boolean) => void
  onChanged?: () => void
}

export function LeadStatusDialog({ lead, open, onOpenChange, onChanged }: Props) {
  const queryClient = useQueryClient()
  const available = ALL_STATUSES.filter((s) => s !== lead.status)
  const [status, setStatus] = useState(available[0] ?? '')
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (open) {
      setStatus(available[0] ?? '')
      setReason('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lead.status])

  const mutation = useMutation({
    mutationFn: () => changeLeadStatus(lead.id, { status, reason }),
    onSuccess: () => {
      toast.success('Estatus actualizado')
      void queryClient.invalidateQueries({ queryKey: ['lead', lead.id] })
      void queryClient.invalidateQueries({ queryKey: ['lead-timeline', lead.id] })
      void queryClient.invalidateQueries({ queryKey: ['leads'] })
      onChanged?.()
      onOpenChange(false)
      setStatus(available[0] ?? '')
      setReason('')
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'No se pudo cambiar el estatus.'))
    },
  })

  const disabled = reason.trim() === '' || mutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cambiar estatus</DialogTitle>
          <DialogDescription>
            Indica el motivo del cambio del lead.
          </DialogDescription>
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
            <Label htmlFor="status-select">Estatus</Label>
            <select
              id="status-select"
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {available.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status-reason">Razón</Label>
            <Textarea
              id="status-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe el motivo del cambio"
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