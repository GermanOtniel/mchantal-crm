import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { Loader2, Inbox, MoreHorizontal, X } from 'lucide-react'
import { fetchLeads, fetchLeadFilterOptions } from '@/lib/api/leads'
import { usePermission } from '@/hooks/usePermission'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { useNotificationsStore } from '@/store/notificationsStore'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { STATUS_LABELS } from '@/lib/leads/statusLabels'
import { relativeTime } from '@/lib/utils/relativeTime'

const Q_MIN_CHARS = 6
const Q_DEBOUNCE_MS = 400
const NOTIFICATION_BANNER_KEY = 'mc_notification_banner_dismissed'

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
  const canView = usePermission([PERMISSIONS.LEADS_VIEW, PERMISSIONS.LEADS_ATTEND])
  if (!canView) return null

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
            <Link
              to={`/leads/${leadId}/attend`}
              className="block px-3 py-2 text-sm text-text-base hover:bg-surface-card"
              onClick={() => setOpen(false)}
            >
              {canAttend ? 'Atender' : 'Ver'}
            </Link>
          </div>
        </>
      )}
    </div>
  )
}

function SortIndicator({ column, sortBy, sortOrder }: { column: string; sortBy?: string; sortOrder?: string }) {
  if (sortBy !== column) return null
  return <span className="ml-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
}

function NotificationBanner() {
  const navigate = useNavigate()
  const canAttend = usePermission(PERMISSIONS.LEADS_ATTEND)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(NOTIFICATION_BANNER_KEY) === '1'
    } catch {
      return false
    }
  })

  const prefs = useNotificationsStore((s) => s.prefs)
  const permissionDefault =
    typeof Notification !== 'undefined' && Notification.permission === 'default'

  if (!canAttend || dismissed || prefs.enabled || !permissionDefault) return null

  function dismiss() {
    try {
      localStorage.setItem(NOTIFICATION_BANNER_KEY, '1')
    } catch {
      // ignore
    }
    setDismissed(true)
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3">
      <p className="text-sm text-text-base">
        Activa las notificaciones para saber cuando un lead te escribe
      </p>
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/settings')}
          className="rounded border border-surface-border bg-surface-card px-3 py-1 text-sm text-text-base hover:bg-surface-bg"
        >
          Activar
        </button>
        <button
          onClick={dismiss}
          className="rounded p-1 text-text-muted hover:bg-surface-card"
          aria-label="Cerrar"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}

