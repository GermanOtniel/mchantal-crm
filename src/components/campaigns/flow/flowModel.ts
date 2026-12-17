// Modelo de nodos del flujo conversacional (interactive_buttons + text_message + text_input).
import type { AssignmentDirective } from '@/lib/matcher/types'

export type InteractiveButtonsNode = {
  id: string
  type: 'interactive_buttons'
  body: string
  buttons: { id: string; title: string }[]
  transitions: Record<string, string>
  onFreeText?: 'reprompt'
}

export type TextMessageNode = {
  id: string
  type: 'text_message'
  body: string
  nextNodeId?: string
  assignment?: AssignmentDirective
}

export type TextInputNode = {
  id: string
  type: 'text_input'
  body: string
  storeAs: string
  matcher: { dictionaryId: string }
  transitions: Record<string, string> // categoryId → nodeId (overrides)
  defaultTransition?: string // destino general para cualquier categoría detectada
  fallback?: 'reprompt' | { transition: string }
  assignment?: AssignmentDirective // default para todas las categorías
  assignmentOverrides?: Record<string, AssignmentDirective> // categoryId → directiva (excepciones)
}

export type FreeTextNode = {
  id: string
  type: 'free_text'
  body: string
  storeAs: string
  nextNodeId?: string
  assignment?: AssignmentDirective
}

export type ListMessageNode = {
  id: string
  type: 'list_message'
  body: string
  buttonText: string
  header?: string
  footer?: string
  rows: { id: string; title: string; description?: string }[]
  transitions: Record<string, string>
  onFreeText?: 'reprompt'
}

export type FlowNode = InteractiveButtonsNode | ListMessageNode | TextMessageNode | TextInputNode | FreeTextNode

export type FlowDefinition = { nodes: Record<string, FlowNode>; entryNodeId?: string }

export type { AssignmentDirective } from '@/lib/matcher/types'

/** Máximo de botones por pregunta (límite de WhatsApp). */
export const MAX_BUTTONS = 3

/** Máximo de opciones (rows) en un list_message (límite de WhatsApp). */
export const MAX_LIST_ROWS = 10

/** Genera un id único respecto a las claves existentes (base + sufijo numérico si colisiona). */
export function generateId(existing: Record<string, unknown>, base: string): string {
  let candidate = base
  let i = 1
  while (existing[candidate]) {
    candidate = `${base}${i++}`
  }
  return candidate
}

/** Palabras de relleno que no aportan al nombre de la respuesta guardada. */
const STOREAS_STOPWORDS = new Set([
  'por', 'favor', 'escribe', 'escribenos', 'escribeme', 'indica', 'indicanos', 'dime', 'dinos',
  'senala', 'selecciona', 'elige', 'ahora', 'en', 'el', 'la', 'los', 'las', 'lo', 'un', 'una',
  'unos', 'unas', 'de', 'del', 'al', 'a', 'y', 'o', 'que', 'cual', 'como', 'nos', 'te', 'tu',
  'tus', 'su', 'sus', 'me', 'mi', 'mis', 'se', 'es', 'eres', 'mas', 'mucho', 'poco', 'mismo',
  'misma', 'mensaje', 'puedes', 'podrias', 'favor',
])

/** Longitud máxima del nombre derivado; el límite real no existe, pero mantiene `{{answers.x}}` legible. */
const STOREAS_MAX_LEN = 20

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/**
 * Deriva el nombre con el que se guarda la respuesta en `answers[...]` a partir del texto
 * de la pregunta: primeras dos palabras significativas, sin acentos ni signos.
 * Fallback: `respuesta`. Debe cumplir /^[a-z_][a-z0-9_]*$/ para que `{{answers.x}}` interpole.
 */
export function storeAsFromBody(body: string): string {
  const words = stripAccents(String(body ?? '').toLowerCase())
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w !== '' && /[a-z]/.test(w) && !/^[0-9]/.test(w) && !STOREAS_STOPWORDS.has(w))
  const base = words.slice(0, 2).join('_').slice(0, STOREAS_MAX_LEN).replace(/_+$/, '')
  return base || 'respuesta'
}

