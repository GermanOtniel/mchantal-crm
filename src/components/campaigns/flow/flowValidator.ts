// Espejo del validador del backend (feedback en vivo en el editor).
import { validateAssignmentDirective } from '@/lib/matcher/assignment-validator'
import type {
  InteractiveButtonsNode,
  ListMessageNode,
  TextMessageNode,
  TextInputNode,
  FreeTextNode,
} from './flowModel'

export type { FlowDefinition, FlowNode, InteractiveButtonsNode, ListMessageNode, TextMessageNode, TextInputNode } from './flowModel'
export type ValidationIssue = { field: string; code: string; message: string; severity?: 'error' | 'warning' }

const MAX_BUTTONS = 3

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function issue(field: string, code: string, message: string, severity: 'error' | 'warning' = 'error'): ValidationIssue {
  return { field, code, message, severity }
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
    if (!target || (target.type !== 'interactive_buttons' && target.type !== 'list_message')) {
      issues.push(issue('flow.entryNodeId', 'ENTRY_NODE_INVALID', 'entryNodeId no apunta a un nodo interactive_buttons o list_message existente.'))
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
      if (n.assignment) {
        if (validateAssignmentDirective(n.assignment).length > 0) {
          issues.push(issue(`${base}.assignment`, 'ASSIGNMENT_INVALID', 'La directiva de asignación es inválida.'))
        }
      }
    } else if (node.type === 'text_input') {
      validateTextInput(base, node as unknown as TextInputNode, nodeIds, issues)
    } else if (node.type === 'free_text') {
      validateFreeText(base, node as unknown as FreeTextNode, nodeIds, issues)
    } else if (node.type === 'list_message') {
      validateListMessage(base, node as unknown as ListMessageNode, nodeIds, issues)
    }
  }

  const entry = resolveEntry(nodes, entryNodeIdRaw as string | undefined)
  if (!entry) {
    issues.push(issue('flow.nodes', 'ENTRY_NODE_MISSING', 'Debe existir al menos un nodo interactive_buttons.'))
  } else {
    detectCycles(nodes as Record<string, unknown>, entry, issues)
    detectAssignmentWarnings(nodes as Record<string, unknown>, entry, issues)
  }
  validateStoreAsKeys(nodes as Record<string, unknown>, nodeIds, issues)
  return issues
}

/** Formato válido para `answers[...]`: debe poder interpolarse en `{{answers.clave}}` (regex \w). */
const STOREAS_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/

/**
 * Valida las claves `storeAs` de los nodos de texto:
 * - formato inválido (acentos, espacios, guiones) → error: `{{answers.x}}` nunca interpola.
 * - clave repetida entre nodos → warning: las respuestas se pisan entre sí.
 * - clave igual a un id de nodo → warning: los botones/listas ya guardan en `answers[<id de nodo>]`.
 */
function validateStoreAsKeys(
  nodes: Record<string, unknown>,
  nodeIds: Set<string>,
  issues: ValidationIssue[]
): void {
  const seen = new Map<string, string>()
  for (const [key, raw] of Object.entries(nodes)) {
    if (!isPlainObject(raw)) continue
    const node = raw as { type?: unknown; storeAs?: unknown }
    if (node.type !== 'text_input' && node.type !== 'free_text') continue
    if (typeof node.storeAs !== 'string' || node.storeAs.trim() === '') continue
    const storeAs = node.storeAs
    const base = `flow.nodes.${key}.storeAs`

    if (!STOREAS_PATTERN.test(storeAs)) {
      issues.push(
        issue(
          base,
          'STOREAS_INVALID_FORMAT',
          `"${storeAs}" no sirve como clave: usa solo letras, números y guion bajo (ej. "estado"), porque se interpola como {{answers.${storeAs}}}.`
        )
      )
      continue
    }
    const previous = seen.get(storeAs)
    if (previous !== undefined) {
      issues.push(
        issue(
          base,
          'STOREAS_DUPLICATE',
          `"${storeAs}" ya lo usa el nodo "${previous}": las respuestas se sobrescriben entre sí. Usa una clave por dato.`,
          'warning'
        )
      )
      continue
    }
    seen.set(storeAs, key)
    if (nodeIds.has(storeAs)) {
      issues.push(
        issue(
          base,
          'STOREAS_NODE_ID_COLLISION',
          `"${storeAs}" es también el id de un nodo, que guarda su elección en answers.${storeAs}. Renombra la clave.`,
          'warning'
        )
      )
    }
  }
}