export function LeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const canCampaign = usePermission(PERMISSIONS.LEADS_FILTER_CAMPAIGN)
  const canStatus = usePermission(PERMISSIONS.LEADS_FILTER_STATUS)
  const canAssignment = usePermission(PERMISSIONS.LEADS_FILTER_ASSIGNMENT)
  const canAttend = usePermission(PERMISSIONS.LEADS_ATTEND)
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
    const needsReply = searchParams.get('needsReply') === 'true'
    return {
      page: Number(searchParams.get('page') ?? '1') || 1,
      campaignId: searchParams.get('campaignId') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      assignment: searchParams.get('assignment') ?? undefined,
      q: rawQ.length >= Q_MIN_CHARS ? rawQ : undefined,
      needsReply: needsReply || undefined,
      sortBy: searchParams.get('sortBy') ?? undefined,
      sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') ?? undefined,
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

  function toggleNeedsReply(checked: boolean) {
    const next = new URLSearchParams(searchParams)
    if (checked) next.set('needsReply', 'true')
    else next.delete('needsReply')
    next.delete('page')
    setSearchParams(next, { replace: false })
  }

  function toggleSort(column: string) {
    const currentSortBy = searchParams.get('sortBy')
    const currentSortOrder = searchParams.get('sortOrder')
    const next = new URLSearchParams(searchParams)
    if (currentSortBy === column) {
      // Toggle direction
      if (currentSortOrder === 'desc') {
        next.set('sortBy', column)
        next.set('sortOrder', 'asc')
      } else {
        // asc → remove sort
        next.delete('sortBy')
        next.delete('sortOrder')
      }
    } else {
      next.set('sortBy', column)
      next.set('sortOrder', 'desc')
    }
    next.delete('page')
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
  const sortBy = searchParams.get('sortBy') ?? undefined
  const sortOrder = searchParams.get('sortOrder') ?? undefined

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-semibold text-text-base">Leads</h1>
      </div>

      <NotificationBanner />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        {canCampaign && (
          <div className="flex flex-col gap-1 text-sm sm:w-auto">
            <label htmlFor="filter-campaign" className="text-text-muted">Campaña</label>
            <select
              id="filter-campaign"
              aria-label="Campaña"
              value={params.campaignId ?? ''}
              onChange={(e) => update('campaignId', e.target.value || undefined)}
              className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base w-full sm:w-auto"
            >
              <option value="">Todas</option>
              {options?.campaigns.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}
        {canStatus && (
          <div className="flex flex-col gap-1 text-sm sm:w-auto">
            <label htmlFor="filter-status" className="text-text-muted">Estatus</label>
            <select
              id="filter-status"
              aria-label="Estatus"
              value={params.status ?? ''}
              onChange={(e) => update('status', e.target.value || undefined)}
              className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base w-full sm:w-auto"
            >
              <option value="">Todos</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
        )}
        {canAssignment && (
          <div className="flex flex-col gap-1 text-sm sm:w-auto">
            <label htmlFor="filter-assignment" className="text-text-muted">Asignación</label>
            <select
              id="filter-assignment"
              aria-label="Asignación"
              value={params.assignment ?? ''}
              onChange={(e) => update('assignment', e.target.value || undefined)}
              className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base w-full sm:w-auto"
            >
              <option value="">Todos</option>
              <option value="unassigned">Sin asignar</option>
              {options?.executives.map((e) => (
                <option key={e.id} value={`user:${e.id}`}>{e.fullName}</option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1 text-sm sm:w-auto sm:flex-1 sm:max-w-xs">
          <label htmlFor="filter-q" className="text-text-muted">Buscar</label>
          <input
            id="filter-q"
            aria-label="Buscar"
            placeholder={`Folio o ID (mín. ${Q_MIN_CHARS} caracteres)`}
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            className="border border-surface-border rounded px-2 py-1 bg-surface-card text-text-base w-full sm:w-auto"
          />
        </div>
        {canAttend && (
          <div className="flex items-center gap-2 pb-1">
            <Switch
              checked={params.needsReply === true}
              onCheckedChange={toggleNeedsReply}
              aria-label="Requiere respuesta"
            />
            <span className="text-sm text-text-muted">Requiere respuesta</span>
          </div>
        )}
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
          {/* ── Mobile: cards ── */}
          <div className="flex flex-col gap-3 lg:hidden">
            {items.map((l) => (
              canAttend ? (
              <Link
                key={l.id}
                to={`/leads/${l.id}/attend`}
                className="block rounded-lg border border-surface-border bg-surface-card p-4 space-y-2 active:bg-muted/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="text-sm font-medium text-text-base">{l.folio ?? '—'}</code>
                  <Badge variant="outline">{STATUS_LABELS[l.status] ?? l.status}</Badge>
                </div>
                <p className="text-sm text-text-muted truncate">{l.contactName ?? l.contactWaId}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <AssignmentBadge mode={l.assignmentMode} name={l.assignedExecutiveName} />
                  {l.needsReply ? (
                    <Badge className="bg-warning/10 text-warning">Requiere respuesta</Badge>
                  ) : (
                    <Badge className="bg-success/10 text-success">Respondido</Badge>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-surface-border/60 text-xs text-text-muted">
                  <span className="truncate">{l.campaignName}</span>
                  <span className="shrink-0">{relativeTime(l.lastMessageReceivedAt)}</span>
                </div>
              </Link>
              ) : (
              <div
                key={l.id}
                className="block rounded-lg border border-surface-border bg-surface-card p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="text-sm font-medium text-text-base">{l.folio ?? '—'}</code>
                  <Badge variant="outline">{STATUS_LABELS[l.status] ?? l.status}</Badge>
                </div>
                <p className="text-sm text-text-muted truncate">{l.contactName ?? l.contactWaId}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <AssignmentBadge mode={l.assignmentMode} name={l.assignedExecutiveName} />
                  {l.needsReply ? (
                    <Badge className="bg-warning/10 text-warning">Requiere respuesta</Badge>
                  ) : (
                    <Badge className="bg-success/10 text-success">Respondido</Badge>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-surface-border/60 text-xs text-text-muted">
                  <span className="truncate">{l.campaignName}</span>
                  <span className="shrink-0">{relativeTime(l.lastMessageReceivedAt)}</span>
                </div>
              </div>
              )
            ))}
          </div>

          {/* ── Desktop: table ── */}
          <div className="hidden lg:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Folio</TableHead>
                <TableHead>Contacto</TableHead>
                <TableHead>Campaña</TableHead>
                <TableHead>Estatus</TableHead>
                <TableHead>Asignación</TableHead>
                <TableHead>Respuesta</TableHead>
                <TableHead>
                  <button
                    onClick={() => toggleSort('lastMessageReceivedAt')}
                    className="inline-flex items-center hover:text-text-base"
                  >
                    Último mensaje
                    <SortIndicator column="lastMessageReceivedAt" sortBy={sortBy} sortOrder={sortOrder} />
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    onClick={() => toggleSort('enrolledAt')}
                    className="inline-flex items-center hover:text-text-base"
                  >
                    Inscrito
                    <SortIndicator column="enrolledAt" sortBy={sortBy} sortOrder={sortOrder} />
                  </button>
                </TableHead>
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
                  <TableCell className="text-text-muted">
                    {relativeTime(l.lastMessageReceivedAt)}
                  </TableCell>
                  <TableCell className="text-text-muted">{new Date(l.enrolledAt).toLocaleDateString()}</TableCell>
                  <TableCell><RowActions leadId={l.id} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>

          <div className="flex flex-col items-center justify-between gap-2 text-sm text-text-muted sm:flex-row">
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
