import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Users, X } from 'lucide-react'
import { toast } from 'sonner'
import { fetchExecutives, updateExecutive } from '@/lib/api/executives'
import type { Executive } from '@/lib/api/executives'
import { fetchDictionaries } from '@/lib/api/matcher-dictionaries'
import type { MatcherDictionary } from '@/lib/api/matcher-dictionaries'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export function ExecutivesPage() {
  const queryClient = useQueryClient()
  const { data: executives, isLoading } = useQuery({
    queryKey: ['executives'],
    queryFn: fetchExecutives,
  })
  const { data: dictionaries } = useQuery({
    queryKey: ['dictionaries'],
    queryFn: fetchDictionaries,
  })

  const [editingId, setEditingId] = useState<string | null>(null)

  const toggleMut = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateExecutive(id, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['executives'] })
      toast.success('Ejecutivo actualizado')
    },
    onError: () => toast.error('No se pudo actualizar el ejecutivo'),
  })

  const coverageMut = useMutation({
    mutationFn: ({ id, coverage }: { id: string; coverage: Record<string, string[]> }) =>
      updateExecutive(id, { coverage }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['executives'] })
      toast.success('Cobertura actualizada')
    },
    onError: () => toast.error('No se pudo actualizar la cobertura'),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-semibold text-text-base">Ejecutivos</h1>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando…
        </div>
      ) : !executives || executives.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-surface-border bg-surface-card p-10 text-center">
          <Users className="size-8 text-text-muted" />
          <p className="text-sm text-text-muted">No hay usuarios registrados todavía.</p>
        </div>
      ) : (
        <>
          {/* ── Mobile: cards ── */}
          <div className="flex flex-col gap-3 lg:hidden">
            {executives.map((e) => (
              <div key={e.id} className="rounded-lg border border-surface-border bg-surface-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-text-base truncate">{e.fullName}</span>
                  {e.isActive ? (
                    <Badge className="shrink-0 bg-success/10 text-success">Ejecutivo</Badge>
                  ) : (
                    <Badge variant="outline" className="shrink-0 border-surface-border text-text-muted">Inactivo</Badge>
                  )}
                </div>
                <p className="text-xs text-text-muted truncate">{e.email}</p>
                <p className="text-xs text-text-muted">{summarizeCoverage(e.coverage)}</p>
                <div className="flex items-center gap-2 pt-1 border-t border-surface-border/60">
                  <Button variant="outline" size="sm" type="button" disabled={toggleMut.isPending} onClick={() => toggleMut.mutate({ id: e.id, isActive: !e.isActive })}>
                    {e.isActive ? 'Desactivar' : 'Activar'}
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={() => setEditingId(editingId === e.id ? null : e.id)}>
                    {editingId === e.id ? 'Cerrar' : 'Cobertura'}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* ── Desktop: table ── */}
          <div className="hidden lg:block">
            <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Cobertura</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {executives.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-medium text-text-base">{e.fullName}</TableCell>
                <TableCell className="text-text-muted">{e.email}</TableCell>
                <TableCell>
                  {e.isActive ? (
                    <Badge className="bg-success/10 text-success">Ejecutivo</Badge>
                  ) : (
                    <Badge variant="outline" className="border-surface-border text-text-muted">Inactivo</Badge>
                  )}
                </TableCell>
                <TableCell className="text-text-muted">
                  {summarizeCoverage(e.coverage)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      disabled={toggleMut.isPending}
                      onClick={() => toggleMut.mutate({ id: e.id, isActive: !e.isActive })}
                    >
                      {e.isActive ? 'Desactivar' : 'Activar'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => setEditingId(editingId === e.id ? null : e.id)}
                    >
                      {editingId === e.id ? 'Cerrar' : 'Cobertura'}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
          </div>
        </>
      )}

      {editingId && dictionaries && (
        <CoverageEditor
          key={editingId}
          executive={executives?.find((e) => e.id === editingId) ?? null}
          dictionaries={dictionaries}
          onSave={(coverage) => {
            coverageMut.mutate(
              { id: editingId, coverage },
              { onSuccess: () => setEditingId(null) }
            )
          }}
          onCancel={() => setEditingId(null)}
          saving={coverageMut.isPending}
        />
      )}
    </div>
  )
}

function summarizeCoverage(coverage: Record<string, string[]>): string {
  const entries = Object.entries(coverage).filter(([, v]) => v.length > 0)
  if (entries.length === 0) return '—'
  return entries.map(([k, v]) => `${k}: ${v.length}`).join(' · ')
}

// ── Editor de cobertura ──

type CoverageEditorProps = {
  executive: Executive | null
  dictionaries: MatcherDictionary[]
  onSave: (coverage: Record<string, string[]>) => void
  onCancel: () => void
  saving: boolean
}

function CoverageEditor({ executive, dictionaries, onSave, onCancel, saving }: CoverageEditorProps) {
  const estadosDict = useMemo(
    () => dictionaries.find((d) => d.slug === 'estados-de-mexico') ?? dictionaries[0],
    [dictionaries]
  )
  const [coverage, setCoverage] = useState<Record<string, string[]>>(
    executive?.coverage ?? {}
  )
  const [attrKey, setAttrKey] = useState<string>('states')
  const [dictId, setDictId] = useState<string>(estadosDict?.id ?? '')
  const [filter, setFilter] = useState('')

  const dict = dictionaries.find((d) => d.id === dictId) ?? estadosDict
  const selected = coverage[attrKey] ?? []
  const filteredCategories = (dict?.categories ?? []).filter((c) =>
    c.label.toLowerCase().includes(filter.toLowerCase())
  )

  function toggleCategory(catId: string) {
    const current = coverage[attrKey] ?? []
    const next = current.includes(catId) ? current.filter((x) => x !== catId) : [...current, catId]
    setCoverage({ ...coverage, [attrKey]: next })
  }

  function addAttr() {
    if (!attrKey.trim() || coverage[attrKey]) return
    setCoverage({ ...coverage, [attrKey]: [] })
  }
  function removeAttr(key: string) {
    const next = { ...coverage }
    delete next[key]
    setCoverage(next)
  }

  if (!executive) return null

  return (
    <section className="rounded-lg border border-surface-border bg-surface-card p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-text-base">
          {`Cobertura de ${executive.fullName}`}
        </h2>
      </div>

      <div className="space-y-3">
        <p className="text-xs text-text-muted">
          Define por qué atributos (ej. <code>states</code>) y qué valores de un diccionario atiende este ejecutivo.
          La asignación por cobertura en el flujo seleccionará entre los ejecutivos cuyo atributo incluya el valor detectado.
        </p>

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="attr-key">Atributo</Label>
            <Input id="attr-key" value={attrKey} onChange={(e) => setAttrKey(e.target.value)} placeholder="states" className="w-40" />
          </div>
          <Button variant="outline" size="sm" type="button" onClick={addAttr} disabled={!attrKey.trim() || !!coverage[attrKey]}>
            Añadir atributo
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.keys(coverage).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setAttrKey(key)}
              className={cn(
                'inline-flex items-center gap-1 rounded-4xl px-2 py-0.5 text-xs',
                attrKey === key ? 'bg-brand-secondary text-brand-secondary-text' : 'border border-surface-border text-text-muted'
              )}
            >
              {key} ({coverage[key].length})
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); removeAttr(key) }}
                className="text-text-muted hover:text-destructive"
                aria-label={`Quitar atributo ${key}`}
              >
                <X className="size-3" />
              </button>
            </button>
          ))}
        </div>
      </div>

      {dict && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="dict-select">Diccionario</Label>
              <select
                id="dict-select"
                value={dictId}
                onChange={(e) => setDictId(e.target.value)}
                className="h-8 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
              >
                {dictionaries.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5 flex-1 min-w-[200px]">
              <Label htmlFor="filter">Buscar</Label>
              <Input id="filter" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filtrar categorías…" />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto rounded-md border border-surface-border bg-surface-card p-2">
            <div className="flex flex-wrap gap-1.5">
              {filteredCategories.map((c) => {
                const on = selected.includes(c.id)
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCategory(c.id)}
                    className={cn(
                      'rounded-4xl px-2 py-0.5 text-xs transition-colors',
                      on ? 'bg-brand-primary text-white' : 'border border-surface-border text-text-muted hover:bg-muted'
                    )}
                  >
                    {c.label}
                  </button>
                )
              })}
              {filteredCategories.length === 0 && (
                <p className="text-xs text-text-muted p-2">Sin categorías para este filtro.</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" type="button" onClick={onCancel}>Cancelar</Button>
        <Button type="button" onClick={() => onSave(coverage)} disabled={saving}>Guardar cobertura</Button>
      </div>
    </section>
  )
}