/**
 * Devuelve un `storeAs` único para el flujo. Considera también los **ids de nodo**, porque
 * los interactive_buttons y list_message guardan su elección en `answers[<id de nodo>]`.
 */
export function uniqueStoreAs(nodes: Record<string, unknown>, body: string): string {
  const taken = new Set<string>(Object.keys(nodes ?? {}))
  for (const node of Object.values(nodes ?? {}) as { storeAs?: unknown }[]) {
    if (node && typeof node.storeAs === 'string' && node.storeAs !== '') taken.add(node.storeAs)
  }
  const base = storeAsFromBody(body)
  let candidate = base
  let i = 2
  while (taken.has(candidate)) candidate = `${base}_${i++}`
  return candidate
}

export function newInteractiveNode(id: string, body = ''): InteractiveButtonsNode {
  return {
    id,
    type: 'interactive_buttons',
    body,
    buttons: [{ id: 'b1', title: 'Opción 1' }],
    transitions: { b1: '' },
    onFreeText: 'reprompt',
  }
}

export function newTextNode(id: string, body = ''): TextMessageNode {
  return { id, type: 'text_message', body }
}

export function newTextInputNode(id: string, body = '', nodes: Record<string, FlowNode> = {}): TextInputNode {
  return {
    id,
    type: 'text_input',
    body,
    storeAs: uniqueStoreAs(nodes, body),
    matcher: { dictionaryId: '' },
    transitions: {},
    fallback: 'reprompt',
  }
}

export function newFreeTextNode(id: string, body = '', nodes: Record<string, FlowNode> = {}): FreeTextNode {
  return { id, type: 'free_text', body, storeAs: uniqueStoreAs(nodes, body) }
}

export function newListMessageNode(id: string, body = ''): ListMessageNode {
  return {
    id,
    type: 'list_message',
    body,
    buttonText: 'Ver opciones',
    rows: [{ id: 'r1', title: 'Opción 1' }],
    transitions: { r1: '' },
    onFreeText: 'reprompt',
  }
}

export function setFreeTextBody<T extends FreeTextNode>(node: T, body: string): T {
  return { ...node, body }
}

export function setFreeTextStoreAs<T extends FreeTextNode>(node: T, storeAs: string): T {
  return { ...node, storeAs }
}

export function setFreeTextNext<T extends FreeTextNode>(node: T, nextNodeId: string): T {
  return { ...node, nextNodeId: nextNodeId || undefined }
}

export function setTextMessageAssignment(node: TextMessageNode, a: AssignmentDirective | undefined): TextMessageNode {
  return { ...node, assignment: a }
}

export function setFreeTextAssignment(node: FreeTextNode, a: AssignmentDirective | undefined): FreeTextNode {
  return { ...node, assignment: a }
}

/** Añade un botón (respeta MAX_BUTTONS). Mantiene transitions sincronizadas. */
export function addButton(
  node: InteractiveButtonsNode,
  opts: { title: string; id?: string }
): InteractiveButtonsNode {
  if (node.buttons.length >= MAX_BUTTONS) return node
  const used = new Set(node.buttons.map((b) => b.id))
  let btnId = opts.id ?? `b${node.buttons.length + 1}`
  let n = node.buttons.length + 1
  while (used.has(btnId)) btnId = `b${n++}`
  return {
    ...node,
    buttons: [...node.buttons, { id: btnId, title: opts.title }],
    transitions: { ...node.transitions, [btnId]: '' },
  }
}

export function removeButton(
  node: InteractiveButtonsNode,
  buttonId: string
): InteractiveButtonsNode {
  const transitions = { ...node.transitions }
  delete transitions[buttonId]
  return {
    ...node,
    buttons: node.buttons.filter((b) => b.id !== buttonId),
    transitions,
  }
}

export function setButtonTitle(
  node: InteractiveButtonsNode,
  buttonId: string,
  title: string
): InteractiveButtonsNode {
  return {
    ...node,
    buttons: node.buttons.map((b) => (b.id === buttonId ? { ...b, title } : b)),
  }
}

