import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, ChevronDown, Trash2, Sparkles, MessagesSquare, MessageSquare, PenLine, List } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { fetchDictionaries } from '@/lib/api/matcher-dictionaries'
import { CategoryPicker } from '@/components/dictionaries/CategoryPicker'
import { AssignmentBox } from './AssignmentBox'
import {
  setTextInputBody,
  setTextInputStoreAs,
  setTextInputDictionary,
  setTextInputTransition,
  setTextInputDefaultTransition,
  setTextInputAssignment,
  setTextInputFallback,
  type FlowNode,
  type TextInputNode,
} from './flowModel'

type Props = {
  node: TextInputNode
  nodes: Record<string, FlowNode>
  hasError: boolean
  hasWarning: boolean
  isCollapsed: boolean
  onToggle: () => void
  onUpdate: (patch: FlowNode) => void
  onRemove: () => void
  onAddClosing: (catId: string) => void
  onAddSubQuestion: (catId: string) => void
  onAddOpen: (catId: string) => void
  onAddFreeTextForCategory: (catId: string) => void
  onAddDefaultClosing: () => void
  onAddDefaultSubQuestion: () => void
  onAddDefaultOpen: () => void
  onAddDefaultFreeText: () => void
  onAddDefaultListMessage: () => void
  onAddListMessage: (catId: string) => void
}

export function TextInputCard({ node, nodes, hasError, hasWarning, isCollapsed, onToggle, onUpdate, onRemove, onAddClosing, onAddSubQuestion, onAddOpen, onAddFreeTextForCategory, onAddDefaultClosing, onAddDefaultSubQuestion, onAddDefaultOpen, onAddDefaultFreeText, onAddDefaultListMessage, onAddListMessage }: Props) {
  const { data: dictionaries } = useQuery({ queryKey: ['dictionaries'], queryFn: fetchDictionaries })
  const dict = dictionaries?.find((d) => d.id === node.matcher.dictionaryId)
  const categories = dict?.categories ?? []

  const nodeOptions = Object.entries(nodes).filter(([id]) => id !== node.id)

  return (
    <div data-testid={`card-${node.id}`} className={cn('rounded-lg border bg-surface-card p-3', hasError ? 'border-destructive/30 ring-1 ring-destructive/20' : hasWarning ? 'border-warning/40 ring-1 ring-warning/20' : 'border-surface-border')}>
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
            <DestinationSection
              node={node}
              categories={categories}
              nodeOptions={nodeOptions}
              nodes={nodes}
              onUpdate={onUpdate}
              onAddDefaultClosing={onAddDefaultClosing}
              onAddDefaultSubQuestion={onAddDefaultSubQuestion}
              onAddDefaultOpen={onAddDefaultOpen}
              onAddDefaultFreeText={onAddDefaultFreeText}
              onAddDefaultListMessage={onAddDefaultListMessage}
              onAddClosing={onAddClosing}
              onAddSubQuestion={onAddSubQuestion}
              onAddOpen={onAddOpen}
              onAddFreeTextForCategory={onAddFreeTextForCategory}
              onAddListMessage={onAddListMessage}
            />
          )}

          <FallbackControl node={node} nodeOptions={nodeOptions} onChange={(f) => onUpdate(setTextInputFallback(node, f))} />

          <AssignmentBox
            node={node}
            categories={categories}
            onAssignment={(a) => onUpdate(setTextInputAssignment(node, a))}
            onSetOverrides={(map) => onUpdate({ ...node, assignmentOverrides: map && Object.keys(map).length ? map : undefined })}
          />
        </div>
      )}
    </div>
  )
}