/** Resuelve la entrada: entryNodeId (válido) → 'welcome' (interactive/list) → primer interactive/list. */
function resolveEntry(nodes: Record<string, unknown>, entryNodeId?: string): string | null {
  if (entryNodeId) {
    const n = nodes[entryNodeId] as { type?: string } | undefined
    if (n && (n.type === 'interactive_buttons' || n.type === 'list_message')) return entryNodeId
  }
  const welcome = nodes['welcome'] as { type?: string } | undefined
  if (welcome && (welcome.type === 'interactive_buttons' || welcome.type === 'list_message')) return 'welcome'
  const first = (Object.values(nodes) as { id?: string; type?: string }[]).find(
    (n) => isPlainObject(n) && (n.type === 'interactive_buttons' || n.type === 'list_message')
  )
  return first?.id ?? null
}

function validateTextInput(
  base: string,
  node: TextInputNode,
  nodeIds: Set<string>,
  issues: ValidationIssue[]
): void {
  if (typeof node.body !== 'string' || node.body.trim() === '') {
    issues.push(issue(`${base}.body`, 'TEXT_INPUT_BODY_EMPTY', 'El prompt de text_input no puede estar vacío.'))
  }
  if (typeof node.storeAs !== 'string' || node.storeAs.trim() === '') {
    issues.push(issue(`${base}.storeAs`, 'TEXT_INPUT_STOREAS_EMPTY', 'storeAs no puede estar vacío.'))
  }
  if (!node.matcher || typeof node.matcher.dictionaryId !== 'string' || node.matcher.dictionaryId.trim() === '') {
    issues.push(issue(`${base}.matcher`, 'TEXT_INPUT_DICTIONARY_MISSING', 'matcher.dictionaryId es obligatorio.'))
  }
  for (const [catId, target] of Object.entries(node.transitions ?? {})) {
    if (!target || !nodeIds.has(target)) {
      issues.push(issue(`${base}.transitions.${catId}`, 'NODE_REF_NOT_FOUND', `La transición de la categoría "${catId}" apunta a un nodo inexistente ("${target}").`))
    }
  }
  const fallback = node.fallback
  if (typeof fallback === 'object' && fallback !== null) {
    if (!fallback.transition || !nodeIds.has(fallback.transition)) {
      issues.push(issue(`${base}.fallback.transition`, 'NODE_REF_NOT_FOUND', `fallback.transition apunta a un nodo inexistente ("${String(fallback.transition)}").`))
    }
  }
  if (node.defaultTransition !== undefined && node.defaultTransition !== '' && !nodeIds.has(node.defaultTransition)) {
    issues.push(issue(`${base}.defaultTransition`, 'NODE_REF_NOT_FOUND', `defaultTransition apunta a un nodo inexistente ("${node.defaultTransition}").`))
  }
  if (node.assignment) {
    if (validateAssignmentDirective(node.assignment).length > 0) {
      issues.push(issue(`${base}.assignment`, 'ASSIGNMENT_INVALID', 'La directiva de asignación es inválida.'))
    }
  }
  if (node.assignmentOverrides) {
    for (const [catId, directive] of Object.entries(node.assignmentOverrides)) {
      if (validateAssignmentDirective(directive).length > 0) {
        issues.push(issue(`${base}.assignmentOverrides.${catId}`, 'ASSIGNMENT_INVALID', `El override de asignación para "${catId}" es inválido.`))
      }
    }
  }
}

function validateFreeText(
  base: string,
  node: FreeTextNode,
  nodeIds: Set<string>,
  issues: ValidationIssue[]
): void {
  if (typeof node.body !== 'string' || node.body.trim() === '') {
    issues.push(issue(`${base}.body`, 'FREE_TEXT_BODY_EMPTY', 'El prompt de free_text no puede estar vacío.'))
  }
  if (typeof node.storeAs !== 'string' || node.storeAs.trim() === '') {
    issues.push(issue(`${base}.storeAs`, 'FREE_TEXT_STOREAS_EMPTY', 'storeAs no puede estar vacío.'))
  }
  const next = node.nextNodeId
  if (next !== undefined && next !== '' && !nodeIds.has(next)) {
    issues.push(issue(`${base}.nextNodeId`, 'NODE_REF_NOT_FOUND', `nextNodeId apunta a un nodo inexistente ("${next}").`))
  }
  if (node.assignment) {
    if (validateAssignmentDirective(node.assignment).length > 0) {
      issues.push(issue(`${base}.assignment`, 'ASSIGNMENT_INVALID', 'La directiva de asignación es inválida.'))
    }
  }
}