export function setTransition(
  node: InteractiveButtonsNode,
  buttonId: string,
  targetNodeId: string
): InteractiveButtonsNode {
  return { ...node, transitions: { ...node.transitions, [buttonId]: targetNodeId } }
}

// ── Helpers para list_message rows ──

/** Añade una row (respeta MAX_LIST_ROWS). Mantiene transitions sincronizadas. */
export function addListRow(
  node: ListMessageNode,
  opts: { title: string; id?: string }
): ListMessageNode {
  if (node.rows.length >= MAX_LIST_ROWS) return node
  const used = new Set(node.rows.map((r) => r.id))
  let rowId = opts.id ?? `r${node.rows.length + 1}`
  let n = node.rows.length + 1
  while (used.has(rowId)) rowId = `r${n++}`
  return {
    ...node,
    rows: [...node.rows, { id: rowId, title: opts.title }],
    transitions: { ...node.transitions, [rowId]: '' },
  }
}

export function removeListRow(node: ListMessageNode, rowId: string): ListMessageNode {
  const transitions = { ...node.transitions }
  delete transitions[rowId]
  return {
    ...node,
    rows: node.rows.filter((r) => r.id !== rowId),
    transitions,
  }
}

export function setRowTitle(node: ListMessageNode, rowId: string, title: string): ListMessageNode {
  return {
    ...node,
    rows: node.rows.map((r) => (r.id === rowId ? { ...r, title } : r)),
  }
}

export function setRowDescription(node: ListMessageNode, rowId: string, description: string): ListMessageNode {
  return {
    ...node,
    rows: node.rows.map((r) => (r.id === rowId ? { ...r, description } : r)),
  }
}

export function setListButtonText(node: ListMessageNode, text: string): ListMessageNode {
  return { ...node, buttonText: text }
}

export function setListHeader(node: ListMessageNode, header: string | undefined): ListMessageNode {
  return { ...node, header: header || undefined }
}

export function setListFooter(node: ListMessageNode, footer: string | undefined): ListMessageNode {
  return { ...node, footer: footer || undefined }
}

export function setListTransition(
  node: ListMessageNode,
  rowId: string,
  targetNodeId: string
): ListMessageNode {
  return { ...node, transitions: { ...node.transitions, [rowId]: targetNodeId } }
}

export function setNodeBody<T extends FlowNode>(node: T, body: string): T {
  return { ...node, body } as T
}

/** Nodo de entrada: entryNodeId (válido) → 'welcome' (si es interactive/list) → primer interactive/list. */
export function findEntryNodeId(def: FlowDefinition): string | null {
  const nodes = def.nodes ?? {}
  if (def.entryNodeId && (nodes[def.entryNodeId]?.type === 'interactive_buttons' || nodes[def.entryNodeId]?.type === 'list_message')) {
    return def.entryNodeId
  }
  const welcome = nodes['welcome']
  if (welcome && (welcome.type === 'interactive_buttons' || welcome.type === 'list_message')) return 'welcome'
  const node = Object.values(nodes).find((n) => n.type === 'interactive_buttons' || n.type === 'list_message')
  return node?.id ?? null
}

/** Crea una sub-pregunta (interactive) y la vincula al botón. Devuelve un nuevo flow. */
export function addChildQuestion(
  def: FlowDefinition,
  parentId: string,
  buttonId: string
): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'q')
  const child = newInteractiveNode(id, 'Nueva pregunta')
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'interactive_buttons') {
    next[parentId] = setTransition(parent, buttonId, id)
  }
  return { nodes: next }
}

/** Crea un mensaje de cierre (text_message sin nextNodeId) y lo vincula al botón. */
export function addClosingMessage(
  def: FlowDefinition,
  parentId: string,
  buttonId: string
): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'closing')
  const child = newTextNode(id, '¡Gracias! Te contactaremos.')
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'interactive_buttons') {
    next[parentId] = setTransition(parent, buttonId, id)
  }
  return { nodes: next }
}

