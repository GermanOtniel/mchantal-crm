import { describe, it, expect } from 'vitest'
import {
  MAX_BUTTONS,
  MAX_LIST_ROWS,
  generateId,
  storeAsFromBody,
  uniqueStoreAs,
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
  newListMessageNode,
  addListRow,
  removeListRow,
  setRowTitle,
  setRowDescription,
  setListButtonText,
  setListHeader,
  setListFooter,
  setListTransition,
  addListMessageChildQuestion,
  addListMessageClosingMessage,
  addListMessageTextInputChild,
  addListMessageFreeTextChild,
  addListMessageChild,
  addTextInputListMessageChild,
  addTextInputDefaultListMessage,
  addFreeTextNextListMessage,
  type FlowDefinition,
  type InteractiveButtonsNode,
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

describe('flowModel — list_message', () => {
  const listNode = () => newListMessageNode('q1', '¿Qué te interesa?')

  it('newListMessageNode tiene type list_message, 1 row default, buttonText "Ver opciones", onFreeText reprompt', () => {
    const n = listNode()
    expect(n.type).toBe('list_message')
    expect(n.rows).toHaveLength(1)
    expect(n.rows[0]).toEqual({ id: 'r1', title: 'Opción 1' })
    expect(n.buttonText).toBe('Ver opciones')
    expect(n.transitions.r1).toBe('')
    expect(n.onFreeText).toBe('reprompt')
    expect(n.body).toBe('¿Qué te interesa?')
  })

  it('newListMessageNode default body is empty string', () => {
    const n = newListMessageNode('q2')
    expect(n.body).toBe('')
  })

  it('addListRow agrega row con id único y sync de transitions', () => {
    const n = addListRow(listNode(), { title: 'Skincare' })
    expect(n.rows).toHaveLength(2)
    expect(n.rows[1].title).toBe('Skincare')
    expect(n.transitions[n.rows[1].id]).toBe('')
    expect(Object.keys(n.transitions)).toHaveLength(2)
  })

  it('addListRow respeta MAX_LIST_ROWS (10)', () => {
    let n = listNode()
    for (let i = 0; i < 20; i++) n = addListRow(n, { title: `Opción ${i + 2}` })
    expect(n.rows).toHaveLength(MAX_LIST_ROWS)
  })

  it('addListRow respeta id personalizado', () => {
    const n = addListRow(listNode(), { title: 'X', id: 'custom' })
    expect(n.rows[1].id).toBe('custom')
    expect(n.transitions.custom).toBe('')
  })

  it('addListRow evita colisión de ids', () => {
    const n = addListRow(listNode(), { title: 'X', id: 'r1' })
    // r1 ya existe → debe generar uno distinto
    expect(n.rows[1].id).not.toBe('r1')
  })

  it('removeListRow elimina la row y su transition', () => {
    let n = addListRow(listNode(), { title: 'Skincare' })
    const secondId = n.rows[1].id
    n = removeListRow(n, 'r1')
    expect(n.rows.map((r: { id: string }) => r.id)).not.toContain('r1')
    expect(n.transitions).not.toHaveProperty('r1')
    expect(n.rows).toHaveLength(1)
    expect(n.rows[0].id).toBe(secondId)
  })

  it('setRowTitle actualiza el título de la row', () => {
    const n = setRowTitle(listNode(), 'r1', 'Nuevo título')
    expect(n.rows[0].title).toBe('Nuevo título')
  })

  it('setRowDescription actualiza la descripción de la row', () => {
    const n = setRowDescription(listNode(), 'r1', 'Una descripción')
    expect(n.rows[0].description).toBe('Una descripción')
  })

  it('setListButtonText actualiza buttonText', () => {
    const n = setListButtonText(listNode(), 'Elegir')
    expect(n.buttonText).toBe('Elegir')
  })

  it('setListHeader actualiza header', () => {
    const n = setListHeader(listNode(), 'Título')
    expect(n.header).toBe('Título')
  })

  it('setListHeader con undefined limpia header', () => {
    const n = setListHeader(setListHeader(listNode(), 'Título'), undefined)
    expect(n.header).toBeUndefined()
  })

  it('setListFooter actualiza footer', () => {
    const n = setListFooter(listNode(), 'Pie')
    expect(n.footer).toBe('Pie')
  })

  it('setListFooter con undefined limpia footer', () => {
    const n = setListFooter(setListFooter(listNode(), 'Pie'), undefined)
    expect(n.footer).toBeUndefined()
  })

  it('setListTransition enlaza el row al destino', () => {
    const n = setListTransition(listNode(), 'r1', 'targetId')
    expect(n.transitions.r1).toBe('targetId')
  })
})

describe('flowModel — list_message como padre (hijos)', () => {
  const defWithList = (): FlowDefinition =>
    ({ nodes: { list: newListMessageNode('list', '¿Qué?') } } as unknown as FlowDefinition)

  it('addListMessageChildQuestion crea interactive_buttons hija y enlaza via setListTransition', () => {
    const next = addListMessageChildQuestion(defWithList(), 'list', 'r1')
    const parent = next.nodes.list as ReturnType<typeof newListMessageNode>
    const targetId = parent.transitions.r1
    expect(targetId).not.toBe('')
    expect(next.nodes[targetId].type).toBe('interactive_buttons')
  })

  it('addListMessageClosingMessage crea text_message hija sin nextNodeId', () => {
    const next = addListMessageClosingMessage(defWithList(), 'list', 'r1')
    const parent = next.nodes.list as ReturnType<typeof newListMessageNode>
    const target = next.nodes[parent.transitions.r1]
    expect(target.type).toBe('text_message')
    expect((target as { nextNodeId?: string }).nextNodeId).toBeUndefined()
  })

  it('addListMessageTextInputChild crea text_input hija', () => {
    const next = addListMessageTextInputChild(defWithList(), 'list', 'r1')
    const parent = next.nodes.list as ReturnType<typeof newListMessageNode>
    expect(next.nodes[parent.transitions.r1].type).toBe('text_input')
  })

  it('addListMessageFreeTextChild crea free_text hija', () => {
    const next = addListMessageFreeTextChild(defWithList(), 'list', 'r1')
    const parent = next.nodes.list as ReturnType<typeof newListMessageNode>
    expect(next.nodes[parent.transitions.r1].type).toBe('free_text')
  })
})

describe('flowModel — list_message como hijo de otros nodos', () => {
  it('addListMessageChild crea list_message hija de interactive_buttons', () => {
    const def = { nodes: { welcome: newInteractiveNode('welcome', 'Hola?') } } as unknown as FlowDefinition
    const next = addListMessageChild(def, 'welcome', 'b1')
    const parent = next.nodes.welcome as InteractiveButtonsNode
    const targetId = parent.transitions.b1
    expect(targetId).not.toBe('')
    expect(next.nodes[targetId].type).toBe('list_message')
  })

  it('addTextInputListMessageChild crea list_message hija de text_input categoría', () => {
    const def = {
      nodes: {
        welcome: { ...newInteractiveNode('welcome', '?'), transitions: { b1: 'ask' } } as never,
        ask: { id: 'ask', type: 'text_input', body: '¿?', storeAs: 'x', matcher: { dictionaryId: 'd' }, transitions: {} } as never,
      },
    } as unknown as FlowDefinition
    const next = addTextInputListMessageChild(def, 'ask', 'jalisco')
    const ask = next.nodes.ask as { transitions: Record<string, string> }
    expect(ask.transitions.jalisco).not.toBe('')
    expect(next.nodes[ask.transitions.jalisco].type).toBe('list_message')
  })

  it('addTextInputDefaultListMessage crea list_message como defaultTransition de text_input', () => {
    const def = {
      nodes: {
        welcome: { ...newInteractiveNode('welcome', '?'), transitions: { b1: 'ask' } } as never,
        ask: { id: 'ask', type: 'text_input', body: '¿?', storeAs: 'x', matcher: { dictionaryId: 'd' }, transitions: {} } as never,
      },
    } as unknown as FlowDefinition
    const next = addTextInputDefaultListMessage(def, 'ask')
    const ask = next.nodes.ask as { defaultTransition?: string }
    expect(ask.defaultTransition).toBeDefined()
    expect(next.nodes[ask.defaultTransition!].type).toBe('list_message')
  })

  it('addFreeTextNextListMessage crea list_message como nextNodeId de free_text', () => {
    const def = {
      nodes: {
        welcome: { ...newInteractiveNode('welcome', '?'), transitions: { b1: 'capture' } } as never,
        capture: { id: 'capture', type: 'free_text', body: '¿?', storeAs: 'x' } as never,
      },
    } as unknown as FlowDefinition
    const next = addFreeTextNextListMessage(def, 'capture')
    const capture = next.nodes.capture as { nextNodeId?: string }
    expect(capture.nextNodeId).toBeDefined()
    expect(next.nodes[capture.nextNodeId!].type).toBe('list_message')
  })
})

describe('flowModel — findEntryNodeId con list_message', () => {
  it('acepta list_message como entry node (entryNodeId)', () => {
    const def = {
      entryNodeId: 'list',
      nodes: { list: newListMessageNode('list', '¿Qué?') },
    } as unknown as FlowDefinition
    expect(findEntryNodeId(def)).toBe('list')
  })

  it('cae a welcome si es list_message', () => {
    const def = {
      nodes: { q: newListMessageNode('q', 'x'), welcome: newListMessageNode('welcome', 'w') },
    } as unknown as FlowDefinition
    expect(findEntryNodeId(def)).toBe('welcome')
  })

  it('devuelve el primer list_message si no hay interactive_buttons', () => {
    const def = {
      nodes: { a: newTextNode('a', 'x'), list: newListMessageNode('list', '¿Qué?') },
    } as unknown as FlowDefinition
    expect(findEntryNodeId(def)).toBe('list')
  })

  it('no requiere interactive_buttons: list_message solo es entry válido', () => {
    const def = {
      nodes: { list: newListMessageNode('list', 'L') },
    } as unknown as FlowDefinition
    expect(findEntryNodeId(def)).toBe('list')
  })
})

describe('flowModel — removeNode con list_message', () => {
  it('borra el nodo y limpia transitions de list_message que apuntaban a él', () => {
    const def = {
      nodes: {
        list: { ...newListMessageNode('list', '¿?'), transitions: { r1: 'target' } } as never,
        target: newTextNode('target', 'fin'),
      },
    } as unknown as FlowDefinition
    const next = removeNode(def, 'target')
    expect(next.nodes.target).toBeUndefined()
    const list = next.nodes.list as { transitions: Record<string, string> }
    expect(list.transitions.r1).toBe('')
  })
})

describe('flowModel — storeAsFromBody (nombre semántico)', () => {
  it('toma las primeras dos palabras significativas, sin acentos ni signos', () => {
    expect(storeAsFromBody('Por favor escribe de que estado de la república nos contactas:')).toBe('estado_republica')
  })

  it('usa la única palabra significativa cuando solo hay una', () => {
    expect(storeAsFromBody('¿Qué necesitas?')).toBe('necesitas')
  })

  it('cae a "respuesta" cuando no queda ninguna palabra válida', () => {
    expect(storeAsFromBody('')).toBe('respuesta')
    expect(storeAsFromBody('¿?')).toBe('respuesta')
    expect(storeAsFromBody('123 456')).toBe('respuesta')
  })

  it('recorta a 20 caracteres sin dejar guion bajo colgando ni empezar con dígito', () => {
    const value = storeAsFromBody('experiencia laboral en ventas de productos de belleza')
    expect(value.length).toBeLessThanOrEqual(20)
    expect(value.endsWith('_')).toBe(false)
    expect(/^[a-z_]/.test(value)).toBe(true)
  })

  it('descarta palabras que empiezan con dígito (una clave no puede empezar con número)', () => {
    expect(storeAsFromBody('3d impresión de piezas')).toBe('impresion_piezas')
    expect(storeAsFromBody('2x1 promoción')).toBe('promocion')
    expect(storeAsFromBody('4k')).toBe('respuesta')
  })

  it('toda clave generada cumple el formato que exige el validador', () => {
    const bodies = [
      '3d impresión de piezas', '4k video', '2026 presupuesto', '¿3 meses de experiencia?',
      'estado de la república', '¿?', '123', 'por favor escribe tu nombre completo aquí',
    ]
    for (const body of bodies) {
      expect(storeAsFromBody(body)).toMatch(/^[A-Za-z_][A-Za-z0-9_]*$/)
    }
  })
})

describe('flowModel — uniqueStoreAs', () => {
  it('devuelve el nombre base cuando está libre', () => {
    expect(uniqueStoreAs({}, '¿De qué estado nos contactas?')).toBe('estado_contactas')
  })

  it('sufija _2 y _3 cuando el nombre base ya lo usa otro nodo de texto', () => {
    const nodes = {
      ask: newTextInputNode('ask', '¿De qué estado nos contactas?'),
      ask1: newTextInputNode('ask1', '¿De qué estado nos contactas?', {
        ask: newTextInputNode('ask', '¿De qué estado nos contactas?'),
      }),
    } as unknown as Record<string, never>
    expect(uniqueStoreAs(nodes, '¿De qué estado nos contactas?')).toBe('estado_contactas_3')
  })

  it('evita chocar con ids de nodo (botones y listas guardan answers[<id de nodo>])', () => {
    const nodes = { list: newListMessageNode('list', '¿?') } as unknown as Record<string, never>
    expect(uniqueStoreAs(nodes, 'list')).toBe('list_2')
  })
})

describe('flowModel — factories generan storeAs único', () => {
  it('newTextInputNode deriva el storeAs del texto de la pregunta', () => {
    const node = newTextInputNode('ask', '¿De qué estado nos contactas?')
    expect(node.storeAs).toBe('estado_contactas')
  })

  it('dos preguntas idénticas en el mismo flujo no comparten storeAs', () => {
    const first = newTextInputNode('ask', '¿De qué estado nos contactas?')
    const second = newTextInputNode('ask1', '¿De qué estado nos contactas?', { ask: first } as never)
    expect(first.storeAs).toBe('estado_contactas')
    expect(second.storeAs).toBe('estado_contactas_2')
  })

  it('newFreeTextNode también lo deriva y evita colisión con un text_input', () => {
    const first = newTextInputNode('ask', '¿Cuál es tu experiencia?')
    const free = newFreeTextNode('c1', '¿Cuál es tu experiencia?', { ask: first } as never)
    expect(first.storeAs).toBe('experiencia')
    expect(free.storeAs).toBe('experiencia_2')
  })

  it('mantiene "respuesta" como último recurso cuando el texto no aporta palabras', () => {
    expect(newTextInputNode('ask', '¿?').storeAs).toBe('respuesta')
    expect(newFreeTextNode('c1', '').storeAs).toBe('respuesta')
  })
})
