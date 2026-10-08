import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Plus, Loader2, Megaphone } from 'lucide-react'
import { fetchCampaigns } from '@/lib/api/campaigns'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export function CampaignsListPage() {
  const navigate = useNavigate()
  const { data: campaigns, isLoading } = useQuery({
    queryKey: ['campaigns'],
    queryFn: fetchCampaigns,
  })

  const hasBase = !!campaigns?.some((c) => c.kind === 'base')

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-semibold text-text-base">Campañas</h1>
        <Button
          type="button"
          onClick={() => navigate(hasBase ? '/campaigns/new' : '/campaigns/new?kind=base')}
          className="gap-1.5"
        >
          <Plus className="size-4" /> Nueva campaña
        </Button>
      </div>

      {!isLoading && !hasBase && (
        <div className="rounded-lg border border-warning/60 bg-warning-bg p-4 text-sm text-warning space-y-1">
          <p className="font-semibold">No hay campaña base configurada.</p>
          <p>
            Sin campaña base, los leads que borren su folio del mensaje inicial quedarán
            huérfanos y no recibirán atención.{' '}
            <button
              type="button"
              onClick={() => navigate('/campaigns/new?kind=base')}
              className="underline underline-offset-2 font-medium"
            >
              Crear campaña base
            </button>
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando…
        </div>
      ) : !campaigns || campaigns.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-surface-border bg-surface-card p-10 text-center">
          <Megaphone className="size-8 text-text-muted" />
          <p className="text-sm text-text-muted">Aún no hay campañas. Crea la primera.</p>
        </div>
      ) : (
        <>
          {/* ── Mobile: cards ── */}
          <div className="flex flex-col gap-3 lg:hidden">
            {campaigns.map((c) => (
              <button
                key={c.id}
                onClick={() => navigate(`/campaigns/${c.id}/edit`)}
                className="block w-full rounded-lg border border-surface-border bg-surface-card p-4 space-y-1.5 text-left active:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-text-base truncate">{c.name}</span>
                  {c.kind === 'base' && (
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      Base
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-muted">
                  <code>/go/{c.slug}</code>
                </p>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-surface-border/60 text-xs text-text-muted">
                  <span>{c.origins.length} plataforma(s)</span>
                  <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                </div>
              </button>
            ))}
          </div>

          {/* ── Desktop: table ── */}
          <div className="hidden lg:block">
            <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Slug público</TableHead>
              <TableHead>Plataformas</TableHead>
              <TableHead>Creada</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((c) => (
              <TableRow
                key={c.id}
                className="cursor-pointer"
                onClick={() => navigate(`/campaigns/${c.id}/edit`)}
              >
                <TableCell className="font-medium text-text-base">
                  <span className="inline-flex items-center gap-2">
                    {c.name}
                    {c.kind === 'base' && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        Base
                      </span>
                    )}
                  </span>
                </TableCell>
                <TableCell className="text-text-muted">
                  <code>/go/{c.slug}</code>
                </TableCell>
                <TableCell className="text-text-muted">
                  <span className="tabular-nums">{c.origins.length}</span>
                  {c.origins[0] && <span className="ml-2">{c.origins[0]}</span>}
                </TableCell>
                <TableCell className="text-text-muted">
                  {new Date(c.createdAt).toLocaleDateString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
          </div>
        </>
      )}
    </div>
  )
}