/** Borra un nodo y limpia todas las referencias (transitions/nextNodeId) que apuntaban a él. */
export function removeNode(def: FlowDefinition, id: string): FlowDefinition {
  const next: Record<string, FlowNode> = { ...def.nodes }
  delete next[id]
  for (const [key, node] of Object.entries(next)) {
    if (node.type === 'interactive_buttons') {
      const transitions: Record<string, string> = {}
      for (const [k, v] of Object.entries(node.transitions)) {
        transitions[k] = v === id ? '' : v
      }
      next[key] = { ...node, transitions }
    } else if (node.type === 'list_message') {
      const transitions: Record<string, string> = {}
      for (const [k, v] of Object.entries(node.transitions)) {
        transitions[k] = v === id ? '' : v
      }
      next[key] = { ...node, transitions }
    } else if (node.type === 'text_message' && node.nextNodeId === id) {
      next[key] = { ...node, nextNodeId: undefined }
    } else if (node.type === 'free_text' && node.nextNodeId === id) {
      next[key] = { ...node, nextNodeId: undefined }
    } else if (node.type === 'text_input') {
      const transitions: Record<string, string> = {}
      for (const [k, v] of Object.entries(node.transitions)) {
        transitions[k] = v === id ? '' : v
      }
      const fallback = node.fallback
      const cleanedFallback = typeof fallback === 'object' && fallback !== null && fallback.transition === id ? 'reprompt' : fallback
      const cleanedDefault = node.defaultTransition === id ? undefined : node.defaultTransition
      next[key] = { ...node, transitions, fallback: cleanedFallback, defaultTransition: cleanedDefault }
    }
  }
  return { nodes: next }
}

// ── Helpers para text_input ──

export function setTextInputBody<T extends TextInputNode>(node: T, body: string): T {
  return { ...node, body }
}

export function setTextInputStoreAs<T extends TextInputNode>(node: T, storeAs: string): T {
  return { ...node, storeAs }
}

export function setTextInputDictionary<T extends TextInputNode>(node: T, dictionaryId: string): T {
  return { ...node, matcher: { dictionaryId } }
}

export function setTextInputTransition<T extends TextInputNode>(node: T, catId: string, targetNodeId: string): T {
  return { ...node, transitions: { ...node.transitions, [catId]: targetNodeId } }
}

export function setTextInputAssignment<T extends TextInputNode>(node: T, assignment: AssignmentDirective | undefined): T {
  return { ...node, assignment }
}

export function setTextInputFallback<T extends TextInputNode>(node: T, fallback: TextInputNode['fallback']): T {
  return { ...node, fallback }
}

export function setTextInputDefaultTransition<T extends TextInputNode>(node: T, targetNodeId: string): T {
  return { ...node, defaultTransition: targetNodeId }
}

export function setTextInputOverride<T extends TextInputNode>(node: T, catId: string, directive: AssignmentDirective | undefined): T {
  const overrides = { ...(node.assignmentOverrides ?? {}) }
  if (directive === undefined) {
    delete overrides[catId]
  } else {
    overrides[catId] = directive
  }
  return { ...node, assignmentOverrides: Object.keys(overrides).length ? overrides : undefined }
}

/** Crea un mensaje de cierre y lo vincula a la categoría del text_input. */
export function addTextInputClosingMessage(
  def: FlowDefinition,
  parentId: string,
  catId: string
): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'closing')
  const child = newTextNode(id, '¡Gracias! Te contactaremos.')
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputTransition(parent, catId, id)
  }
  return { nodes: next }
}

/** Crea una sub-pregunta (interactive) y la vincula a la categoría del text_input. */
export function addTextInputSubQuestion(
  def: FlowDefinition,
  parentId: string,
  catId: string
): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'q')
  const child = newInteractiveNode(id, 'Nueva pregunta')
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputTransition(parent, catId, id)
  }
  return { nodes: next }
}

/** Crea una pregunta abierta (text_input) hija y la vincula a la categoría del text_input. */
export function addTextInputOpenForCategory(
  def: FlowDefinition,
  parentId: string,
  catId: string
): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'ask')
  const child = newTextInputNode(id, '¿Qué más necesitas?', nodes)
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputTransition(parent, catId, id)
  }
  return { nodes: next }
}

