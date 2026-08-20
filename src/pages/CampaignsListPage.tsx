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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-text-base">Campañas</h1>
        <Button type="button" onClick={() => navigate('/campaigns/new')} className="gap-1.5">
          <Plus className="size-4" /> Nueva campaña
        </Button>
      </div>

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
                <TableCell className="font-medium text-text-base">{c.name}</TableCell>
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
      )}
    </div>
  )
}