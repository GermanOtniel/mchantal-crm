import { useQuery } from '@tanstack/react-query'
import { Loader2, Inbox } from 'lucide-react'
import { fetchLeads } from '@/lib/api/leads'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

function summarizeAnswers(answers: Record<string, string>): string {
  const entries = Object.entries(answers)
  if (entries.length === 0) return '—'
  return entries.map(([k, v]) => `${k}=${v}`).join(' · ')
}

function AssignmentBadge({ mode, name }: { mode: string | null; name: string | null }) {
  if (!mode) return <Badge variant="outline" className="border-surface-border text-text-muted">Sin asignar</Badge>
  if (mode === 'manual') return <Badge className="bg-warning/10 text-warning">Pendiente manual</Badge>
  if (mode === 'executive') return <Badge className="bg-success/10 text-success">{name ?? 'Ejecutivo'}</Badge>
  return <Badge className="bg-success/10 text-success">{name ?? 'Pool'}</Badge>
}

export function LeadsPage() {
  const { data: leads, isLoading } = useQuery({ queryKey: ['leads'], queryFn: fetchLeads })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-text-base">Leads</h1>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando…
        </div>
      ) : !leads || leads.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-surface-border bg-surface-card p-10 text-center">
          <Inbox className="size-8 text-text-muted" />
          <p className="text-sm text-text-muted">Aún no hay leads inscritos.</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Folio</TableHead>
              <TableHead>Contacto</TableHead>
              <TableHead>Campaña</TableHead>
              <TableHead>Respuestas</TableHead>
              <TableHead>Asignación</TableHead>
              <TableHead>Inscrito</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="font-medium text-text-base">
                  <code>{l.folio ?? '—'}</code>
                </TableCell>
                <TableCell className="text-text-muted">
                  {l.contactName ?? l.contactWaId}
                </TableCell>
                <TableCell className="text-text-muted">{l.campaignName}</TableCell>
                <TableCell className="text-text-muted">
                  <span className={cn('text-xs')}>{summarizeAnswers(l.answers)}</span>
                </TableCell>
                <TableCell>
                  <AssignmentBadge mode={l.assignmentMode} name={l.assignedExecutiveName} />
                </TableCell>
                <TableCell className="text-text-muted">
                  {new Date(l.enrolledAt).toLocaleDateString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}