function DestinationSection({ node, categories, nodeOptions, nodes, onUpdate, onAddDefaultClosing, onAddDefaultSubQuestion, onAddDefaultOpen, onAddDefaultFreeText, onAddDefaultListMessage, onAddClosing, onAddSubQuestion, onAddOpen, onAddFreeTextForCategory, onAddListMessage }: {
  node: TextInputNode
  categories: { id: string; label: string }[]
  nodeOptions: [id: string, node: FlowNode][]
  nodes: Record<string, FlowNode>
  onUpdate: (patch: FlowNode) => void
  onAddDefaultClosing: () => void
  onAddDefaultSubQuestion: () => void
  onAddDefaultOpen: () => void
  onAddDefaultFreeText: () => void
  onAddDefaultListMessage: () => void
  onAddClosing: (catId: string) => void
  onAddSubQuestion: (catId: string) => void
  onAddOpen: (catId: string) => void
  onAddFreeTextForCategory: (catId: string) => void
  onAddListMessage: (catId: string) => void
}) {
  const [perCategory, setPerCategory] = useState(Object.keys(node.transitions).length > 0)
  const defaultTarget = node.defaultTransition ?? ''
  const defaultNode = defaultTarget ? nodes[defaultTarget] : undefined
  const selectedCats = Object.keys(node.transitions)

  function setSelectedCats(ids: string[]) {
    // reconstruye transitions conservando destinos ya asignados a las que se quedan
    const next: Record<string, string> = {}
    for (const id of ids) next[id] = node.transitions[id] ?? ''
    onUpdate({ ...node, transitions: next })
  }

  return (
    <div className="space-y-2">
      <Label>Destino (cualquier categoría detectada)</Label>
      <p className="text-xs text-text-muted">Define un destino general. Por defecto, cualquier categoría detectada va aquí (no tienes que configurar las 32).</p>
      <div className="flex items-center gap-2">
        <select
          value={defaultTarget}
          onChange={(e) => onUpdate(setTextInputDefaultTransition(node, e.target.value))}
          className="h-8 flex-1 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
        >
          <option value="">— sin destino —</option>
          {nodeOptions.map(([id, n]) => (
            <option key={id} value={id}>{nodeLabel(n, id)}</option>
          ))}
        </select>
        {defaultNode && (
          <Badge variant="outline" className="border-surface-border text-text-muted">
            {defaultNode.type === 'text_message' ? 'cierre' : defaultNode.type === 'text_input' ? 'abierta' : defaultNode.type === 'list_message' ? 'lista' : 'pregunta'}
          </Badge>
        )}
      </div>
      {!defaultTarget && (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="outline" size="xs" type="button" onClick={onAddDefaultSubQuestion} className="gap-1">
            <MessagesSquare className="size-3" /> Sub-pregunta
          </Button>
          <Button variant="outline" size="xs" type="button" onClick={onAddDefaultOpen} className="gap-1">
            <Sparkles className="size-3" /> Pregunta abierta
          </Button>
          <Button variant="outline" size="xs" type="button" onClick={onAddDefaultFreeText} className="gap-1">
            <PenLine className="size-3" /> Captura libre
          </Button>
          <Button variant="outline" size="xs" type="button" onClick={onAddDefaultListMessage} className="gap-1">
            <List className="size-3" /> Lista
          </Button>
          <Button variant="outline" size="xs" type="button" onClick={onAddDefaultClosing} className="gap-1">
            <MessageSquare className="size-3" /> Cierre
          </Button>
        </div>
      )}

      <label className="flex items-center gap-2 pt-2 text-xs text-text-muted cursor-pointer">
        <input
          type="checkbox"
          checked={perCategory}
          onChange={(e) => setPerCategory(e.target.checked)}
          className="accent-[var(--color-brand-primary)]"
        />
        Comportamiento distinto por categoría (excepciones)
      </label>

      {perCategory && (
        <div className="space-y-2">
          <CategoryPicker
            options={categories}
            selected={selectedCats}
            onChange={setSelectedCats}
            placeholder="Busca categorías para darles un destino especial…"
          />
          {selectedCats.length > 0 && (
            <div className="space-y-1.5">
              {selectedCats.map((catId) => {
                const cat = categories.find((c) => c.id === catId)
                return (
                  <CategoryTransitionRow
                    key={catId}
                    catLabel={cat?.label ?? catId}
                    target={node.transitions[catId] ?? ''}
                    nodeOptions={nodeOptions}
                    nodes={nodes}
                    onTarget={(target) => onUpdate(setTextInputTransition(node, catId, target))}
                    onAddClosing={() => onAddClosing(catId)}
                    onAddSubQuestion={() => onAddSubQuestion(catId)}
                    onAddOpen={() => onAddOpen(catId)}
                    onAddFreeText={() => onAddFreeTextForCategory(catId)}
                    onAddListMessage={() => onAddListMessage(catId)}
                  />
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function CategoryTransitionRow({ catLabel, target, nodeOptions, nodes, onTarget, onAddClosing, onAddSubQuestion, onAddOpen, onAddFreeText, onAddListMessage }: {
  catLabel: string
  target: string
  nodeOptions: [id: string, node: FlowNode][]
  nodes: Record<string, FlowNode>
  onTarget: (target: string) => void
  onAddClosing: () => void
  onAddSubQuestion: () => void
  onAddOpen: () => void
  onAddFreeText: () => void
  onAddListMessage: () => void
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
            {targetNode.type === 'text_message' ? 'cierre' : targetNode.type === 'text_input' ? 'abierta' : targetNode.type === 'list_message' ? 'lista' : 'pregunta'}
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
          <Button variant="outline" size="xs" type="button" onClick={onAddFreeText} className="gap-1">
            <PenLine className="size-3" /> Captura libre
          </Button>
          <Button variant="outline" size="xs" type="button" onClick={onAddListMessage} className="gap-1">
            <List className="size-3" /> Lista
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

function nodeLabel(n: FlowNode, id: string): string {
  const body = 'body' in n ? n.body : ''
  const prefix = n.type === 'text_message' ? 'Cierre' : n.type === 'text_input' ? 'Abierta' : n.type === 'list_message' ? 'Lista' : n.type === 'free_text' ? 'Captura' : 'Pregunta'
  return `${prefix}: ${body?.slice(0, 30) || id}`
}