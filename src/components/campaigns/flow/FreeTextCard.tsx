import { ChevronRight, ChevronDown, Trash2, MessagesSquare, MessageSquare, Sparkles, PenLine, List } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  setFreeTextBody,
  setFreeTextStoreAs,
  setFreeTextNext,
  setFreeTextAssignment,
  type FlowNode,
  type FreeTextNode,
} from './flowModel'
import { SimpleAssignmentBox } from './AssignmentBox'

type Props = {
  node: FreeTextNode
  nodes: Record<string, FlowNode>
  hasError: boolean
  hasWarning: boolean
  hasAssignment: boolean
  inheritedFrom?: string
  isCollapsed: boolean
  onToggle: () => void
  onUpdate: (patch: FlowNode) => void
  onRemove: () => void
  onAddClosing: () => void
  onAddSubQuestion: () => void
  onAddOpen: () => void
  onAddFreeText: () => void
  onAddListMessage: () => void
}

export function FreeTextCard({ node, nodes, hasError, hasWarning, hasAssignment, inheritedFrom, isCollapsed, onToggle, onUpdate, onRemove, onAddClosing, onAddSubQuestion, onAddOpen, onAddFreeText, onAddListMessage }: Props) {
  const nodeOptions = Object.entries(nodes).filter(([id]) => id !== node.id)
  const target = node.nextNodeId ?? ''
  const targetNode = target ? nodes[target] : undefined

  return (
    <div data-testid={`card-${node.id}`} className={cn('rounded-lg border bg-surface-card p-3', hasError ? 'border-destructive/30 ring-1 ring-destructive/20' : hasWarning ? 'border-warning/40 ring-1 ring-warning/20' : 'border-surface-border')}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" type="button" onClick={onToggle} className="size-7 p-0" aria-label={isCollapsed ? 'Expandir' : 'Colapsar'}>
            {isCollapsed ? <ChevronRight className="size-4" /> : <ChevronDown className="size-4" />}
          </Button>
          <PenLine className="size-3.5 text-brand-primary" />
          <span className="text-xs font-medium uppercase tracking-wide text-text-muted">Captura libre</span>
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
            onChange={(e) => onUpdate(setFreeTextBody(node, e.target.value))}
            rows={2}
            placeholder="Escribe la pregunta que verá el lead (ej. ¿Cómo te llamas? / ¿Algún comentario?)"
            className="resize-none"
          />
          <div className="space-y-1.5">
            <Label htmlFor={`ft-storeas-${node.id}`}>Guardar respuesta en</Label>
            <Input
              id={`ft-storeas-${node.id}`}
              value={node.storeAs}
              onChange={(e) => onUpdate(setFreeTextStoreAs(node, e.target.value))}
              placeholder="nombre"
            />
            <p className="text-xs text-text-muted">
              Se guarda el texto crudo en <code>answers.{'{'}este valor{'}'}</code>. Sin clasificar. Úsalo después con <code>{`{{answers.${node.storeAs || 'respuesta'}}}`}</code> en un cierre.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>Continuar a</Label>
            <div className="flex items-center gap-2">
              <select
                value={target}
                onChange={(e) => onUpdate(setFreeTextNext(node, e.target.value))}
                className="h-8 flex-1 rounded-md border border-surface-border bg-surface-card px-2 text-sm text-text-base"
              >
                <option value="">— termina el flujo —</option>
                {nodeOptions.map(([id, n]) => (
                  <option key={id} value={id}>{nodeLabel(n, id)}</option>
                ))}
              </select>
              {targetNode && (
                <Badge variant="outline" className="border-surface-border text-text-muted">
                  {targetNode.type === 'text_message' ? 'cierre' : targetNode.type === 'text_input' ? 'abierta' : targetNode.type === 'list_message' ? 'lista' : targetNode.type === 'free_text' ? 'captura' : 'pregunta'}
                </Badge>
              )}
            </div>
            {!target && (
              <div className="flex flex-wrap items-center gap-1.5">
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

          <SimpleAssignmentBox
            value={node.assignment}
            onChange={(a) => onUpdate(setFreeTextAssignment(node, a))}
            storeAs={node.storeAs}
            readOnly={hasAssignment}
            inheritedFrom={inheritedFrom}
          />
        </div>
      )}
    </div>
  )
}

function nodeLabel(n: FlowNode, id: string): string {
  const body = 'body' in n ? n.body : ''
  const prefix = n.type === 'text_message' ? 'Cierre' : n.type === 'text_input' ? 'Abierta' : n.type === 'list_message' ? 'Lista' : n.type === 'free_text' ? 'Captura' : 'Pregunta'
  return `${prefix}: ${body?.slice(0, 30) || id}`
}