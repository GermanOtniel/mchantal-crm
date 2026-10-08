import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Plus, Loader2, BookOpen, Copy, Trash2, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { fetchDictionaries, cloneDictionary, deleteDictionary } from '@/lib/api/matcher-dictionaries'
import type { MatcherDictionary } from '@/lib/api/matcher-dictionaries'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export function DictionariesPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const canManage = usePermission(PERMISSIONS.MATCHER_DICTIONARIES_MANAGE)
  const { data: dictionaries, isLoading } = useQuery({
    queryKey: ['dictionaries'],
    queryFn: fetchDictionaries,
  })

  const [toDelete, setToDelete] = useState<MatcherDictionary | null>(null)

  const cloneMut = useMutation({
    mutationFn: (id: string) => cloneDictionary(id),
    onSuccess: (clone) => {
      toast.success('Diccionario clonado')
      queryClient.invalidateQueries({ queryKey: ['dictionaries'] })
      navigate(`/dictionaries/${clone.id}/edit`)
    },
    onError: () => toast.error('No se pudo clonar el diccionario'),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteDictionary(id),
    onSuccess: () => {
      toast.success('Diccionario eliminado')
      queryClient.invalidateQueries({ queryKey: ['dictionaries'] })
      setToDelete(null)
    },
    onError: () => toast.error('No se pudo eliminar el diccionario'),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-semibold text-text-base">Diccionarios</h1>
        {canManage && (
        <Button type="button" onClick={() => navigate('/dictionaries/new')} className="gap-1.5">
          <Plus className="size-4" /> Nuevo diccionario
        </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando…
        </div>
      ) : !dictionaries || dictionaries.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-surface-border bg-surface-card p-10 text-center">
          <BookOpen className="size-8 text-text-muted" />
          <p className="text-sm text-text-muted">Aún no hay diccionarios. Crea el primero.</p>
        </div>
      ) : (
        <>
          {/* ── Mobile: cards ── */}
          <div className="flex flex-col gap-3 lg:hidden">
            {dictionaries.map((d) => (
              <div
                key={d.id}
                onClick={canManage ? () => navigate(`/dictionaries/${d.id}/edit`) : undefined}
                className={cn(
                  'rounded-lg border border-surface-border bg-surface-card p-4 space-y-2',
                  canManage && 'cursor-pointer active:bg-muted/50 transition-colors',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-text-base truncate">{d.name}</span>
                  {d.isSystem ? (
                    <Badge className="shrink-0 bg-brand-secondary text-brand-secondary-text">Sistema</Badge>
                  ) : (
                    <Badge variant="outline" className="shrink-0 border-surface-border text-text-muted">Propio</Badge>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                  <code>{d.slug}</code>
                  <span>{d.categories.length} categorías</span>
                </div>
                {canManage && (
                  <div className="flex items-center justify-end gap-1 pt-1 border-t border-surface-border/60">
                    <Button variant="ghost" size="icon-sm" type="button" aria-label="Editar" onClick={(e) => { e.stopPropagation(); navigate(`/dictionaries/${d.id}/edit`) }}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" type="button" aria-label="Clonar" disabled={cloneMut.isPending} onClick={(e) => { e.stopPropagation(); cloneMut.mutate(d.id) }}>
                      <Copy className="size-3.5" />
                    </Button>
                    {!d.isSystem && (
                      <Button variant="ghost" size="icon-sm" type="button" aria-label="Eliminar" className="text-text-muted hover:text-destructive" onClick={(e) => { e.stopPropagation(); setToDelete(d) }}>
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* ── Desktop: table ── */}
          <div className="hidden lg:block">
            <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Categorías</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dictionaries.map((d) => (
              <TableRow key={d.id} className={canManage ? 'cursor-pointer' : ''} onClick={canManage ? () => navigate(`/dictionaries/${d.id}/edit`) : undefined}>
                <TableCell className="font-medium text-text-base">{d.name}</TableCell>
                <TableCell className="text-text-muted">
                  <code>{d.slug}</code>
                </TableCell>
                <TableCell className="text-text-muted">{d.categories.length}</TableCell>
                <TableCell>
                  {d.isSystem ? (
                    <Badge className="bg-brand-secondary text-brand-secondary-text">Sistema</Badge>
                  ) : (
                    <Badge variant="outline" className="border-surface-border text-text-muted">Propio</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {canManage && (
                  <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label="Editar"
                      onClick={() => navigate(`/dictionaries/${d.id}/edit`)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label="Clonar"
                      disabled={cloneMut.isPending}
                      onClick={() => cloneMut.mutate(d.id)}
                    >
                      <Copy className="size-3.5" />
                    </Button>
                    {!d.isSystem && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        type="button"
                        aria-label="Eliminar"
                        className="text-text-muted hover:text-destructive"
                        onClick={() => setToDelete(d)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
          </div>
        </>
      )}

      <Dialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar diccionario</DialogTitle>
            <DialogDescription>
              ¿Seguro que quieres eliminar «{toDelete?.name}»? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => setToDelete(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              type="button"
              disabled={deleteMut.isPending}
              onClick={() => toDelete && deleteMut.mutate(toDelete.id)}
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}