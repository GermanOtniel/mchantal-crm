import { useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Loader2, Inbox } from 'lucide-react'
import { fetchLeads, fetchLeadFilterOptions, clearNeedsReply } from '@/lib/api/leads'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const STATUS_LABELS: Record<string, string> = {
  new: 'new',
  in_progress: 'in_progress',
  on_hold: 'on_hold',
  qualified: 'qualified',
  disqualified: 'disqualified',
}

function AssignmentBadge({ mode, name }: { mode: string | null; name: string | null }) {
  if (!mode) return <Badge variant="outline" className="border-surface-border text-text-muted">Sin asignar</Badge>
  if (mode === 'manual') return <Badge className="bg-warning/10 text-warning">Pendiente manual</Badge>
  return <Badge className="bg-success/10 text-success">{name ?? 'Asignado'}</Badge>
}

export function LeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const canCampaign = usePermission(PERMISSIONS.LEADS_FILTER_CAMPAIGN)
  const canStatus = usePermission(PERMISSIONS.LEADS_FILTER_STATUS)
  const canExecutive = usePermission(PERMISSIONS.LEADS_FILTER_EXECUTIVE)
  const canClear = usePermission(PERMISSIONS.LEADS_CLEAR_NEEDS_REPLY)

  const params = useMemo(
    () => ({
      page: Number(searchParams.get('page') ?? '1') || 1,
      campaignId: searchParams.get('campaignId') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      executiveId: searchParams.get('executiveId') ?? undefined,
      q: searchParams.get('q') ?? undefined,
    }),
    [searchParams],
  )

  const { data, isLoading } = useQuery({
    queryKey: ['leads', params],
    queryFn: () => fetchLeads(params),
  })

  const { data: options } = useQuery({
    queryKey: ['leads', 'filter-options'],
    queryFn: fetchLeadFilterOptions,
  })

  const qc = useQueryClient()
  const clearMutation = useMutation({
    mutationFn: (leadId: string) => clearNeedsReply(leadId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leads'] }),
  })

  function update(key: string, value?: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page') // reset paginación al cambiar filtros
    setSearchParams(next, { replace: false })
  }

  const items = data?.items ?? []
  const page = data?.page ?? params.page
  const totalPages = data?.totalPages ?? 0
  const total = data?.total ?? 0

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-text-base">Leads</h1>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {canCampaign && (
          <label className="space-y-1 text-sm">
            <span className="text-text-muted">Campaña</span>
            <select
              aria-label="Campaña"
              value={params.campaignId ?? ''}
              onChange={(e) => update('campaignId', e.target.value || undefined)}
              className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base"
            >
              <option value="">Todas</option>
              {options?.campaigns.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
        )}
        {canStatus && (
          <label className="space-y-1 text-sm">
            <span className="text-text-muted">Estatus</span>
            <select
              aria-label="Estatus"
              value={params.status ?? ''}
              onChange={(e) => update('status', e.target.value || undefined)}
              className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base"
            >
              <option value="">Todos</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </label>
        )}
        {canExecutive && (
          <label className="space-y-1 text-sm">
            <span className="text-text-muted">Ejecutivo</span>
            <select
              aria-label="Ejecutivo"
              value={params.executiveId ?? ''}
              onChange={(e) => update('executiveId', e.target.value || undefined)}
              className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base"
            >
              <option value="">Todos</option>
              {options?.executives.map((e) => (
                <option key={e.id} value={e.id}>{e.fullName}</option>
              ))}
            </select>
          </label>
        )}
        <label className="space-y-1 text-sm">
          <span className="text-text-muted">Buscar</span>
          <input
            aria-label="Buscar"
            placeholder="Folio o ID"
            value={params.q ?? ''}
            onChange={(e) => update('q', e.target.value || undefined)}
            className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base"
          />
        </label>
        <button
          onClick={() => setSearchParams(new URLSearchParams(), { replace: false })}
          className="border border-surface-border rounded px-3 py-1 text-sm text-text-muted hover:bg-surface-card"
        >
          Limpiar filtros
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando…
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-surface-border bg-surface-card p-10 text-center">
          <Inbox className="size-8 text-text-muted" />
          <p className="text-sm text-text-muted">Aún no hay leads.</p>
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Folio</TableHead>
                <TableHead>Contacto</TableHead>
                <TableHead>Campaña</TableHead>
                <TableHead>Estatus</TableHead>
                <TableHead>Asignación</TableHead>
                <TableHead>Respuesta</TableHead>
                <TableHead>Inscrito</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-medium text-text-base"><code>{l.folio ?? '—'}</code></TableCell>
                  <TableCell className="text-text-muted">{l.contactName ?? l.contactWaId}</TableCell>
                  <TableCell className="text-text-muted">{l.campaignName}</TableCell>
                  <TableCell><Badge variant="outline">{STATUS_LABELS[l.status] ?? l.status}</Badge></TableCell>
                  <TableCell><AssignmentBadge mode={l.assignmentMode} name={l.assignedExecutiveName} /></TableCell>
                  <TableCell>
                    {l.needsReply ? (
                      <div className="flex items-center gap-2">
                        <Badge className="bg-warning/10 text-warning">Requiere respuesta</Badge>
                        {canClear && (
                          <button
                            onClick={() => clearMutation.mutate(l.id)}
                            className="text-xs underline text-text-muted"
                          >
                            Marcar como atendido
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-text-muted">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-text-muted">{new Date(l.enrolledAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <a href={`/leads/${l.id}/attend`} className="text-xs underline text-text-base">Atender</a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex items-center justify-between text-sm text-text-muted">
            <span>{total} leads</span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => update('page', String(page - 1))}
                className="border border-surface-border rounded px-2 py-1 disabled:opacity-40"
              >
                Anterior
              </button>
              <span>Página {page} / {totalPages}</span>
              <button
                disabled={page >= totalPages}
                onClick={() => update('page', String(page + 1))}
                className="border border-surface-border rounded px-2 py-1 disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}