import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, ChevronDown, Trash2, Sparkles, MessagesSquare, MessageSquare } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { fetchDictionaries } from '@/lib/api/matcher-dictionaries'
import { fetchExecutives } from '@/lib/api/executives'
import type { AssignmentDirective, PoolSelector } from '@/lib/matcher/types'
import {
  setTextInputBody,
  setTextInputStoreAs,
  setTextInputDictionary,
  setTextInputTransition,
  setTextInputAssignment,
  setTextInputFallback,
  setTextInputOverride,
  type FlowNode,
  type TextInputNode,
} from './flowModel'

type Props = {
  node: TextInputNode
  nodes: Record<string, FlowNode>
  hasIssue: boolean
  isCollapsed: boolean
  onToggle: () => void
  onUpdate: (patch: FlowNode) => void
  onRemove: () => void
  onAddClosing: (catId: string) => void
  onAddSubQuestion: (catId: string) => void
  onAddOpen: (catId: string) => void
}

export function TextInputCard({ node, nodes, hasIssue, isCollapsed, onToggle, onUpdate, onRemove, onAddClosing, onAddSubQuestion, onAddOpen }: Props) {
  const { data: dictionaries } = useQuery({ queryKey: ['dictionaries'], queryFn: fetchDictionaries })
  const dict = dictionaries?.find((d) => d.id === node.matcher.dictionaryId)
  const categories = dict?.categories ?? []

  const nodeOptions = Object.entries(nodes).filter(([id]) => id !== node.id)

  return (
    <div className={cn('rounded-lg border bg-surface-card p-3', hasIssue ? 'border-destructive/30 ring-1 ring-destructive/20' : 'border-surface-border')}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" type="button" onClick={onToggle} className="size-7 p-0" aria-label={isCollapsed ? 'Expandir' : 'Colapsar'}>
            {isCollapsed ? <ChevronRight className="size-4" /> : <ChevronDown className="size-4" />}
          </Button>
          <span className="text-xs font-medium uppercase tracking-wide text-text-muted">Pregunta abierta</span>
          {isCollapsed && <span className="text-xs text-text-muted">· {node.storeAs || '—'}</span>}
        </div>
        <Button variant="ghost" size="sm" type="button" onClick={onRemove} className="text-text-muted hover:text-destructive" aria-label="Eliminar pregunta">
          <Trash2 className="size-3.5" />
        </Button>
      </div>

      {!isCollapsed && (
        <div className="mt-2 space-y-3" onClick={(e) => e.stopPropagation()}>
          <Textarea
            value={node.body}
            onChange={(e) => onUpdate(setTextInputBody(node, e.target.value))}
            rows={2}
            placeholder="Escribe la pregunta que verá el lead (ej. ¿De qué estado nos escribes?)"
            className="resize-none"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor={`storeas-${node.id}`}>Guardar respuesta en</Label>
              <Input
                id={`storeas-${node.id}`}
                value={node.storeAs}
                onChange={(e) => onUpdate(setTextInputStoreAs(node, e.target.value))}
                placeholder="estado"
              />
              <p className="text-xs text-text-muted">Se guarda en <code>answers.{'{'}este valor{'}'}</code> para usarlo en la asignación.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`dict-${node.id}`}>Diccionario</Label>
              <select
                id={`dict-${node.id}`}
                value={node.matcher.dictionaryId}
                onChange={(e) => onUpdate(setTextInputDictionary(node, e.target.value))}
                className="h-8 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
              >
                <option value="">Selecciona un diccionario…</option>
                {dictionaries?.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          {categories.length > 0 && (
            <div className="space-y-1.5">
              <Label>Destino por categoría detectada</Label>
              <p className="text-xs text-text-muted">Si el lead escribe algo que matchea una categoría, ¿a qué nodo va?</p>
              <div className="space-y-1.5">
                {categories.map((cat) => (
                  <CategoryTransitionRow
                    key={cat.id}
                    catLabel={cat.label}
                    target={node.transitions[cat.id] ?? ''}
                    nodeOptions={nodeOptions}
                    nodes={nodes}
                    onTarget={(target) => onUpdate(setTextInputTransition(node, cat.id, target))}
                    onAddClosing={() => onAddClosing(cat.id)}
                    onAddSubQuestion={() => onAddSubQuestion(cat.id)}
                    onAddOpen={() => onAddOpen(cat.id)}
                  />
                ))}
              </div>
            </div>
          )}

          <FallbackControl node={node} nodeOptions={nodeOptions} onChange={(f) => onUpdate(setTextInputFallback(node, f))} />

          <AssignmentBox
            node={node}
            categories={categories}
            onAssignment={(a) => onUpdate(setTextInputAssignment(node, a))}
            onOverride={(catId, d) => onUpdate(setTextInputOverride(node, catId, d))}
          />
        </div>
      )}
    </div>
  )
}

