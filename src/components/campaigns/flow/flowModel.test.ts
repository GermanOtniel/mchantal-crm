import { describe, it, expect } from 'vitest'
import {
  MAX_BUTTONS,
  generateId,
  newInteractiveNode,
  newTextNode,
  newFreeTextNode,
  addButton,
  removeButton,
  setButtonTitle,
  setTransition,
  setNodeBody,
  findEntryNodeId,
  addChildQuestion,
  addClosingMessage,
  removeNode,
  newTextInputNode,
  setTextMessageAssignment,
  setFreeTextAssignment,
  type FlowDefinition,
} from './flowModel'

const welcome = () => newInteractiveNode('welcome', 'Hola?')

describe('flowModel — nodos base', () => {
  it('newInteractiveNode tiene 1 botón, transitions y onFreeText reprompt', () => {
    const n = welcome()
    expect(n.type).toBe('interactive_buttons')
    expect(n.buttons).toHaveLength(1)
    expect(n.buttons[0].id).toBe('b1')
    expect(n.transitions.b1).toBe('')
    expect(n.onFreeText).toBe('reprompt')
  })

  it('newTextNode es text_message sin nextNodeId (cierre)', () => {
    const n = newTextNode('closing', 'Gracias')
    expect(n.type).toBe('text_message')
    expect(n.nextNodeId).toBeUndefined()
  })
})

describe('flowModel — botones', () => {
  it('addButton agrega botón y su transition vacía', () => {
    const n = addButton(welcome(), { title: 'Opción 2' })
    expect(n.buttons).toHaveLength(2)
    expect(Object.keys(n.transitions)).toHaveLength(2)
  })

  it('addButton respeta MAX_BUTTONS (3)', () => {
    let n = welcome()
    n = addButton(n, { title: '2' })
    n = addButton(n, { title: '3' })
    n = addButton(n, { title: '4' }) // no debe agregar
    expect(n.buttons).toHaveLength(MAX_BUTTONS)
  })

  it('removeButton quita el botón y su transition', () => {
    let n = addButton(welcome(), { title: 'Opción 2' })
    n = removeButton(n, 'b1')
    expect(n.buttons.map((b) => b.id)).not.toContain('b1')
    expect(n.transitions).not.toHaveProperty('b1')
  })

  it('setButtonTitle cambia el título', () => {
    const n = setButtonTitle(welcome(), 'b1', 'Quiero comprar')
    expect(n.buttons[0].title).toBe('Quiero comprar')
  })
})

describe('flowModel — cuerpo y transiciones', () => {
  it('setNodeBody cambia el body', () => {
    const n = setNodeBody(welcome(), 'Nuevo body')
    expect(n.body).toBe('Nuevo body')
  })

  it('setTransition enlaza el botón al destino', () => {
    const n = setTransition(welcome(), 'b1', 'ask_producto')
    expect(n.transitions.b1).toBe('ask_producto')
  })
})

describe('flowModel — árbol', () => {
  it('addChildQuestion crea una hija interactive y enlaza la transición del botón', () => {
    const def = { nodes: { welcome: welcome() } } as unknown as FlowDefinition
    const next = addChildQuestion(def, 'welcome', 'b1')
    expect(Object.keys(next.nodes)).toHaveLength(2)
    const parent = next.nodes.welcome
    const targetId = parent.transitions.b1
    expect(targetId).not.toBe('')
    expect(next.nodes[targetId].type).toBe('interactive_buttons')
  })

  it('addClosingMessage crea una hija text_message sin nextNodeId y enlaza', () => {
    const def = { nodes: { welcome: welcome() } } as unknown as FlowDefinition
    const next = addClosingMessage(def, 'welcome', 'b1')
    const parent = next.nodes.welcome
    const target = next.nodes[parent.transitions.b1]
    expect(target.type).toBe('text_message')
    expect(target.nextNodeId).toBeUndefined()
  })

  it('removeNode borra el nodo y limpia la transition que apuntaba a él', () => {
    const def = { nodes: { welcome: welcome(), q: newInteractiveNode('q', 'x') } } as unknown as FlowDefinition
    const linked = setTransition(def.nodes.welcome, 'b1', 'q')
    const def2 = { nodes: { ...def.nodes, welcome: linked } } as unknown as FlowDefinition
    const next = removeNode(def2, 'q')
    expect(next.nodes.q).toBeUndefined()
    expect(next.nodes.welcome.transitions.b1).toBe('')
  })

  it('findEntryNodeId devuelve el primer interactive_buttons', () => {
    const def = { nodes: { a: newTextNode('a', 'x'), welcome: welcome() } } as unknown as FlowDefinition
    expect(findEntryNodeId(def)).toBe('welcome')
  })

  it('findEntryNodeId null si no hay interactive', () => {
    const def = { nodes: { a: newTextNode('a', 'x') } } as unknown as FlowDefinition
    expect(findEntryNodeId(def)).toBeNull()
  })
})