/** Crea un cierre y lo vincula al defaultTransition del text_input (destino general). */
export function addTextInputDefaultClosingMessage(def: FlowDefinition, parentId: string): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'closing')
  const child = newTextNode(id, '¡Gracias! Te contactaremos.')
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputDefaultTransition(parent, id)
  }
  return { nodes: next }
}

/** Crea una sub-pregunta (interactive) y la vincula al defaultTransition del text_input. */
export function addTextInputDefaultSubQuestion(def: FlowDefinition, parentId: string): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'q')
  const child = newInteractiveNode(id, 'Nueva pregunta')
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputDefaultTransition(parent, id)
  }
  return { nodes: next }
}

/** Crea una pregunta abierta (text_input) y la vincula al defaultTransition del text_input. */
export function addTextInputDefaultOpen(def: FlowDefinition, parentId: string): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'ask')
  const child = newTextInputNode(id, '¿Qué más necesitas?', nodes)
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputDefaultTransition(parent, id)
  }
  return { nodes: next }
}

/** Crea un nodo text_input hijo vinculado al botón de un interactive_buttons. */
export function addTextInputChild(
  def: FlowDefinition,
  parentId: string,
  buttonId: string
): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'ask')
  const child = newTextInputNode(id, '¿Qué necesitas?', nodes)
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'interactive_buttons') {
    next[parentId] = setTransition(parent, buttonId, id)
  }
  return { nodes: next }
}

/** Crea una captura libre (free_text) como hija de un botón. */
export function addFreeTextChild(
  def: FlowDefinition,
  parentId: string,
  buttonId: string
): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'capture')
  const child = newFreeTextNode(id, '¿Qué más quieres contarnos?', nodes)
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'interactive_buttons') {
    next[parentId] = setTransition(parent, buttonId, id)
  }
  return { nodes: next }
}

/** Crea una captura libre (free_text) como destino general de un text_input. */
export function addTextInputDefaultFreeText(def: FlowDefinition, parentId: string): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'capture')
  const child = newFreeTextNode(id, '¿Qué más quieres contarnos?', nodes)
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputDefaultTransition(parent, id)
  }
  return { nodes: next }
}

/** Crea una captura libre (free_text) como destino de una categoría de un text_input. */
export function addTextInputFreeTextForCategory(def: FlowDefinition, parentId: string, catId: string): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'capture')
  const child = newFreeTextNode(id, '¿Qué más quieres contarnos?', nodes)
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputTransition(parent, catId, id)
  }
  return { nodes: next }
}

// ── Hijos de un free_text (vía nextNodeId) ──

function linkFreeTextNext(def: FlowDefinition, parentId: string, child: FlowNode): FlowDefinition {
  const id = child.id
  const parent = def.nodes[parentId]
  const next: Record<string, FlowNode> = { ...def.nodes, [id]: child }
  if (parent && parent.type === 'free_text') {
    next[parentId] = setFreeTextNext(parent, id)
  }
  return { nodes: next }
}

export function addFreeTextNextClosing(def: FlowDefinition, parentId: string): FlowDefinition {
  const id = generateId(def.nodes, 'closing')
  return linkFreeTextNext(def, parentId, newTextNode(id, '¡Gracias! Te contactaremos.'))
}

export function addFreeTextNextSubQuestion(def: FlowDefinition, parentId: string): FlowDefinition {
  const id = generateId(def.nodes, 'q')
  return linkFreeTextNext(def, parentId, newInteractiveNode(id, 'Nueva pregunta'))
}

export function addFreeTextNextOpen(def: FlowDefinition, parentId: string): FlowDefinition {
  const id = generateId(def.nodes, 'ask')
  return linkFreeTextNext(def, parentId, newTextInputNode(id, '¿Qué necesitas?', def.nodes))
}

export function addFreeTextNextFreeText(def: FlowDefinition, parentId: string): FlowDefinition {
  const id = generateId(def.nodes, 'capture')
  return linkFreeTextNext(def, parentId, newFreeTextNode(id, '¿Qué más quieres contarnos?', def.nodes))
}