function CategoryTransitionRow({ catLabel, target, nodeOptions, nodes, onTarget, onAddClosing, onAddSubQuestion, onAddOpen }: {
  catLabel: string
  target: string
  nodeOptions: [id: string, node: FlowNode][]
  nodes: Record<string, FlowNode>
  onTarget: (target: string) => void
  onAddClosing: () => void
  onAddSubQuestion: () => void
  onAddOpen: () => void
}) {
  const targetNode = target ? nodes[target] : undefined
  return (
    <div className="rounded-md border border-surface-border p-2 space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-xs text-text-muted w-28 shrink-0 truncate" title={catLabel}>{catLabel}</span>
        <select
          value={target}
          onChange={(e) => onTarget(e.target.value)}
          className="h-8 flex-1 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
        >
          <option value="">— sin destino —</option>
          {nodeOptions.map(([id, n]) => (
            <option key={id} value={id}>{nodeLabel(n, id)}</option>
          ))}
        </select>
        {targetNode && (
          <Badge variant="outline" className="border-surface-border text-text-muted">
            {targetNode.type === 'text_message' ? 'cierre' : targetNode.type === 'text_input' ? 'abierta' : 'pregunta'}
          </Badge>
        )}
      </div>
      {!target && (
        <div className="flex flex-wrap items-center gap-1.5 pl-[7.5rem]">
          <Button variant="outline" size="xs" type="button" onClick={onAddSubQuestion} className="gap-1">
            <MessagesSquare className="size-3" /> Sub-pregunta
          </Button>
          <Button variant="outline" size="xs" type="button" onClick={onAddOpen} className="gap-1">
            <Sparkles className="size-3" /> Pregunta abierta
          </Button>
          <Button variant="outline" size="xs" type="button" onClick={onAddClosing} className="gap-1">
            <MessageSquare className="size-3" /> Cierre
          </Button>
        </div>
      )}
    </div>
  )
}

function FallbackControl({ node, nodeOptions, onChange }: {
  node: TextInputNode
  nodeOptions: [id: string, node: FlowNode][]
  onChange: (f: TextInputNode['fallback']) => void
}) {
  const mode = typeof node.fallback === 'object' ? 'transition' : (node.fallback ?? 'reprompt')
  const fallbackTarget = typeof node.fallback === 'object' ? node.fallback.transition : ''
  return (
    <div className="space-y-1.5">
      <Label>Si no matchea ninguna categoría</Label>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={mode}
          onChange={(e) => {
            if (e.target.value === 'transition') onChange({ transition: fallbackTarget || (nodeOptions[0]?.[0] ?? '') })
            else onChange('reprompt')
          }}
          className="h-8 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
        >
          <option value="reprompt">Volver a preguntar</option>
          <option value="transition">Ir a un nodo</option>
        </select>
        {mode === 'transition' && (
          <select
            value={fallbackTarget}
            onChange={(e) => onChange({ transition: e.target.value })}
            className="h-8 flex-1 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
          >
            <option value="">— selecciona —</option>
            {nodeOptions.map(([id, n]) => (
              <option key={id} value={id}>{nodeLabel(n, id)}</option>
            ))}
          </select>
        )}
      </div>
    </div>
  )
}