const MAX_LIST_ROWS = 10

function validateListMessage(
  base: string,
  node: ListMessageNode,
  nodeIds: Set<string>,
  issues: ValidationIssue[]
): void {
  if (typeof node.body !== 'string' || node.body.trim() === '') {
    issues.push(issue(`${base}.body`, 'LIST_BODY_EMPTY', 'El body de la lista no puede estar vacío.'))
  } else if (node.body.length > 1024) {
    issues.push(issue(`${base}.body`, 'LIST_BODY_TOO_LONG', 'El body excede 1024 caracteres.'))
  }
  if (typeof node.buttonText !== 'string' || node.buttonText.trim() === '') {
    issues.push(issue(`${base}.buttonText`, 'LIST_BUTTON_TEXT_EMPTY', 'buttonText no puede estar vacío.'))
  } else if (node.buttonText.length > 20) {
    issues.push(issue(`${base}.buttonText`, 'LIST_BUTTON_TEXT_TOO_LONG', 'buttonText excede 20 caracteres.'))
  }
  if (node.header && node.header.length > 60) {
    issues.push(issue(`${base}.header`, 'LIST_HEADER_TOO_LONG', 'header excede 60 caracteres.'))
  }
  if (node.footer && node.footer.length > 60) {
    issues.push(issue(`${base}.footer`, 'LIST_FOOTER_TOO_LONG', 'footer excede 60 caracteres.'))
  }
  const rows = node.rows
  if (!Array.isArray(rows) || rows.length === 0) {
    issues.push(issue(`${base}.rows`, 'LIST_ROWS_EMPTY', 'La lista debe tener al menos 1 opción.'))
    return
  }
  if (rows.length > MAX_LIST_ROWS) {
    issues.push(issue(`${base}.rows`, 'LIST_ROWS_TOO_MANY', `La lista tiene ${rows.length} opciones; el máximo es 10.`))
  }
  const seen = new Set<string>()
  const transitions = node.transitions ?? {}
  for (const row of rows) {
    if (seen.has(row.id)) {
      issues.push(issue(`${base}.rows`, 'LIST_ROW_ID_DUPLICATE', `El id de opción "${row.id}" está repetido.`))
    }
    seen.add(row.id)
    if (typeof row.title !== 'string' || row.title.trim() === '') {
      issues.push(issue(`${base}.rows`, 'LIST_ROW_TITLE_EMPTY', 'Toda opción debe tener un título no vacío.'))
    } else if (row.title.length > 24) {
      issues.push(issue(`${base}.rows`, 'LIST_ROW_TITLE_TOO_LONG', 'El título de la opción excede 24 caracteres.'))
    }
    if (row.description && row.description.length > 72) {
      issues.push(issue(`${base}.rows`, 'LIST_ROW_DESCRIPTION_TOO_LONG', 'La descripción de la opción excede 72 caracteres.'))
    }
    const target = transitions[row.id]
    if (target === undefined || target === '') {
      issues.push(issue(`${base}.transitions.${row.id}`, 'BRANCH_NOT_TERMINATED', `La opción "${row.id}" no conduce a un cierre.`))
    } else if (!nodeIds.has(target)) {
      issues.push(issue(`${base}.transitions.${row.id}`, 'NODE_REF_NOT_FOUND', `La transición apunta a un nodo inexistente ("${target}").`))
    }
  }
  if (node.onFreeText !== undefined && node.onFreeText !== 'reprompt') {
    issues.push(issue(`${base}.onFreeText`, 'ON_FREE_TEXT_UNSUPPORTED', `onFreeText "${String(node.onFreeText)}" no soportado.`))
  }
}

