// Espejo del validador del backend (feedback en vivo en el editor).
import type {
  InteractiveButtonsNode,
  TextMessageNode,
} from './flowModel'

export type { FlowDefinition, FlowNode, InteractiveButtonsNode, TextMessageNode } from './flowModel'
export type ValidationIssue = { field: string; code: string; message: string }

const MAX_BUTTONS = 3

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function issue(field: string, code: string, message: string): ValidationIssue {
  return { field, code, message }
}

export function validateFlowDefinition(flow: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const nodes = (flow as { nodes?: unknown } | null)?.nodes
  if (!isPlainObject(nodes)) {
    issues.push(issue('nodes', 'NODES_NOT_OBJECT', 'flowDefinition.nodes debe ser un objeto.'))
    return issues
  }

  const nodeIds = new Set(Object.keys(nodes))

  const entryNodeIdRaw = (flow as { entryNodeId?: unknown } | null)?.entryNodeId
  if (entryNodeIdRaw !== undefined) {
    const target = nodes[entryNodeIdRaw as string] as { type?: string } | undefined
    if (!target || target.type !== 'interactive_buttons') {
      issues.push(issue('flow.entryNodeId', 'ENTRY_NODE_INVALID', 'entryNodeId no apunta a un nodo interactive_buttons existente.'))
    }
  }

  for (const [key, raw] of Object.entries(nodes) as [string, unknown][]) {
    const base = `flow.nodes.${key}`
    const node = raw as { id?: unknown; type?: unknown }
    if (!isPlainObject(node)) continue
    if (node.id !== key) {
      issues.push(issue(`${base}.id`, 'ID_MISMATCH', `El id ("${String(node.id)}") no coincide con su clave ("${key}").`))
    }
    if (node.type === 'interactive_buttons') {
      const n = node as unknown as InteractiveButtonsNode
      const buttons = n.buttons
      if (!Array.isArray(buttons) || buttons.length === 0) {
        issues.push(issue(`${base}.buttons`, 'BUTTONS_EMPTY', 'La pregunta debe tener al menos 1 botón.'))
        continue
      }
      if (buttons.length > MAX_BUTTONS) {
        issues.push(issue(`${base}.buttons`, 'BUTTONS_TOO_MANY', `Máximo ${MAX_BUTTONS} botones.`))
      }
      const seen = new Set<string>()
      const transitions = n.transitions ?? {}
      for (const btn of buttons) {
        if (typeof btn.title !== 'string' || btn.title.trim() === '') {
          issues.push(issue(`${base}.buttons`, 'BUTTON_TITLE_EMPTY', 'Todo botón debe tener título no vacío.'))
        }
        if (seen.has(btn.id)) {
          issues.push(issue(`${base}.buttons`, 'BUTTON_ID_DUPLICATE', `Botón "${btn.id}" repetido.`))
        }
        seen.add(btn.id)
        const target = transitions[btn.id]
        if (target === undefined || target === '') {
          issues.push(issue(`${base}.transitions.${btn.id}`, 'BRANCH_NOT_TERMINATED', `El botón "${btn.id}" no conduce a un cierre.`))
        } else if (!nodeIds.has(target)) {
          issues.push(issue(`${base}.transitions.${btn.id}`, 'NODE_REF_NOT_FOUND', `La transición apunta a un nodo inexistente ("${target}").`))
        }
      }
      if (n.onFreeText !== undefined && n.onFreeText !== 'reprompt') {
        issues.push(issue(`${base}.onFreeText`, 'ON_FREE_TEXT_UNSUPPORTED', `onFreeText "${String(n.onFreeText)}" no soportado.`))
      }
    } else if (node.type === 'text_message') {
      const n = node as unknown as TextMessageNode
      if (n.nextNodeId !== undefined && n.nextNodeId !== '' && !nodeIds.has(n.nextNodeId)) {
        issues.push(issue(`${base}.nextNodeId`, 'NODE_REF_NOT_FOUND', `nextNodeId apunta a nodo inexistente ("${n.nextNodeId}").`))
      }
    }
  }

  const entry = resolveEntry(nodes, entryNodeIdRaw as string | undefined)
  if (!entry) {
    issues.push(issue('flow.nodes', 'ENTRY_NODE_MISSING', 'Debe existir al menos un nodo interactive_buttons.'))
  } else {
    detectCycles(nodes as Record<string, unknown>, entry, issues)
  }
  return issues
}

/** Resuelve la entrada: entryNodeId (válido) → 'welcome' (interactive) → primer interactive. */
function resolveEntry(nodes: Record<string, unknown>, entryNodeId?: string): string | null {
  if (entryNodeId) {
    const n = nodes[entryNodeId] as { type?: string } | undefined
    if (n && n.type === 'interactive_buttons') return entryNodeId
  }
  const welcome = nodes['welcome'] as { type?: string } | undefined
  if (welcome && welcome.type === 'interactive_buttons') return 'welcome'
  const first = (Object.values(nodes) as { id?: string; type?: string }[]).find(
    (n) => isPlainObject(n) && n.type === 'interactive_buttons'
  )
  return first?.id ?? null
}

function detectCycles(nodes: Record<string, unknown>, entryId: string, issues: ValidationIssue[]): void {
  const WHITE = 0, GRAY = 1, BLACK = 2
  const color = new Map<string, number>()
  const dfs = (id: string): boolean => {
    const node = nodes[id] as { type?: string; buttons?: { id: string }[]; transitions?: Record<string, string>; nextNodeId?: string } | undefined
    if (!node || !isPlainObject(node)) return false
    const c = color.get(id) ?? WHITE
    if (c === GRAY) { issues.push(issue(`flow.nodes.${id}`, 'CYCLE', `Ciclo que incluye "${id}".`)); return true }
    if (c === BLACK) return false
    color.set(id, GRAY)
    let cycle = false
    if (node.type === 'interactive_buttons') {
      for (const btn of node.buttons ?? []) {
        const t = node.transitions?.[btn.id]
        if (t && nodes[t] && dfs(t)) { cycle = true; break }
      }
    } else if (node.type === 'text_message') {
      if (node.nextNodeId && nodes[node.nextNodeId] && dfs(node.nextNodeId)) cycle = true
    }
    color.set(id, BLACK)
    return cycle
  }
  dfs(entryId)
}

export function validateEntryMessage(entryMessage: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (typeof entryMessage !== 'string' || entryMessage.trim() === '') {
    issues.push(issue('entryMessage', 'ENTRY_MESSAGE_EMPTY', 'El mensaje de entrada no puede estar vacío.'))
    return issues
  }
  if (!entryMessage.includes('{{folio}}')) {
    issues.push(issue('entryMessage', 'ENTRY_MESSAGE_NO_FOLIO', 'El mensaje de entrada debe contener {{folio}}.'))
  }
  return issues
}