describe('flowModel — generateId', () => {
  it('evita colisiones con ids existentes', () => {
    const existing = { welcome: welcome(), welcome1: newInteractiveNode('welcome1', 'x') } as unknown as Record<string, unknown>
    expect(generateId(existing, 'welcome')).toBe('welcome2')
  })
})
describe('flowModel — findEntryNodeId con entryNodeId/welcome', () => {
  it('usa entryNodeId si apunta a un interactive válido', () => {
    const def = {
      entryNodeId: 'start',
      nodes: {
        start: newInteractiveNode('start', 'inicio'),
        other: newInteractiveNode('other', 'x'),
      },
    } as unknown as FlowDefinition
    expect(findEntryNodeId(def)).toBe('start')
  })

  it('si entryNodeId apunta a un nodo inexistente, cae a welcome (id)', () => {
    const def = {
      entryNodeId: 'nope',
      nodes: { q: newInteractiveNode('q', 'x'), welcome: newInteractiveNode('welcome', 'w') },
    } as unknown as FlowDefinition
    expect(findEntryNodeId(def)).toBe('welcome')
  })

  it('sin entryNodeId y con welcome presente, devuelve welcome aunque q itere primero (caso jsonb)', () => {
    const def = {
      nodes: { q: newInteractiveNode('q', 'x'), welcome: newInteractiveNode('welcome', 'w') },
    } as unknown as FlowDefinition
    expect(findEntryNodeId(def)).toBe('welcome')
  })
})


describe('flowModel — assignment en cierres/free_text', () => {
  it('setTextMessageAssignment setea la directiva', () => {
    const n = newTextNode('c1', 'Fin')
    expect(setTextMessageAssignment(n, { mode: 'manual' }).assignment).toEqual({ mode: 'manual' })
  })
  it('setTextMessageAssignment con undefined limpia', () => {
    const n = setTextMessageAssignment(newTextNode('c1', 'Fin'), { mode: 'manual' })
    expect(setTextMessageAssignment(n, undefined).assignment).toBeUndefined()
  })
  it('setFreeTextAssignment setea la directiva', () => {
    const n = newFreeTextNode('f1', '¿Comentario?')
    expect(setFreeTextAssignment(n, { mode: 'executive', executiveId: 'e1' }).assignment).toEqual({ mode: 'executive', executiveId: 'e1' })
  })
})

describe('removeNode — text_input', () => {
  it('borrar el nodo del defaultTransition limpia la referencia (no deja huérfano)', () => {
    const def = {
      nodes: {
        welcome: { ...newInteractiveNode('welcome', '?'), transitions: { b1: 'ask' } } as never,
        ask: { id: 'ask', type: 'text_input', body: '¿?', storeAs: 'x', matcher: { dictionaryId: 'd' }, transitions: { jalisco: 'closing' }, defaultTransition: 'closing' } as never,
        closing: newTextNode('closing', 'gracias'),
      },
    } as unknown as FlowDefinition
    const next = removeNode(def, 'closing')
    const ask = next.nodes.ask as { defaultTransition?: string; transitions: Record<string, string> }
    expect(ask.defaultTransition).toBeUndefined()
    expect(ask.transitions.jalisco).toBe('')
  })
})
