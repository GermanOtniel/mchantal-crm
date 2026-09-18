import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { fetchExecutives } from '@/lib/api/executives'
import type { AssignmentDirective, PoolSelector } from '@/lib/matcher/types'
import { CategoryPicker } from '@/components/dictionaries/CategoryPicker'
import type { TextInputNode } from './flowModel'

export function AssignmentBox({ node, categories, onAssignment, onSetOverrides }: {
  node: TextInputNode
  categories: { id: string; label: string }[]
  onAssignment: (a: AssignmentDirective | undefined) => void
  onSetOverrides: (map: Record<string, AssignmentDirective> | undefined) => void
}) {
  const navigate = useNavigate()
  const [overrideEnabled, setOverrideEnabled] = useState(false)
  const { data: executives } = useQuery({ queryKey: ['executives'], queryFn: fetchExecutives })
  const activeExecs = executives?.filter((e) => e.isActive) ?? []
  const coverageKeys = Array.from(new Set(activeExecs.flatMap((e) => Object.keys(e.coverage).filter((k) => e.coverage[k].length > 0)))).sort()
  const defaultAttr = coverageKeys[0] ?? 'states'
  const mode = node.assignment?.mode ?? 'none'

  function setMode(m: string) {
    if (m === 'none') onAssignment(undefined)
    else if (m === 'manual') onAssignment({ mode: 'manual' })
    else if (m === 'executive') onAssignment({ mode: 'executive', executiveId: activeExecs[0]?.id ?? '' })
    else onAssignment({ mode: 'pool', selector: { kind: 'coverage', attribute: defaultAttr, value: `{{answers.${node.storeAs || 'respuesta'}}}` }, strategy: 'round_robin' })
  }

  function setOverride(catId: string, d: AssignmentDirective | undefined) {
    const next = { ...(node.assignmentOverrides ?? {}) }
    if (d === undefined) delete next[catId]; else next[catId] = d
    onSetOverrides(Object.keys(next).length ? next : undefined)
  }
  function syncOverrides(ids: string[]) {
    const current = node.assignmentOverrides ?? {}
    const next: Record<string, AssignmentDirective> = {}
    for (const id of ids) next[id] = current[id] ?? { mode: 'manual' }
    onSetOverrides(Object.keys(next).length ? next : undefined)
  }
  function clearAllOverrides() {
    setOverrideEnabled(false)
    onSetOverrides(undefined)
  }

  return (
    <div className="rounded-md border border-surface-border p-3 space-y-2">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-brand-primary" />
        <span className="text-xs font-medium uppercase tracking-wide text-text-muted">Asignación</span>
      </div>
      <p className="text-xs text-text-muted">
        Cuando el lead matchee una categoría, ¿a quién se le asigna? Una regla aquí reemplaza configurar 32 destinos.
      </p>

      <div className="flex flex-wrap gap-1.5">
        {(['none', 'pool', 'executive', 'manual'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              'rounded-4xl px-2 py-0.5 text-xs transition-colors',
              mode === m ? 'bg-brand-primary text-white' : 'border border-surface-border text-text-muted hover:bg-muted'
            )}
          >
            {m === 'none' ? 'Sin asignar' : m === 'pool' ? 'Pool por cobertura' : m === 'executive' ? 'Ejecutivo fijo' : 'Pendiente manual'}
          </button>
        ))}
      </div>

      {node.assignment?.mode === 'pool' && (
        <PoolFields directive={node.assignment} storeAs={node.storeAs} coverageKeys={coverageKeys} onChange={(d) => onAssignment(d)} executives={activeExecs} />
      )}
      {node.assignment?.mode === 'executive' && (
        <div className="space-y-1.5">
          <Label htmlFor={`exec-${node.id}`}>Ejecutivo</Label>
          {activeExecs.length > 0 ? (
            <select
              id={`exec-${node.id}`}
              value={node.assignment.executiveId}
              onChange={(e) => onAssignment({ mode: 'executive', executiveId: e.target.value })}
              className="h-8 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
            >
              <option value="">— selecciona —</option>
              {activeExecs.map((e) => (
                <option key={e.id} value={e.id}>{e.fullName}</option>
              ))}
            </select>
          ) : (
            <div className="space-y-1">
              <Input
                value={node.assignment.executiveId}
                onChange={(e) => onAssignment({ mode: 'executive', executiveId: e.target.value })}
                placeholder="id-del-ejecutivo"
                className="h-8"
              />
              <p className="text-xs text-text-muted">No hay ejecutivos activos. <button type="button" className="text-brand-secondary-text underline" onClick={() => navigate('/executives')}>Configurar ejecutivos</button></p>
            </div>
          )}
        </div>
      )}
      {node.assignment?.mode === 'manual' && (
        <p className="text-xs text-text-muted">El lead queda pendiente de asignación manual.</p>
      )}

      {categories.length > 0 && node.assignment && (
        <div className="space-y-1.5">
          <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={Object.keys(node.assignmentOverrides ?? {}).length > 0 || overrideEnabled}
              onChange={(e) => { if (!e.target.checked) { clearAllOverrides() } else { setOverrideEnabled(true) } }}
              className="accent-[var(--color-brand-primary)]"
            />
            Excepciones por categoría (override)
          </label>
          {(Object.keys(node.assignmentOverrides ?? {}).length > 0 || overrideEnabled) && (
            <>
              <p className="text-xs text-text-muted">Elige las categorías con trato distinto al default.</p>
              <CategoryPicker
                options={categories}
                selected={Object.keys(node.assignmentOverrides ?? {})}
                onChange={(ids) => syncOverrides(ids)}
                placeholder="Busca categorías para excepcionar…"
              />
              {Object.keys(node.assignmentOverrides ?? {}).length > 0 && (
                <div className="space-y-1">
                  {Object.keys(node.assignmentOverrides ?? {}).map((catId) => {
                    const cat = categories.find((c) => c.id === catId)
                    return (
                      <div key={catId} className="rounded-md border border-surface-border p-2">
                        <p className="text-xs font-medium text-text-base mb-1.5">{cat?.label ?? catId}</p>
                        <CategoryOverrideEditor storeAs={node.storeAs} override={node.assignmentOverrides![catId]} coverageKeys={coverageKeys} onChange={(d) => setOverride(catId, d)} executives={activeExecs} />
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function PoolFields({ directive, storeAs, coverageKeys, onChange, executives }: {
  directive: Extract<AssignmentDirective, { mode: 'pool' }>
  storeAs: string
  coverageKeys: string[]
  onChange: (d: Extract<AssignmentDirective, { mode: 'pool' }>) => void
  executives: { id: string; fullName: string }[]
}) {
  const sel = directive.selector
  function setSelector(s: PoolSelector) { onChange({ ...directive, selector: s }) }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {(['coverage', 'executive_ids', 'all_active'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              if (k === 'coverage') setSelector({ kind: 'coverage', attribute: coverageKeys[0] ?? 'states', value: `{{answers.${storeAs || 'respuesta'}}}` })
              else if (k === 'executive_ids') setSelector({ kind: 'executive_ids', ids: [] })
              else setSelector({ kind: 'all_active' })
            }}
            className={cn(
              'rounded-4xl px-2 py-0.5 text-xs transition-colors',
              sel.kind === k ? 'bg-brand-secondary text-brand-secondary-text' : 'border border-surface-border text-text-muted hover:bg-muted'
            )}
          >
            {k === 'coverage' ? 'Por cobertura' : k === 'executive_ids' ? 'Lista de ejecutivos' : 'Todos los activos'}
          </button>
        ))}
      </div>
      {sel.kind === 'coverage' && (
        <div className="space-y-2">
          <div className="space-y-1">
            <Label htmlFor="cov-attr">Atributo de cobertura</Label>
            {coverageKeys.length > 0 && (
              <select
                id={coverageKeys.includes(sel.attribute) ? 'cov-attr' : undefined}
                value={coverageKeys.includes(sel.attribute) ? sel.attribute : '__other__'}
                onChange={(e) => setSelector({ ...sel, attribute: e.target.value === '__other__' ? '' : e.target.value })}
                className="h-8 w-full rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
                aria-label="Atributo de cobertura"
              >
                {coverageKeys.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
                <option value="__other__">Otra (escribir nueva)…</option>
              </select>
            )}
            {!coverageKeys.includes(sel.attribute) && (
              <Input
                id={coverageKeys.length === 0 ? 'cov-attr' : undefined}
                value={sel.attribute}
                onChange={(e) => setSelector({ ...sel, attribute: e.target.value })}
                placeholder="states"
                className="h-8"
                aria-label="Nuevo atributo de cobertura"
              />
            )}
            <p className="text-xs text-text-muted">Debe coincidir con el atributo que usaste en <strong>Ejecutivos → Cobertura</strong>. {coverageKeys.length > 0 ? 'Elige uno existente o "Otra…" para escribir uno nuevo.' : 'Aún no hay ejecutivos con cobertura; escribe uno y créalo luego en Ejecutivos.'}</p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="cov-val">Valor (puede usar {`{{answers.X}}`})</Label>
            <Input id="cov-val" value={sel.value} onChange={(e) => setSelector({ ...sel, value: e.target.value })} placeholder={`{{answers.${storeAs || 'respuesta'}}}`} className="h-8" />
          </div>
        </div>
      )}
      {sel.kind === 'executive_ids' && (
        <div className="space-y-1.5">
          <Label>Ejecutivos del pool</Label>
          {executives.length > 0 ? (
            <div className="max-h-40 overflow-y-auto rounded-md border border-surface-border bg-surface-card p-1">
              {executives.map((e) => {
                const checked = sel.ids.includes(e.id)
                return (
                  <label key={e.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm text-text-base hover:bg-muted cursor-pointer">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(c) => {
                        const next = c ? [...sel.ids, e.id] : sel.ids.filter((id) => id !== e.id)
                        setSelector({ kind: 'executive_ids', ids: next })
                      }}
                      aria-label={e.fullName}
                    />
                    <span>{e.fullName}</span>
                  </label>
                )
              })}
            </div>
          ) : (
            <p className="text-xs text-text-muted">No hay ejecutivos activos.</p>
          )}
          {executives.length > 0 && (
            <p className="text-xs text-text-muted">{sel.ids.length} seleccionado(s).</p>
          )}
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="strat">Estrategia</Label>
        <select
          id="strat"
          value={directive.strategy}
          onChange={(e) => onChange({ ...directive, strategy: e.target.value as 'round_robin' | 'least_busy' | 'random' })}
          className="h-8 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
        >
          <option value="round_robin">Round-robin (menos reciente)</option>
          <option value="least_busy">Menos ocupado (= round-robin por ahora)</option>
          <option value="random">Aleatorio</option>
        </select>
      </div>
      <p className="text-xs text-text-muted">
        Si el pool queda vacío (nadie cubre el valor), el lead queda <strong>pendiente manual</strong>.
      </p>
    </div>
  )
}

export function CategoryOverrideEditor({ storeAs, override, onChange, executives, coverageKeys }: {
  storeAs: string
  override: AssignmentDirective | undefined
  onChange: (d: AssignmentDirective | undefined) => void
  executives: { id: string; fullName: string }[]
  coverageKeys: string[]
}) {
  const mode = override?.mode ?? 'inherit'
  function setMode(m: string) {
    if (m === 'inherit') onChange(undefined)
    else if (m === 'manual') onChange({ mode: 'manual' })
    else if (m === 'executive') onChange({ mode: 'executive', executiveId: executives[0]?.id ?? '' })
    else onChange({ mode: 'pool', selector: { kind: 'coverage', attribute: coverageKeys[0] ?? 'states', value: `{{answers.${storeAs || 'respuesta'}}}` }, strategy: 'round_robin' })
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {(['inherit', 'pool', 'executive', 'manual'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              'rounded-4xl px-2 py-0.5 text-xs transition-colors',
              mode === m ? 'bg-brand-primary text-white' : 'border border-surface-border text-text-muted hover:bg-muted'
            )}
          >
            {m === 'inherit' ? 'Heredar default' : m === 'pool' ? 'Pool' : m === 'executive' ? 'Ejecutivo' : 'Manual'}
          </button>
        ))}
      </div>
      {override?.mode === 'pool' && (
        <PoolFields directive={override} storeAs={storeAs} coverageKeys={coverageKeys} onChange={(d) => onChange(d)} executives={executives} />
      )}
      {override?.mode === 'executive' && (
        executives.length > 0 ? (
          <select
            value={override.executiveId}
            onChange={(e) => onChange({ mode: 'executive', executiveId: e.target.value })}
            className="h-8 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
          >
            <option value="">— selecciona —</option>
            {executives.map((e) => (
              <option key={e.id} value={e.id}>{e.fullName}</option>
            ))}
          </select>
        ) : (
          <Input
            value={override.executiveId}
            onChange={(e) => onChange({ mode: 'executive', executiveId: e.target.value })}
            placeholder="id-del-ejecutivo"
            className="h-8"
          />
        )
      )}
      {override?.mode === 'manual' && (
        <p className="text-xs text-text-muted">Esta categoría queda pendiente manual.</p>
      )}
    </div>
  )
}

type SimpleAssignmentBoxProps = {
  value: AssignmentDirective | undefined
  onChange: (a: AssignmentDirective | undefined) => void
  storeAs?: string
  readOnly?: boolean
  inheritedFrom?: string
}

export function SimpleAssignmentBox({ value, onChange, storeAs, readOnly, inheritedFrom }: SimpleAssignmentBoxProps) {
  const navigate = useNavigate()
  const execId = useId()
  const { data: executives } = useQuery({ queryKey: ['executives'], queryFn: fetchExecutives })
  const activeExecs = executives?.filter((e) => e.isActive) ?? []
  const coverageKeys = Array.from(new Set(activeExecs.flatMap((e) => Object.keys(e.coverage).filter((k) => e.coverage[k].length > 0)))).sort()
  const defaultAttr = coverageKeys[0] ?? 'states'
  const mode = value?.mode ?? 'none'

  function setMode(m: string) {
    if (m === 'none') onChange(undefined)
    else if (m === 'manual') onChange({ mode: 'manual' })
    else if (m === 'executive') onChange({ mode: 'executive', executiveId: activeExecs[0]?.id ?? '' })
    else onChange({ mode: 'pool', selector: { kind: 'coverage', attribute: defaultAttr, value: `{{answers.${storeAs || 'respuesta'}}}` }, strategy: 'round_robin' })
  }

  if (readOnly) {
    return (
      <div className="rounded-md border border-surface-border p-3 space-y-2">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-brand-primary" />
          <span className="text-xs font-medium uppercase tracking-wide text-text-muted">Asignación</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="border-surface-border text-text-muted">
            <Sparkles className="size-3" />
            <span className="ml-1">Asignación heredada{inheritedFrom ? ` de ${inheritedFrom}` : ''}</span>
          </Badge>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-md border border-surface-border p-3 space-y-2">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-brand-primary" />
        <span className="text-xs font-medium uppercase tracking-wide text-text-muted">Asignación</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['none', 'pool', 'executive', 'manual'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              'rounded-4xl px-2 py-0.5 text-xs transition-colors',
              mode === m ? 'bg-brand-primary text-white' : 'border border-surface-border text-text-muted hover:bg-muted'
            )}
          >
            {m === 'none' ? 'Sin asignar' : m === 'pool' ? 'Pool por cobertura' : m === 'executive' ? 'Ejecutivo fijo' : 'Pendiente manual'}
          </button>
        ))}
      </div>

      {value?.mode === 'pool' && (
        <PoolFields directive={value} storeAs={storeAs ?? ''} coverageKeys={coverageKeys} onChange={(d) => onChange(d)} executives={activeExecs} />
      )}
      {value?.mode === 'executive' && (
        <div className="space-y-1.5">
          <Label htmlFor={execId}>Ejecutivo</Label>
          {activeExecs.length > 0 ? (
            <select
              id={execId}
              value={value.executiveId}
              onChange={(e) => onChange({ mode: 'executive', executiveId: e.target.value })}
              className="h-8 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
            >
              <option value="">— selecciona —</option>
              {activeExecs.map((e) => (
                <option key={e.id} value={e.id}>{e.fullName}</option>
              ))}
            </select>
          ) : (
            <div className="space-y-1">
              <Input
                value={value.executiveId}
                onChange={(e) => onChange({ mode: 'executive', executiveId: e.target.value })}
                placeholder="id-del-ejecutivo"
                className="h-8"
              />
              <p className="text-xs text-text-muted">No hay ejecutivos activos. <button type="button" className="text-brand-secondary-text underline" onClick={() => navigate('/executives')}>Configurar ejecutivos</button></p>
            </div>
          )}
        </div>
      )}
      {value?.mode === 'manual' && (
        <p className="text-xs text-text-muted">El lead queda pendiente de asignación manual.</p>
      )}
    </div>
  )
}