function AssignmentBox({ node, categories, onAssignment, onOverride }: {
  node: TextInputNode
  categories: { id: string; label: string }[]
  onAssignment: (a: AssignmentDirective | undefined) => void
  onOverride: (catId: string, d: AssignmentDirective | undefined) => void
}) {
  const navigate = useNavigate()
  const [openCats, setOpenCats] = useState<Set<string>>(new Set())
  const { data: executives } = useQuery({ queryKey: ['executives'], queryFn: fetchExecutives })
  const activeExecs = executives?.filter((e) => e.isActive) ?? []
  const mode = node.assignment?.mode ?? 'none'

  function setMode(m: string) {
    if (m === 'none') onAssignment(undefined)
    else if (m === 'manual') onAssignment({ mode: 'manual' })
    else if (m === 'executive') onAssignment({ mode: 'executive', executiveId: activeExecs[0]?.id ?? '' })
    else onAssignment({ mode: 'pool', selector: { kind: 'coverage', attribute: 'states', value: `{{answers.${node.storeAs || 'respuesta'}}}` }, strategy: 'round_robin' })
  }

  function toggleCat(id: string) {
    setOpenCats((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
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
        <PoolFields directive={node.assignment} storeAs={node.storeAs} onChange={(d) => onAssignment(d)} />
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
          <Label>Excepciones por categoría (override)</Label>
          <p className="text-xs text-text-muted">Para 1-2 categorías con trato distinto al default.</p>
          <div className="space-y-1">
            {categories.map((c) => {
              const open = openCats.has(c.id)
              const override = node.assignmentOverrides?.[c.id]
              return (
                <div key={c.id} className="rounded-md border border-surface-border">
                  <button
                    type="button"
                    onClick={() => toggleCat(c.id)}
                    className="flex w-full items-center justify-between px-2 py-1.5 text-xs"
                  >
                    <span className="text-text-base">{c.label}</span>
                    <span className="text-text-muted">{override ? override.mode : 'default'} {open ? <ChevronDown className="inline size-3" /> : <ChevronRight className="inline size-3" />}</span>
                  </button>
                  {open && (
                    <div className="px-2 pb-2">
                      <CategoryOverrideEditor storeAs={node.storeAs} override={override} onChange={(d) => onOverride(c.id, d)} executives={activeExecs} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function PoolFields({ directive, storeAs, onChange }: {
  directive: Extract<AssignmentDirective, { mode: 'pool' }>
  storeAs: string
  onChange: (d: Extract<AssignmentDirective, { mode: 'pool' }>) => void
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
              if (k === 'coverage') setSelector({ kind: 'coverage', attribute: 'states', value: `{{answers.${storeAs || 'respuesta'}}}` })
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="cov-attr">Atributo de cobertura</Label>
            <Input id="cov-attr" value={sel.attribute} onChange={(e) => setSelector({ ...sel, attribute: e.target.value })} placeholder="states" className="h-8" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cov-val">Valor (puede usar {`{{answers.X}}`})</Label>
            <Input id="cov-val" value={sel.value} onChange={(e) => setSelector({ ...sel, value: e.target.value })} placeholder={`{{answers.${storeAs || 'respuesta'}}}`} className="h-8" />
          </div>
        </div>
      )}
      {sel.kind === 'executive_ids' && (
        <div className="space-y-1.5">
          <Label htmlFor="ids-val">IDs de ejecutivos (separados por coma)</Label>
          <Input
            id="ids-val"
            value={sel.ids.join(',')}
            onChange={(e) => setSelector({ kind: 'executive_ids', ids: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
            placeholder="u1, u2"
            className="h-8"
          />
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

function CategoryOverrideEditor({ storeAs, override, onChange, executives }: {
  storeAs: string
  override: AssignmentDirective | undefined
  onChange: (d: AssignmentDirective | undefined) => void
  executives: { id: string; fullName: string }[]
}) {
  const mode = override?.mode ?? 'inherit'
  function setMode(m: string) {
    if (m === 'inherit') onChange(undefined)
    else if (m === 'manual') onChange({ mode: 'manual' })
    else if (m === 'executive') onChange({ mode: 'executive', executiveId: executives[0]?.id ?? '' })
    else onChange({ mode: 'pool', selector: { kind: 'coverage', attribute: 'states', value: `{{answers.${storeAs || 'respuesta'}}}` }, strategy: 'round_robin' })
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
        <PoolFields directive={override} storeAs={storeAs} onChange={(d) => onChange(d)} />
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

function nodeLabel(n: FlowNode, id: string): string {
  const body = 'body' in n ? n.body : ''
  const prefix = n.type === 'text_message' ? 'Cierre' : n.type === 'text_input' ? 'Abierta' : 'Pregunta'
  return `${prefix}: ${body?.slice(0, 30) || id}`
}