function detectCycles(nodes: Record<string, unknown>, entryId: string, issues: ValidationIssue[]): void {
  const WHITE = 0, GRAY = 1, BLACK = 2
  const color = new Map<string, number>()
  const dfs = (id: string): boolean => {
    const node = nodes[id] as { type?: string; buttons?: { id: string }[]; rows?: { id: string }[]; transitions?: Record<string, string>; nextNodeId?: string; fallback?: { transition: string } | string; defaultTransition?: string } | undefined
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
    } else if (node.type === 'list_message') {
      for (const row of node.rows ?? []) {
        const t = node.transitions?.[row.id]
        if (t && nodes[t] && dfs(t)) { cycle = true; break }
      }
    } else if (node.type === 'text_message') {
      if (node.nextNodeId && nodes[node.nextNodeId] && dfs(node.nextNodeId)) cycle = true
    } else if (node.type === 'free_text') {
      if (node.nextNodeId && nodes[node.nextNodeId] && dfs(node.nextNodeId)) cycle = true
    } else if (node.type === 'text_input') {
      for (const t of Object.values(node.transitions ?? {})) {
        if (t && nodes[t] && dfs(t)) { cycle = true; break }
      }
      if (!cycle && typeof node.fallback === 'object' && node.fallback !== null && nodes[node.fallback.transition] && dfs(node.fallback.transition)) cycle = true
      if (!cycle && node.defaultTransition && nodes[node.defaultTransition] && dfs(node.defaultTransition)) cycle = true
    }
    color.set(id, BLACK)
    return cycle
  }
  dfs(entryId)
}

type WarnNode = {
  type?: string
  assignment?: unknown
  nextNodeId?: string
  buttons?: { id: string }[]
  rows?: { id: string }[]
  transitions?: Record<string, string>
  defaultTransition?: string
  fallback?: 'reprompt' | { transition: string }
}

/** DFS top-down llevando hasAssignment; emite ASSIGNMENT_REDUNDANT y BRANCH_WITHOUT_ASSIGNMENT (warnings). */
function detectAssignmentWarnings(nodes: Record<string, unknown>, entryId: string, issues: ValidationIssue[]): void {
  const visited = new Set<string>()
  const dfs = (id: string, hasAssignment: boolean): void => {
    const key = `${id}:${hasAssignment}`
    if (visited.has(key)) return
    visited.add(key)
    const node = nodes[id] as WarnNode | undefined
    if (!node || !isPlainObject(node)) return
    let selfAssigns = false
    if (node.type === 'text_message' || node.type === 'free_text' || node.type === 'text_input') {
      selfAssigns = !!node.assignment
    }
    if (selfAssigns && hasAssignment) {
      issues.push(issue(`flow.nodes.${id}`, 'ASSIGNMENT_REDUNDANT', 'La directiva de asignación se redefine en una rama que ya la hereda.', 'warning'))
    }
    const childHas = hasAssignment || selfAssigns
    let isTerminal = false
    if (node.type === 'text_message' || node.type === 'free_text') {
      isTerminal = !node.nextNodeId
    } else if (node.type === 'text_input') {
      const fb = node.fallback
      isTerminal = !node.defaultTransition && !(typeof fb === 'object' && fb !== null && !!fb.transition)
    }
    if (isTerminal && !childHas) {
      issues.push(issue(`flow.nodes.${id}`, 'BRANCH_WITHOUT_ASSIGNMENT', 'La rama termina sin una directiva de asignación.', 'warning'))
    }
    if (node.type === 'interactive_buttons') {
      for (const t of Object.values(node.transitions ?? {})) {
        if (t && nodes[t]) dfs(t, childHas)
      }
    } else if (node.type === 'list_message') {
      for (const t of Object.values(node.transitions ?? {})) {
        if (t && nodes[t]) dfs(t, childHas)
      }
    } else if (node.type === 'text_message' || node.type === 'free_text') {
      if (node.nextNodeId && nodes[node.nextNodeId]) dfs(node.nextNodeId, childHas)
    } else if (node.type === 'text_input') {
      for (const t of Object.values(node.transitions ?? {})) {
        if (t && nodes[t]) dfs(t, childHas)
      }
      if (node.defaultTransition && nodes[node.defaultTransition]) dfs(node.defaultTransition, childHas)
      const fb = node.fallback
      if (typeof fb === 'object' && fb !== null && fb.transition && nodes[fb.transition]) dfs(fb.transition, childHas)
    }
  }
  dfs(entryId, false)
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