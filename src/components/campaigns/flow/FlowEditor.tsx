import { useState } from 'react'
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Trash2,
  Flag,
  MessagesSquare,
  MessageSquare,
  Sparkles,
  PenLine,
  List,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  MAX_BUTTONS,
  MAX_LIST_ROWS,
  addButton,
  addClosingMessage,
  addChildQuestion,
  addTextInputChild,
  addFreeTextChild,
  addTextInputClosingMessage,
  addTextInputSubQuestion,
  addTextInputOpenForCategory,
  addTextInputDefaultClosingMessage,
  addTextInputDefaultSubQuestion,
  addTextInputDefaultOpen,
  addTextInputDefaultFreeText,
  addTextInputFreeTextForCategory,
  addFreeTextNextClosing,
  addFreeTextNextSubQuestion,
  addFreeTextNextOpen,
  addFreeTextNextFreeText,
  addListMessageChildQuestion,
  addListMessageClosingMessage,
  addListMessageTextInputChild,
  addListMessageFreeTextChild,
  addListMessageChildList,
  addListMessageChild,
  addTextInputListMessageChild,
  addTextInputDefaultListMessage,
  addFreeTextNextListMessage,
  addListRow,
  removeListRow,
  setRowTitle,
  setRowDescription,
  setListButtonText,
  setListHeader,
  setListFooter,
  setListTransition,
  findEntryNodeId,
  newInteractiveNode,
  newListMessageNode,
  removeButton,
  removeNode,
  setButtonTitle,
  setNodeBody,
  setTextMessageAssignment,
  setTransition,
  type FlowDefinition,
  type FlowNode,
  type InteractiveButtonsNode,
  type ListMessageNode,
} from './flowModel'
import { validateFlowDefinition, type ValidationIssue } from './flowValidator'
import { TextInputCard } from './TextInputCard'
import { FreeTextCard } from './FreeTextCard'
import { SimpleAssignmentBox } from './AssignmentBox'

type Props = {
  value: FlowDefinition
  onChange: (next: FlowDefinition) => void
}

