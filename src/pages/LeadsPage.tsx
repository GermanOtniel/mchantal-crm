import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Loader2, Inbox, MoreHorizontal } from 'lucide-react'
import { fetchLeads, fetchLeadFilterOptions } from '@/lib/api/leads'
import { usePermission } from '@/hooks/usePermission'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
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
  new: 'Nuevo',
  in_progress: 'En progreso',
  on_hold: 'En espera',
  qualified: 'Calificado',
  disqualified: 'Descartado',
}

const Q_MIN_CHARS = 6
const Q_DEBOUNCE_MS = 400

function AssignmentBadge({ mode, name }: { mode: string | null; name: string | null }) {
  if (name) return <Badge className="bg-success/10 text-success">{name}</Badge>
  if (mode === 'manual') return <Badge className="bg-warning/10 text-warning">Pendiente manual</Badge>
  return <Badge variant="outline" className="border-surface-border text-text-muted">Sin asignar</Badge>
}

function RowActions({ leadId }: { leadId: string }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const canAttend = usePermission(PERMISSIONS.LEADS_ATTEND)
  if (!canAttend) return null

  function toggle() {
    if (open) {
      setOpen(false)
      return
    }
    const el = btnRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const MENU_W = 160 // w-40 = 10rem = 160px
    const MENU_H = 44 // altura aproximada del menú (1 ítem)
    const spaceBelow = window.innerHeight - r.bottom
    const top = spaceBelow < MENU_H + 16 ? r.top - MENU_H - 4 : r.bottom + 4
    const left = Math.max(8, r.right - MENU_W)
    setPos({ top, left })
    setOpen(true)
  }

  // Cierra el menú al hacer scroll/resize (el menú es fixed y no se mueve con la tabla).
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  return (
    <div className="relative inline-block">
      <button
        ref={btnRef}
        aria-label="Acciones"
        onClick={toggle}
        className="rounded p-1 text-text-muted hover:bg-surface-card"
      >
        <MoreHorizontal className="size-4" />
      </button>
      {open && pos && (
        <>
          <button
            className="fixed inset-0 z-40 cursor-default"
            aria-hidden
            tabIndex={-1}
            onClick={() => setOpen(false)}
          />
          <div
            style={{ top: pos.top, left: pos.left }}
            className="fixed z-50 w-40 rounded border border-surface-border bg-surface-card shadow"
          >
            <a
              href={`/leads/${leadId}/attend`}
              className="block px-3 py-2 text-sm text-text-base hover:bg-surface-card"
              onClick={() => setOpen(false)}
            >
              Atender
            </a>
          </div>
        </>
      )}
    </div>
  )
}

export function LeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const canCampaign = usePermission(PERMISSIONS.LEADS_FILTER_CAMPAIGN)
  const canStatus = usePermission(PERMISSIONS.LEADS_FILTER_STATUS)
  const canAssignment = usePermission(PERMISSIONS.LEADS_FILTER_ASSIGNMENT)
  const [qInput, setQInput] = useState(searchParams.get('q') ?? '')
  const qDebounced = useDebouncedValue(qInput, Q_DEBOUNCE_MS)

  // Commit del búsqueda a la URL sólo cuando tenga >= 6 caracteres (o limpiar).
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const currentQ = prev.get('q') ?? ''
        const nextQ = qDebounced.length >= Q_MIN_CHARS ? qDebounced : ''
        if (nextQ === currentQ) return prev
        const next = new URLSearchParams(prev)
        if (nextQ) next.set('q', nextQ)
        else next.delete('q')
        next.delete('page')
        return next
      },
      { replace: true }
    )
  }, [qDebounced, setSearchParams])

  const params = useMemo(() => {
    const rawQ = searchParams.get('q') ?? ''
    return {
      page: Number(searchParams.get('page') ?? '1') || 1,
      campaignId: searchParams.get('campaignId') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      assignment: searchParams.get('assignment') ?? undefined,
      q: rawQ.length >= Q_MIN_CHARS ? rawQ : undefined,
    }
  }, [searchParams])

  const { data, isLoading } = useQuery({
    queryKey: ['leads', params],
    queryFn: () => fetchLeads(params),
  })

  const { data: options } = useQuery({
    queryKey: ['leads', 'filter-options'],
    queryFn: fetchLeadFilterOptions,
  })

  function update(key: string, value?: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page') // reset paginación al cambiar filtros
    setSearchParams(next, { replace: false })
  }

  function clearFilters() {
    setQInput('')
    setSearchParams(new URLSearchParams(), { replace: false })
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
          <div className="flex flex-col gap-1 text-sm">
            <label htmlFor="filter-campaign" className="text-text-muted">Campaña</label>
            <select
              id="filter-campaign"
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
          </div>
        )}
        {canStatus && (
          <div className="flex flex-col gap-1 text-sm">
            <label htmlFor="filter-status" className="text-text-muted">Estatus</label>
            <select
              id="filter-status"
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
          </div>
        )}
        {canAssignment && (
          <div className="flex flex-col gap-1 text-sm">
            <label htmlFor="filter-assignment" className="text-text-muted">Asignación</label>
            <select
              id="filter-assignment"
              aria-label="Asignación"
              value={params.assignment ?? ''}
              onChange={(e) => update('assignment', e.target.value || undefined)}
              className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base"
            >
              <option value="">Todos</option>
              <option value="unassigned">Sin asignar</option>
              {options?.executives.map((e) => (
                <option key={e.id} value={`user:${e.id}`}>{e.fullName}</option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1 text-sm">
          <label htmlFor="filter-q" className="text-text-muted">Buscar</label>
          <input
            id="filter-q"
            aria-label="Buscar"
            placeholder={`Folio o ID (mín. ${Q_MIN_CHARS} caracteres)`}
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base"
          />
        </div>
        <button
          onClick={clearFilters}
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
                      <Badge className="bg-warning/10 text-warning">Requiere respuesta</Badge>
                    ) : (
                      <Badge className="bg-success/10 text-success">Respondido</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-text-muted">{new Date(l.enrolledAt).toLocaleDateString()}</TableCell>
                  <TableCell><RowActions leadId={l.id} /></TableCell>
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