// ── Hijos de un list_message (vía row transition) ──

function linkListRow(def: FlowDefinition, parentId: string, rowId: string, child: FlowNode): FlowDefinition {
  const id = child.id
  const parent = def.nodes[parentId]
  const next: Record<string, FlowNode> = { ...def.nodes, [id]: child }
  if (parent && parent.type === 'list_message') {
    next[parentId] = setListTransition(parent, rowId, id)
  }
  return { nodes: next }
}

/** Crea una sub-pregunta (interactive_buttons) y la vincula a la row del list_message. */
export function addListMessageChildQuestion(def: FlowDefinition, parentId: string, rowId: string): FlowDefinition {
  const id = generateId(def.nodes, 'q')
  return linkListRow(def, parentId, rowId, newInteractiveNode(id, 'Nueva pregunta'))
}

/** Crea un mensaje de cierre (text_message) y lo vincula a la row del list_message. */
export function addListMessageClosingMessage(def: FlowDefinition, parentId: string, rowId: string): FlowDefinition {
  const id = generateId(def.nodes, 'closing')
  return linkListRow(def, parentId, rowId, newTextNode(id, '¡Gracias! Te contactaremos.'))
}

/** Crea una pregunta abierta (text_input) y la vincula a la row del list_message. */
export function addListMessageTextInputChild(def: FlowDefinition, parentId: string, rowId: string): FlowDefinition {
  const id = generateId(def.nodes, 'ask')
  return linkListRow(def, parentId, rowId, newTextInputNode(id, '¿Qué necesitas?', def.nodes))
}

/** Crea una captura libre (free_text) y la vincula a la row del list_message. */
export function addListMessageFreeTextChild(def: FlowDefinition, parentId: string, rowId: string): FlowDefinition {
  const id = generateId(def.nodes, 'capture')
  return linkListRow(def, parentId, rowId, newFreeTextNode(id, '¿Qué más quieres contarnos?', def.nodes))
}

/** Crea una lista (list_message) y la vincula a la row de otro list_message. */
export function addListMessageChildList(def: FlowDefinition, parentId: string, rowId: string): FlowDefinition {
  const id = generateId(def.nodes, 'list')
  return linkListRow(def, parentId, rowId, newListMessageNode(id, '¿Qué más te interesa?'))
}

// ── Crear list_message como hijo de otros nodos ──

/** Crea un list_message y lo vincula al botón de un interactive_buttons. */
export function addListMessageChild(def: FlowDefinition, parentId: string, buttonId: string): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'list')
  const child = newListMessageNode(id, '¿Qué te interesa?')
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'interactive_buttons') {
    next[parentId] = setTransition(parent, buttonId, id)
  }
  return { nodes: next }
}

/** Crea un list_message y lo vincula a una categoría de un text_input. */
export function addTextInputListMessageChild(def: FlowDefinition, parentId: string, catId: string): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'list')
  const child = newListMessageNode(id, '¿Qué te interesa?')
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputTransition(parent, catId, id)
  }
  return { nodes: next }
}

/** Crea un list_message y lo vincula al defaultTransition de un text_input. */
export function addTextInputDefaultListMessage(def: FlowDefinition, parentId: string): FlowDefinition {
  const nodes = def.nodes
  const id = generateId(nodes, 'list')
  const child = newListMessageNode(id, '¿Qué te interesa?')
  const parent = nodes[parentId]
  const next: Record<string, FlowNode> = { ...nodes, [id]: child }
  if (parent && parent.type === 'text_input') {
    next[parentId] = setTextInputDefaultTransition(parent, id)
  }
  return { nodes: next }
}

/** Crea un list_message y lo vincula al nextNodeId de un free_text. */
export function addFreeTextNextListMessage(def: FlowDefinition, parentId: string): FlowDefinition {
  const id = generateId(def.nodes, 'list')
  return linkFreeTextNext(def, parentId, newListMessageNode(id, '¿Qué te interesa?'))
}