export function FlowEditor({ value, onChange }: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const entryId = findEntryNodeId(value)

    const issues = validateFlowDefinition(value)
  const errorIssues = issues.filter((i) => (i.severity ?? 'error') === 'error')
  const warningIssues = issues.filter((i) => i.severity === 'warning')
  const issuesByNode = new Map<string, ValidationIssue[]>()
  for (const iss of issues) {
    const nodeId = iss.field.match(/^flow\.nodes\.([^.]+)/)?.[1]
    if (nodeId) {
      const arr = issuesByNode.get(nodeId) ?? []
      arr.push(iss)
      issuesByNode.set(nodeId, arr)
    }
  }

  function toggle(id: string) {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function updateNode(id: string, patch: FlowNode) {
    onChange({ nodes: { ...value.nodes, [id]: patch } })
  }

  if (!entryId) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-surface-border bg-surface-card p-8 text-center">
        <MessagesSquare className="size-8 text-text-muted" />
        <p className="text-sm text-text-muted">Aún no hay conversación. Elige el tipo de mensaje de bienvenida.</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            onClick={() => onChange({ entryNodeId: 'welcome', nodes: { welcome: newInteractiveNode('welcome', 'Hola {{folio}}, ¿qué te trae aquí?') } })}
            className="gap-1.5"
          >
            <MessagesSquare className="size-4" /> Bienvenida con botones (3)
          </Button>
          <Button
            type="button"
            onClick={() => onChange({ entryNodeId: 'welcome', nodes: { welcome: newListMessageNode('welcome', 'Hola {{folio}}, ¿qué te interesa?') } })}
            className="gap-1.5"
          >
            <List className="size-4" /> Bienvenida con lista (10)
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-text-muted lg:hidden">
        💡 El editor de flujo es más cómodo en pantalla grande. Si puedes, usa una tablet o desktop.
      </p>
      <div className="overflow-x-auto">
      <FlowTree
        nodeId={entryId}
        pathKey={entryId}
        nodes={value.nodes}
        depth={0}
        collapsed={collapsed}
        onToggle={toggle}
        onUpdate={updateNode}
        onRemove={(id) => onChange(removeNode(value, id))}
        onAddChildQuestion={(parentId, buttonId) => onChange(addChildQuestion(value, parentId, buttonId))}
        onAddClosingMessage={(parentId, buttonId) => onChange(addClosingMessage(value, parentId, buttonId))}
        onAddTextInput={(parentId, buttonId) => onChange(addTextInputChild(value, parentId, buttonId))}
        onAddFreeText={(parentId, buttonId) => onChange(addFreeTextChild(value, parentId, buttonId))}
        onAddTextInputFreeTextForCategory={(parentId, catId) => onChange(addTextInputFreeTextForCategory(value, parentId, catId))}
        onAddTextInputClosing={(parentId, catId) => onChange(addTextInputClosingMessage(value, parentId, catId))}
        onAddTextInputSubQuestion={(parentId, catId) => onChange(addTextInputSubQuestion(value, parentId, catId))}
        onAddTextInputOpenForCategory={(parentId, catId) => onChange(addTextInputOpenForCategory(value, parentId, catId))}
        onAddTextInputDefaultClosing={(parentId) => onChange(addTextInputDefaultClosingMessage(value, parentId))}
        onAddTextInputDefaultSubQuestion={(parentId) => onChange(addTextInputDefaultSubQuestion(value, parentId))}
        onAddTextInputDefaultOpen={(parentId) => onChange(addTextInputDefaultOpen(value, parentId))}
        onAddTextInputDefaultFreeText={(parentId) => onChange(addTextInputDefaultFreeText(value, parentId))}
        onAddFreeTextNextClosing={(parentId) => onChange(addFreeTextNextClosing(value, parentId))}
        onAddFreeTextNextSubQuestion={(parentId) => onChange(addFreeTextNextSubQuestion(value, parentId))}
        onAddFreeTextNextOpen={(parentId) => onChange(addFreeTextNextOpen(value, parentId))}
        onAddFreeTextNextFreeText={(parentId) => onChange(addFreeTextNextFreeText(value, parentId))}
        onAddListChildQuestion={(parentId, rowId) => onChange(addListMessageChildQuestion(value, parentId, rowId))}
        onAddListClosingMessage={(parentId, rowId) => onChange(addListMessageClosingMessage(value, parentId, rowId))}
        onAddListTextInput={(parentId, rowId) => onChange(addListMessageTextInputChild(value, parentId, rowId))}
        onAddListFreeText={(parentId, rowId) => onChange(addListMessageFreeTextChild(value, parentId, rowId))}
        onAddListChildListMessage={(parentId, rowId) => onChange(addListMessageChildList(value, parentId, rowId))}
        onAddListMessageChild={(parentId, buttonId) => onChange(addListMessageChild(value, parentId, buttonId))}
        onAddTextInputListMessageChild={(parentId, catId) => onChange(addTextInputListMessageChild(value, parentId, catId))}
        onAddTextInputDefaultListMessage={(parentId) => onChange(addTextInputDefaultListMessage(value, parentId))}
        onAddFreeTextNextListMessage={(parentId) => onChange(addFreeTextNextListMessage(value, parentId))}
        issuesByNode={issuesByNode}
        hasAssignment={false}
      />
      {errorIssues.length > 0 && (
        <ul className="space-y-1 rounded-lg border border-destructive/30 bg-destructive-bg p-3">
          {errorIssues.map((iss, i) => (
            <li key={i} className="text-xs text-destructive">{iss.message}</li>
          ))}
        </ul>
      )}
      {warningIssues.length > 0 && (
        <ul className="space-y-1 rounded-lg border border-warning/30 bg-warning-bg p-3">
          {warningIssues.map((iss, i) => (
            <li key={i} className="text-xs text-warning">{iss.message}</li>
          ))}
        </ul>
      )}
      </div>
    </div>
  )
}

type TreeProps = {
  nodeId: string
  pathKey: string
  nodes: Record<string, FlowNode>
  depth: number
  collapsed: Set<string>
  onToggle: (id: string) => void
  onUpdate: (id: string, patch: FlowNode) => void
  onRemove: (id: string) => void
  onAddChildQuestion: (parentId: string, buttonId: string) => void
  onAddClosingMessage: (parentId: string, buttonId: string) => void
  onAddTextInput: (parentId: string, buttonId: string) => void
  onAddFreeText: (parentId: string, buttonId: string) => void
  onAddTextInputClosing: (parentId: string, catId: string) => void
  onAddTextInputSubQuestion: (parentId: string, catId: string) => void
  onAddTextInputOpenForCategory: (parentId: string, catId: string) => void
  onAddTextInputFreeTextForCategory: (parentId: string, catId: string) => void
  onAddTextInputDefaultClosing: (parentId: string) => void
  onAddTextInputDefaultSubQuestion: (parentId: string) => void
  onAddTextInputDefaultOpen: (parentId: string) => void
  onAddTextInputDefaultFreeText: (parentId: string) => void
  onAddFreeTextNextClosing: (parentId: string) => void
  onAddFreeTextNextSubQuestion: (parentId: string) => void
  onAddFreeTextNextOpen: (parentId: string) => void
  onAddFreeTextNextFreeText: (parentId: string) => void
  onAddListChildQuestion: (parentId: string, rowId: string) => void
  onAddListClosingMessage: (parentId: string, rowId: string) => void
  onAddListTextInput: (parentId: string, rowId: string) => void
  onAddListFreeText: (parentId: string, rowId: string) => void
  onAddListChildListMessage: (parentId: string, rowId: string) => void
  onAddListMessageChild: (parentId: string, buttonId: string) => void
  onAddTextInputListMessageChild: (parentId: string, catId: string) => void
  onAddTextInputDefaultListMessage: (parentId: string) => void
  onAddFreeTextNextListMessage: (parentId: string) => void
  issuesByNode: Map<string, ValidationIssue[]>
  hasAssignment: boolean
  inheritedFrom?: string
}

function FlowTree({ nodeId, pathKey, nodes, depth, collapsed, onToggle, onUpdate, onRemove, onAddChildQuestion, onAddClosingMessage, onAddTextInput, onAddFreeText, onAddTextInputClosing, onAddTextInputSubQuestion, onAddTextInputOpenForCategory, onAddTextInputFreeTextForCategory, onAddTextInputDefaultClosing, onAddTextInputDefaultSubQuestion, onAddTextInputDefaultOpen, onAddTextInputDefaultFreeText, onAddFreeTextNextClosing, onAddFreeTextNextSubQuestion, onAddFreeTextNextOpen, onAddFreeTextNextFreeText, onAddListChildQuestion, onAddListClosingMessage, onAddListTextInput, onAddListFreeText, onAddListChildListMessage, onAddListMessageChild, onAddTextInputListMessageChild, onAddTextInputDefaultListMessage, onAddFreeTextNextListMessage, issuesByNode, hasAssignment, inheritedFrom }: TreeProps) {
  const node = nodes[nodeId]
  if (!node) return null
  const isCollapsed = collapsed.has(pathKey)
  const nodeIssues = issuesByNode.get(nodeId) ?? []
  const hasError = nodeIssues.some((i) => (i.severity ?? 'error') === 'error')
  const hasWarning = nodeIssues.some((i) => i.severity === 'warning')
  const selfAssigns =
    node.type === 'text_message' || node.type === 'free_text' || node.type === 'text_input'
      ? !!node.assignment
      : false
  const childHasAssignment = hasAssignment || selfAssigns
  const childInheritedFrom = selfAssigns ? nodeId : inheritedFrom

  return (
    <div className={cn('space-y-2', depth > 0 && 'border-l border-surface-border pl-4 ml-1')}>
      {depth === 0 && (
        <Badge variant="outline" className="border-brand-primary/40 text-brand-secondary-text">
          <Flag className="mr-1 size-3" /> Inicio
        </Badge>
      )}

      {node.type === 'interactive_buttons' ? (
        <InteractiveCard
          node={node}
          hasError={hasError}
          hasWarning={hasWarning}
          isCollapsed={isCollapsed}
          onToggle={() => onToggle(pathKey)}
          onUpdate={(patch) => onUpdate(nodeId, patch)}
          onRemove={() => onRemove(nodeId)}
        />
      ) : node.type === 'list_message' ? (
        <ListCard
          node={node}
          hasError={hasError}
          hasWarning={hasWarning}
          isCollapsed={isCollapsed}
          onToggle={() => onToggle(pathKey)}
          onUpdate={(patch) => onUpdate(nodeId, patch)}
          onRemove={() => onRemove(nodeId)}
        />
      ) : node.type === 'text_input' ? (
        <TextInputCard
          node={node}
          nodes={nodes}
          hasError={hasError}
          hasWarning={hasWarning}
          isCollapsed={isCollapsed}
          onToggle={() => onToggle(pathKey)}
          onUpdate={(patch) => onUpdate(nodeId, patch)}
          onRemove={() => onRemove(nodeId)}
          onAddClosing={(catId) => onAddTextInputClosing(nodeId, catId)}
          onAddSubQuestion={(catId) => onAddTextInputSubQuestion(nodeId, catId)}
          onAddOpen={(catId) => onAddTextInputOpenForCategory(nodeId, catId)}
          onAddFreeTextForCategory={(catId) => onAddTextInputFreeTextForCategory(nodeId, catId)}
          onAddDefaultClosing={() => onAddTextInputDefaultClosing(nodeId)}
          onAddDefaultSubQuestion={() => onAddTextInputDefaultSubQuestion(nodeId)}
          onAddDefaultOpen={() => onAddTextInputDefaultOpen(nodeId)}
          onAddDefaultFreeText={() => onAddTextInputDefaultFreeText(nodeId)}
          onAddDefaultListMessage={() => onAddTextInputDefaultListMessage(nodeId)}
          onAddListMessage={(catId) => onAddTextInputListMessageChild(nodeId, catId)}
        />
      ) : node.type === 'free_text' ? (
        <FreeTextCard
          node={node}
          nodes={nodes}
          hasError={hasError}
          hasWarning={hasWarning}
          hasAssignment={hasAssignment}
          inheritedFrom={inheritedFrom}
          isCollapsed={isCollapsed}
          onToggle={() => onToggle(pathKey)}
          onUpdate={(patch) => onUpdate(nodeId, patch)}
          onRemove={() => onRemove(nodeId)}
          onAddClosing={() => onAddFreeTextNextClosing(nodeId)}
          onAddSubQuestion={() => onAddFreeTextNextSubQuestion(nodeId)}
          onAddOpen={() => onAddFreeTextNextOpen(nodeId)}
          onAddFreeText={() => onAddFreeTextNextFreeText(nodeId)}
          onAddListMessage={() => onAddFreeTextNextListMessage(nodeId)}
        />
      ) : (
        <ClosingCard
          node={node}
          hasError={hasError}
          hasWarning={hasWarning}
          hasAssignment={hasAssignment}
          inheritedFrom={inheritedFrom}
          onUpdate={(patch) => onUpdate(nodeId, patch)}
          onRemove={() => onRemove(nodeId)}
        />
      )}

      {node.type === 'interactive_buttons' && !isCollapsed &&
        node.buttons.map((btn) => {
          const target = node.transitions[btn.id]
          return (
            <div key={btn.id} className="space-y-2 pl-2">
              <div className="flex items-center gap-1 text-xs text-text-muted">
                <ChevronRight className="size-3" /> si eligen “{btn.title}”:
              </div>
              {target && nodes[target] ? (
                <FlowTree
                  nodeId={target}
                  pathKey={`${pathKey}/${btn.id}/${target}`}
                  nodes={nodes}
                  depth={depth + 1}
                  collapsed={collapsed}
                  onToggle={onToggle}
                  onUpdate={onUpdate}
                  onRemove={onRemove}
                  onAddChildQuestion={onAddChildQuestion}
                  onAddClosingMessage={onAddClosingMessage}
                  onAddTextInput={onAddTextInput}
                  onAddTextInputClosing={onAddTextInputClosing}
                  onAddTextInputSubQuestion={onAddTextInputSubQuestion}
                  onAddTextInputOpenForCategory={onAddTextInputOpenForCategory}
                  onAddTextInputDefaultClosing={onAddTextInputDefaultClosing}
                  onAddTextInputDefaultSubQuestion={onAddTextInputDefaultSubQuestion}
                  onAddTextInputDefaultOpen={onAddTextInputDefaultOpen}
                  onAddFreeText={onAddFreeText}
                  onAddTextInputFreeTextForCategory={onAddTextInputFreeTextForCategory}
                  onAddTextInputDefaultFreeText={onAddTextInputDefaultFreeText}
                  onAddFreeTextNextClosing={onAddFreeTextNextClosing}
                  onAddFreeTextNextSubQuestion={onAddFreeTextNextSubQuestion}
                  onAddFreeTextNextOpen={onAddFreeTextNextOpen}
                  onAddFreeTextNextFreeText={onAddFreeTextNextFreeText}
                  onAddListChildQuestion={onAddListChildQuestion}
                  onAddListClosingMessage={onAddListClosingMessage}
                  onAddListTextInput={onAddListTextInput}
                  onAddListFreeText={onAddListFreeText}
                  onAddListChildListMessage={onAddListChildListMessage}
                  onAddListMessageChild={onAddListMessageChild}
                  onAddTextInputListMessageChild={onAddTextInputListMessageChild}
                  onAddTextInputDefaultListMessage={onAddTextInputDefaultListMessage}
                  onAddFreeTextNextListMessage={onAddFreeTextNextListMessage}
                  issuesByNode={issuesByNode}
                  hasAssignment={childHasAssignment}
                  inheritedFrom={childInheritedFrom}
                />
              ) : (
                <div className="flex flex-wrap items-center gap-2 pl-2">
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddChildQuestion(nodeId, btn.id)} className="gap-1.5">
                    <MessagesSquare className="size-3.5" /> Sub-pregunta
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddListMessageChild(nodeId, btn.id)} className="gap-1.5">
                    <List className="size-3.5" /> Lista
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddTextInput(nodeId, btn.id)} className="gap-1.5">
                    <Sparkles className="size-3.5" /> Pregunta abierta
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddFreeText(nodeId, btn.id)} className="gap-1.5">
                    <PenLine className="size-3.5" /> Captura libre
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddClosingMessage(nodeId, btn.id)} className="gap-1.5">
                    <MessageSquare className="size-3.5" /> Mensaje de cierre
                  </Button>
                  <label className="flex items-center gap-1 text-xs text-text-muted">
                    o a existente:
                    <select
                      value=""
                      onChange={(e) => { if (e.target.value) onUpdate(nodeId, setTransition(node, btn.id, e.target.value)) }}
                      className="h-7 rounded-md border border-surface-border bg-surface-card px-1 text-xs text-text-base"
                    >
                      <option value="">— elegir —</option>
                      {Object.entries(nodes).filter(([id]) => id !== nodeId).map(([id, n]) => (
                        <option key={id} value={id}>{labelFor(n, id)}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>
          )
        })}

      {node.type === 'list_message' && !isCollapsed &&
        node.rows.map((row) => {
          const target = node.transitions[row.id]
          return (
            <div key={row.id} className="space-y-2 pl-2">
              <div className="flex items-center gap-1 text-xs text-text-muted">
                <ChevronRight className="size-3" /> si eligen “{row.title}”:
              </div>
              {target && nodes[target] ? (
                <FlowTree
                  nodeId={target}
                  pathKey={`${pathKey}/${row.id}/${target}`}
                  nodes={nodes}
                  depth={depth + 1}
                  collapsed={collapsed}
                  onToggle={onToggle}
                  onUpdate={onUpdate}
                  onRemove={onRemove}
                  onAddChildQuestion={onAddChildQuestion}
                  onAddClosingMessage={onAddClosingMessage}
                  onAddTextInput={onAddTextInput}
                  onAddTextInputClosing={onAddTextInputClosing}
                  onAddTextInputSubQuestion={onAddTextInputSubQuestion}
                  onAddTextInputOpenForCategory={onAddTextInputOpenForCategory}
                  onAddTextInputDefaultClosing={onAddTextInputDefaultClosing}
                  onAddTextInputDefaultSubQuestion={onAddTextInputDefaultSubQuestion}
                  onAddTextInputDefaultOpen={onAddTextInputDefaultOpen}
                  onAddFreeText={onAddFreeText}
                  onAddTextInputFreeTextForCategory={onAddTextInputFreeTextForCategory}
                  onAddTextInputDefaultFreeText={onAddTextInputDefaultFreeText}
                  onAddFreeTextNextClosing={onAddFreeTextNextClosing}
                  onAddFreeTextNextSubQuestion={onAddFreeTextNextSubQuestion}
                  onAddFreeTextNextOpen={onAddFreeTextNextOpen}
                  onAddFreeTextNextFreeText={onAddFreeTextNextFreeText}
                  onAddListChildQuestion={onAddListChildQuestion}
                  onAddListClosingMessage={onAddListClosingMessage}
                  onAddListTextInput={onAddListTextInput}
                  onAddListFreeText={onAddListFreeText}
                  onAddListChildListMessage={onAddListChildListMessage}
                  onAddListMessageChild={onAddListMessageChild}
                  onAddTextInputListMessageChild={onAddTextInputListMessageChild}
                  onAddTextInputDefaultListMessage={onAddTextInputDefaultListMessage}
                  onAddFreeTextNextListMessage={onAddFreeTextNextListMessage}
                  issuesByNode={issuesByNode}
                  hasAssignment={childHasAssignment}
                  inheritedFrom={childInheritedFrom}
                />
              ) : (
                <div className="flex flex-wrap items-center gap-2 pl-2">
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddListChildQuestion(nodeId, row.id)} className="gap-1.5">
                    <MessagesSquare className="size-3.5" /> Sub-pregunta
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddListChildListMessage(nodeId, row.id)} className="gap-1.5">
                    <List className="size-3.5" /> Lista
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddListTextInput(nodeId, row.id)} className="gap-1.5">
                    <Sparkles className="size-3.5" /> Pregunta abierta
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddListFreeText(nodeId, row.id)} className="gap-1.5">
                    <PenLine className="size-3.5" /> Captura libre
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={() => onAddListClosingMessage(nodeId, row.id)} className="gap-1.5">
                    <MessageSquare className="size-3.5" /> Mensaje de cierre
                  </Button>
                  <label className="flex items-center gap-1 text-xs text-text-muted">
                    o a existente:
                    <select
                      value=""
                      onChange={(e) => { if (e.target.value) onUpdate(nodeId, setListTransition(node, row.id, e.target.value)) }}
                      className="h-7 rounded-md border border-surface-border bg-surface-card px-1 text-xs text-text-base"
                    >
                      <option value="">— elegir —</option>
                      {Object.entries(nodes).filter(([id]) => id !== nodeId).map(([id, n]) => (
                        <option key={id} value={id}>{labelFor(n, id)}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>
          )
        })}

      {node.type === 'text_input' && !isCollapsed && (() => {
        const rendered = new Set<string>()
        const trees: { key: string; label: string; target: string }[] = []
        if (node.defaultTransition && nodes[node.defaultTransition]) {
          trees.push({ key: 'default', label: 'cualquier categoría', target: node.defaultTransition })
          rendered.add(node.defaultTransition)
        }
        for (const [catId, target] of Object.entries(node.transitions)) {
          if (target && nodes[target] && !rendered.has(target)) {
            trees.push({ key: catId, label: catId, target })
            rendered.add(target)
          }
        }
        return trees.map(({ key, label, target }) => (
          <div key={key} className="space-y-2 pl-2">
            <div className="flex items-center gap-1 text-xs text-text-muted">
              <ChevronRight className="size-3" /> si escribe “{label}”:
            </div>
            <FlowTree
              nodeId={target}
              pathKey={`${pathKey}/${key}/${target}`}
              nodes={nodes}
              depth={depth + 1}
              collapsed={collapsed}
              onToggle={onToggle}
              onUpdate={onUpdate}
              onRemove={onRemove}
              onAddChildQuestion={onAddChildQuestion}
              onAddClosingMessage={onAddClosingMessage}
              onAddTextInput={onAddTextInput}
              onAddTextInputClosing={onAddTextInputClosing}
              onAddTextInputSubQuestion={onAddTextInputSubQuestion}
              onAddTextInputOpenForCategory={onAddTextInputOpenForCategory}
              onAddTextInputDefaultClosing={onAddTextInputDefaultClosing}
              onAddTextInputDefaultSubQuestion={onAddTextInputDefaultSubQuestion}
              onAddTextInputDefaultOpen={onAddTextInputDefaultOpen}
              onAddFreeText={onAddFreeText}
              onAddTextInputFreeTextForCategory={onAddTextInputFreeTextForCategory}
              onAddTextInputDefaultFreeText={onAddTextInputDefaultFreeText}
              onAddFreeTextNextClosing={onAddFreeTextNextClosing}
              onAddFreeTextNextSubQuestion={onAddFreeTextNextSubQuestion}
              onAddFreeTextNextOpen={onAddFreeTextNextOpen}
              onAddFreeTextNextFreeText={onAddFreeTextNextFreeText}
              onAddListChildQuestion={onAddListChildQuestion}
              onAddListClosingMessage={onAddListClosingMessage}
              onAddListTextInput={onAddListTextInput}
              onAddListFreeText={onAddListFreeText}
              onAddListChildListMessage={onAddListChildListMessage}
              onAddListMessageChild={onAddListMessageChild}
              onAddTextInputListMessageChild={onAddTextInputListMessageChild}
              onAddTextInputDefaultListMessage={onAddTextInputDefaultListMessage}
              onAddFreeTextNextListMessage={onAddFreeTextNextListMessage}
              issuesByNode={issuesByNode}
              hasAssignment={childHasAssignment}
              inheritedFrom={childInheritedFrom}
            />
          </div>
        ))
      })()}

      {node.type === 'text_message' && node.nextNodeId && nodes[node.nextNodeId] && (
        <FlowTree
          nodeId={node.nextNodeId}
          pathKey={`${pathKey}/next/${node.nextNodeId}`}
          nodes={nodes}
          depth={depth + 1}
          collapsed={collapsed}
          onToggle={onToggle}
          onUpdate={onUpdate}
          onRemove={onRemove}
          onAddChildQuestion={onAddChildQuestion}
          onAddClosingMessage={onAddClosingMessage}
          onAddTextInput={onAddTextInput}
          onAddTextInputClosing={onAddTextInputClosing}
          onAddTextInputSubQuestion={onAddTextInputSubQuestion}
          onAddTextInputOpenForCategory={onAddTextInputOpenForCategory}
          onAddTextInputDefaultClosing={onAddTextInputDefaultClosing}
          onAddTextInputDefaultSubQuestion={onAddTextInputDefaultSubQuestion}
          onAddTextInputDefaultOpen={onAddTextInputDefaultOpen}
          onAddFreeText={onAddFreeText}
          onAddTextInputFreeTextForCategory={onAddTextInputFreeTextForCategory}
          onAddTextInputDefaultFreeText={onAddTextInputDefaultFreeText}
          onAddFreeTextNextClosing={onAddFreeTextNextClosing}
          onAddFreeTextNextSubQuestion={onAddFreeTextNextSubQuestion}
          onAddFreeTextNextOpen={onAddFreeTextNextOpen}
          onAddFreeTextNextFreeText={onAddFreeTextNextFreeText}
          onAddListChildQuestion={onAddListChildQuestion}
          onAddListClosingMessage={onAddListClosingMessage}
          onAddListTextInput={onAddListTextInput}
          onAddListFreeText={onAddListFreeText}
          onAddListChildListMessage={onAddListChildListMessage}
          onAddListMessageChild={onAddListMessageChild}
          onAddTextInputListMessageChild={onAddTextInputListMessageChild}
          onAddTextInputDefaultListMessage={onAddTextInputDefaultListMessage}
          onAddFreeTextNextListMessage={onAddFreeTextNextListMessage}
          issuesByNode={issuesByNode}
          hasAssignment={childHasAssignment}
          inheritedFrom={childInheritedFrom}
        />
      )}

      {node.type === 'free_text' && node.nextNodeId && nodes[node.nextNodeId] && (
        <FlowTree
          nodeId={node.nextNodeId}
          pathKey={`${pathKey}/next/${node.nextNodeId}`}
          nodes={nodes}
          depth={depth + 1}
          collapsed={collapsed}
          onToggle={onToggle}
          onUpdate={onUpdate}
          onRemove={onRemove}
          onAddChildQuestion={onAddChildQuestion}
          onAddClosingMessage={onAddClosingMessage}
          onAddTextInput={onAddTextInput}
          onAddFreeText={onAddFreeText}
          onAddTextInputClosing={onAddTextInputClosing}
          onAddTextInputSubQuestion={onAddTextInputSubQuestion}
          onAddTextInputOpenForCategory={onAddTextInputOpenForCategory}
          onAddTextInputFreeTextForCategory={onAddTextInputFreeTextForCategory}
          onAddTextInputDefaultClosing={onAddTextInputDefaultClosing}
          onAddTextInputDefaultSubQuestion={onAddTextInputDefaultSubQuestion}
          onAddTextInputDefaultOpen={onAddTextInputDefaultOpen}
          onAddTextInputDefaultFreeText={onAddTextInputDefaultFreeText}
          onAddFreeTextNextClosing={onAddFreeTextNextClosing}
          onAddFreeTextNextSubQuestion={onAddFreeTextNextSubQuestion}
          onAddFreeTextNextOpen={onAddFreeTextNextOpen}
          onAddFreeTextNextFreeText={onAddFreeTextNextFreeText}
          onAddListChildQuestion={onAddListChildQuestion}
          onAddListClosingMessage={onAddListClosingMessage}
          onAddListTextInput={onAddListTextInput}
          onAddListFreeText={onAddListFreeText}
          onAddListChildListMessage={onAddListChildListMessage}
          onAddListMessageChild={onAddListMessageChild}
          onAddTextInputListMessageChild={onAddTextInputListMessageChild}
          onAddTextInputDefaultListMessage={onAddTextInputDefaultListMessage}
          onAddFreeTextNextListMessage={onAddFreeTextNextListMessage}
          issuesByNode={issuesByNode}
          hasAssignment={childHasAssignment}
          inheritedFrom={childInheritedFrom}
        />
      )}
    </div>
  )
}

function InteractiveCard({ node, hasError, hasWarning, isCollapsed, onToggle, onUpdate, onRemove }: {
  node: InteractiveButtonsNode
  hasError: boolean
  hasWarning: boolean
  isCollapsed: boolean
  onToggle: () => void
  onUpdate: (patch: FlowNode) => void
  onRemove: () => void
}) {
  return (
    <div
      data-testid={`card-${node.id}`}
      className={cn(
        'rounded-lg border bg-surface-card p-3',
        hasError ? 'border-destructive/30 ring-1 ring-destructive/20' : hasWarning ? 'border-warning/40 ring-1 ring-warning/20' : 'border-surface-border'
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" type="button" onClick={onToggle} className="size-7 p-0" aria-label={isCollapsed ? 'Expandir' : 'Colapsar'}>
            {isCollapsed ? <ChevronRight className="size-4" /> : <ChevronDown className="size-4" />}
          </Button>
          <span className="text-xs font-medium uppercase tracking-wide text-text-muted">Pregunta</span>
          {isCollapsed && <span className="text-xs text-text-muted">· {node.buttons.length} respuestas</span>}
        </div>
        <Button variant="ghost" size="sm" type="button" onClick={onRemove} className="text-text-muted hover:text-destructive" aria-label="Eliminar pregunta">
          <Trash2 className="size-3.5" />
        </Button>
      </div>

      {!isCollapsed && (
        <div className="mt-2 space-y-2" onClick={(e) => e.stopPropagation()}>
          <Textarea
            value={node.body}
            onChange={(e) => onUpdate(setNodeBody(node, e.target.value))}
            rows={2}
            placeholder="Escribe la pregunta que verá el lead…"
            className="resize-none"
          />
          <div className="space-y-1.5">
            {node.buttons.map((btn) => (
              <div key={btn.id} className="flex items-center gap-2">
                <Input
                  value={btn.title}
                  onChange={(e) => onUpdate(setButtonTitle(node, btn.id, e.target.value))}
                  className="h-8 flex-1"
                  maxLength={20}
                  placeholder="Texto del botón (máx 20)"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  aria-label="Eliminar respuesta"
                  onClick={() => onUpdate(removeButton(node, btn.id))}
                  className="text-text-muted hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              type="button"
              disabled={node.buttons.length >= MAX_BUTTONS}
              onClick={() => onUpdate(addButton(node, { title: `Opción ${node.buttons.length + 1}` }))}
              className="gap-1.5"
            >
              <Plus className="size-3.5" /> Respuesta
            </Button>
            {node.buttons.length >= MAX_BUTTONS && (
              <span className="text-xs text-text-muted">WhatsApp permite máximo 3 botones</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function ListCard({ node, hasError, hasWarning, isCollapsed, onToggle, onUpdate, onRemove }: {
  node: ListMessageNode
  hasError: boolean
  hasWarning: boolean
  isCollapsed: boolean
  onToggle: () => void
  onUpdate: (patch: FlowNode) => void
  onRemove: () => void
}) {
  return (
    <div
      data-testid={`card-${node.id}`}
      className={cn(
        'rounded-lg border bg-surface-card p-3',
        hasError ? 'border-destructive/30 ring-1 ring-destructive/20' : hasWarning ? 'border-warning/40 ring-1 ring-warning/20' : 'border-surface-border'
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" type="button" onClick={onToggle} className="size-7 p-0" aria-label={isCollapsed ? 'Expandir' : 'Colapsar'}>
            {isCollapsed ? <ChevronRight className="size-4" /> : <ChevronDown className="size-4" />}
          </Button>
          <span className="text-xs font-medium uppercase tracking-wide text-text-muted">Lista</span>
          {isCollapsed && <span className="text-xs text-text-muted">· {node.rows.length} opciones</span>}
        </div>
        <Button variant="ghost" size="sm" type="button" onClick={onRemove} className="text-text-muted hover:text-destructive" aria-label="Eliminar lista">
          <Trash2 className="size-3.5" />
        </Button>
      </div>

      {!isCollapsed && (
        <div className="mt-2 space-y-2" onClick={(e) => e.stopPropagation()}>
          <Textarea
            value={node.body}
            onChange={(e) => onUpdate(setNodeBody(node, e.target.value))}
            rows={2}
            placeholder="Escribe la pregunta que verá el lead…"
            className="resize-none"
          />
          <Input
            value={node.buttonText}
            onChange={(e) => onUpdate(setListButtonText(node, e.target.value))}
            maxLength={20}
            placeholder="Ver opciones"
            className="h-8"
          />
          <Input
            value={node.header ?? ''}
            onChange={(e) => onUpdate(setListHeader(node, e.target.value))}
            maxLength={60}
            placeholder="Título (opcional)"
            className="h-8"
          />
          <Input
            value={node.footer ?? ''}
            onChange={(e) => onUpdate(setListFooter(node, e.target.value))}
            maxLength={60}
            placeholder="Pie (opcional)"
            className="h-8"
          />
          <div className="space-y-1.5">
            {node.rows.map((row) => (
              <div key={row.id} className="space-y-1">
                <div className="flex items-center gap-2">
                  <Input
                    value={row.title}
                    onChange={(e) => onUpdate(setRowTitle(node, row.id, e.target.value))}
                    maxLength={24}
                    placeholder="Título"
                    className="h-8 flex-1"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-label="Eliminar opción"
                    onClick={() => onUpdate(removeListRow(node, row.id))}
                    className="text-text-muted hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
                <Input
                  value={row.description ?? ''}
                  onChange={(e) => onUpdate(setRowDescription(node, row.id, e.target.value))}
                  maxLength={72}
                  placeholder="Descripción (opcional)"
                  className="h-8"
                />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              type="button"
              disabled={node.rows.length >= MAX_LIST_ROWS}
              onClick={() => onUpdate(addListRow(node, { title: `Opción ${node.rows.length + 1}` }))}
              className="gap-1.5"
            >
              <Plus className="size-3.5" /> Agregar opción
            </Button>
            <span className="text-xs text-text-muted">{node.rows.length}/10</span>
          </div>
        </div>
      )}
    </div>
  )
}

function labelFor(n: FlowNode, id: string): string {
  const body = 'body' in n ? n.body : ''
  const prefix = n.type === 'text_message' ? 'Cierre' : n.type === 'text_input' ? 'Abierta' : n.type === 'list_message' ? 'Lista' : n.type === 'free_text' ? 'Captura' : 'Pregunta'
  return `${prefix}: ${body?.slice(0, 30) || id}`
}

function ClosingCard({ node, hasError, hasWarning, hasAssignment, inheritedFrom, onUpdate, onRemove }: {
  node: Extract<FlowNode, { type: 'text_message' }>
  hasError: boolean
  hasWarning: boolean
  hasAssignment: boolean
  inheritedFrom?: string
  onUpdate: (patch: FlowNode) => void
  onRemove: () => void
}) {
  return (
    <div data-testid={`card-${node.id}`} className={cn('rounded-lg border border-l-2 border-l-brand-primary/30 bg-surface-card p-3', hasError ? 'border-destructive/30 ring-1 ring-destructive/20' : hasWarning ? 'border-warning/40 ring-1 ring-warning/20' : 'border-surface-border')}>
      <div className="flex items-center justify-between">
        <Badge variant="outline" className="text-text-muted">Cierre</Badge>
        <Button variant="ghost" size="sm" type="button" onClick={onRemove} className="text-text-muted hover:text-destructive" aria-label="Eliminar cierre">
          <Trash2 className="size-3.5" />
        </Button>
      </div>
      <div className="mt-2" onClick={(e) => e.stopPropagation()}>
        <Textarea
          value={node.body}
          onChange={(e) => onUpdate(setNodeBody(node, e.target.value))}
          rows={2}
          placeholder="Mensaje de cierre (ej. ¡Gracias! Te contactaremos.)"
          className="resize-none"
        />
      </div>
      <div className="mt-2">
        <SimpleAssignmentBox
          value={node.assignment}
          onChange={(a) => onUpdate(setTextMessageAssignment(node, a))}
          readOnly={hasAssignment}
          inheritedFrom={inheritedFrom}
        />
      </div>
    </div>
  )
}