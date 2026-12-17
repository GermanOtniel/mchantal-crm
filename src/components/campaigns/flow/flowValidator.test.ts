import { describe, it, expect } from 'vitest'
import {
  validateFlowDefinition,
  validateEntryMessage,
  type FlowDefinition,
} from './flowValidator'
import type { AssignmentDirective } from '@/lib/matcher/types'

function validFlow(): FlowDefinition {
  return {
    nodes: {
      welcome: {
        id: 'welcome',
        type: 'interactive_buttons',
        body: '¿Qué te trae aquí?',
        buttons: [{ id: 'comprar', title: 'Quiero comprar' }],
        transitions: { comprar: 'closing' },
        onFreeText: 'reprompt',
      },
      closing: { id: 'closing', type: 'text_message', body: '¡Gracias!' },
    },
  }
}

function codes(issues: { code: string }[]): string[] {
  return issues.map((i) => i.code)
}

function errors(issues: { severity?: 'error' | 'warning' }[]): { severity?: 'error' | 'warning' }[] {
  return issues.filter((i) => (i.severity ?? 'error') === 'error')
}

describe('validateFlowDefinition', () => {
  it('flujo válido no genera issues', () => {
    expect(errors(validateFlowDefinition(validFlow()))).toEqual([])
  })

  it('transición colgante → NODE_REF_NOT_FOUND', () => {
    const flow = validFlow()
    ;(flow.nodes.welcome as { transitions: Record<string, string> }).transitions = { comprar: 'no_existe' }
    expect(codes(validateFlowDefinition(flow))).toContain('NODE_REF_NOT_FOUND')
  })

  it('botón sin destino → BRANCH_NOT_TERMINATED', () => {
    const flow: FlowDefinition = {
      nodes: {
        welcome: {
          id: 'welcome', type: 'interactive_buttons', body: '¿?',
          buttons: [{ id: 'comprar', title: 'Comprar' }],
          transitions: {}, onFreeText: 'reprompt',
        },
      },
    }
    expect(codes(validateFlowDefinition(flow))).toContain('BRANCH_NOT_TERMINATED')
  })

  it('sin interactive_buttons → ENTRY_NODE_MISSING', () => {
    const flow: FlowDefinition = { nodes: { closing: { id: 'closing', type: 'text_message', body: 'x' } } }
    expect(codes(validateFlowDefinition(flow))).toContain('ENTRY_NODE_MISSING')
  })

  it('más de 3 botones → BUTTONS_TOO_MANY', () => {
    const flow = validFlow()
    ;(flow.nodes.welcome as { buttons: { id: string; title: string }[] }).buttons = [
      { id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }, { id: 'd', title: 'D' },
    ]
    expect(codes(validateFlowDefinition(flow))).toContain('BUTTONS_TOO_MANY')
  })

  it('ciclo → CYCLE', () => {
    const flow: FlowDefinition = {
      nodes: {
        a: { id: 'a', type: 'interactive_buttons', body: 'A', buttons: [{ id: 'x', title: 'X' }], transitions: { x: 'b' }, onFreeText: 'reprompt' },
        b: { id: 'b', type: 'interactive_buttons', body: 'B', buttons: [{ id: 'y', title: 'Y' }], transitions: { y: 'a' }, onFreeText: 'reprompt' },
      },
    }
    expect(codes(validateFlowDefinition(flow))).toContain('CYCLE')
  })

  it('id no coincide con la clave → ID_MISMATCH', () => {
    const flow = validFlow()
    ;(flow.nodes.welcome as { id: string }).id = 'otro'
    expect(codes(validateFlowDefinition(flow))).toContain('ID_MISMATCH')
  })
})

describe('validateEntryMessage', () => {
  it('con {{folio}} es válido', () => {
    expect(validateEntryMessage('Hola, mi folio es {{folio}}')).toEqual([])
  })

  it('sin {{folio}} → ENTRY_MESSAGE_NO_FOLIO', () => {
    expect(codes(validateEntryMessage('Hola, quiero info'))).toContain('ENTRY_MESSAGE_NO_FOLIO')
  })

  it('vacío → ENTRY_MESSAGE_EMPTY', () => {
    expect(codes(validateEntryMessage(''))).toContain('ENTRY_MESSAGE_EMPTY')
  })
})
describe('validateFlowDefinition — entryNodeId', () => {
  it('entryNodeId que apunta a un interactive es válido', () => {
    const flow = { entryNodeId: 'welcome', nodes: { welcome: { id: 'welcome', type: 'interactive_buttons', body: '?', buttons: [{ id: 'b1', title: 'X' }], transitions: { b1: 'closing' }, onFreeText: 'reprompt' }, closing: { id: 'closing', type: 'text_message', body: 'g' } } }
    expect(errors(validateFlowDefinition(flow))).toEqual([])
  })
  it('entryNodeId que apunta a inexistente → ENTRY_NODE_INVALID', () => {
    const flow = { entryNodeId: 'nope', nodes: { welcome: { id: 'welcome', type: 'interactive_buttons', body: '?', buttons: [{ id: 'b1', title: 'X' }], transitions: { b1: 'closing' }, onFreeText: 'reprompt' }, closing: { id: 'closing', type: 'text_message', body: 'g' } } }
    expect(codes(validateFlowDefinition(flow))).toContain('ENTRY_NODE_INVALID')
  })
})

describe('validateFlowDefinition — text_input', () => {
  function textInputFlow(over: Partial<Record<string, unknown>> = {}): FlowDefinition {
    return {
      nodes: {
        welcome: {
          id: 'welcome', type: 'interactive_buttons', body: '?',
          buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: 'ask_estado' }, onFreeText: 'reprompt',
        },
        ask_estado: {
          id: 'ask_estado', type: 'text_input', body: '¿De qué estado?', storeAs: 'estado',
          matcher: { dictionaryId: 'dic1' }, transitions: { jalisco: 'closing', nuevo_leon: 'closing' },
          ...over,
        },
        closing: { id: 'closing', type: 'text_message', body: '¡Gracias!' },
      },
    }
  }

  it('text_input válido → []', () => expect(errors(validateFlowDefinition(textInputFlow()))).toEqual([]))
  it('body vacío → TEXT_INPUT_BODY_EMPTY', () => expect(codes(validateFlowDefinition(textInputFlow({ body: '' })))).toContain('TEXT_INPUT_BODY_EMPTY'))
  it('storeAs vacío → TEXT_INPUT_STOREAS_EMPTY', () => expect(codes(validateFlowDefinition(textInputFlow({ storeAs: '' })))).toContain('TEXT_INPUT_STOREAS_EMPTY'))
  it('dictionaryId vacío → TEXT_INPUT_DICTIONARY_MISSING', () => expect(codes(validateFlowDefinition(textInputFlow({ matcher: { dictionaryId: '' } })))).toContain('TEXT_INPUT_DICTIONARY_MISSING'))
  it('transitions a nodo inexistente → NODE_REF_NOT_FOUND', () => expect(codes(validateFlowDefinition(textInputFlow({ transitions: { jalisco: 'no_existe' } })))).toContain('NODE_REF_NOT_FOUND'))
  it('assignment inválido → ASSIGNMENT_INVALID', () => {
    const bad = { mode: 'executive', executiveId: '' } as unknown as AssignmentDirective
    expect(codes(validateFlowDefinition(textInputFlow({ assignment: bad })))).toContain('ASSIGNMENT_INVALID')
  })
  it('assignment válido no genera issues', () => {
    const assignment: AssignmentDirective = { mode: 'manual' }
    expect(validateFlowDefinition(textInputFlow({ assignment }))).toEqual([])
  })
  it('assignmentOverrides inválido → ASSIGNMENT_INVALID', () => {
    const overrides = { jalisco: { mode: 'executive', executiveId: '' } as unknown as AssignmentDirective }
    expect(codes(validateFlowDefinition(textInputFlow({ assignmentOverrides: overrides })))).toContain('ASSIGNMENT_INVALID')
  })
  it('ciclo con text_input → CYCLE', () => {
    const flow: FlowDefinition = {
      nodes: {
        welcome: { id: 'welcome', type: 'interactive_buttons', body: '?', buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: 'ask' }, onFreeText: 'reprompt' },
        ask: { id: 'ask', type: 'text_input', body: '?', storeAs: 'x', matcher: { dictionaryId: 'd' }, transitions: { a: 'welcome' } },
      },
    }
    expect(codes(validateFlowDefinition(flow))).toContain('CYCLE')
  })
})

describe('validateFlowDefinition — text_input defaultTransition', () => {
  function flow(over: Partial<{ defaultTransition: string; transitions: Record<string, string> }> = {}): FlowDefinition {
    return {
      nodes: {
        welcome: { id: 'welcome', type: 'interactive_buttons', body: '?', buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: 'ask_estado' }, onFreeText: 'reprompt' },
        ask_estado: {
          id: 'ask_estado', type: 'text_input', body: '¿De qué estado?', storeAs: 'estado',
          matcher: { dictionaryId: 'd1' },
          transitions: over.transitions ?? {},
          defaultTransition: over.defaultTransition,
        },
        closing: { id: 'closing', type: 'text_message', body: '¡Gracias!' },
      },
    }
  }

  it('defaultTransition a nodo existente es válido', () => expect(errors(validateFlowDefinition(flow({ defaultTransition: 'closing' })))).toEqual([]))
  it('defaultTransition a inexistente → NODE_REF_NOT_FOUND', () => expect(codes(validateFlowDefinition(flow({ defaultTransition: 'no_existe' })))).toContain('NODE_REF_NOT_FOUND'))
  it('sin defaultTransition ni transitions es válido', () => expect(errors(validateFlowDefinition(flow()))).toEqual([]))
  it('ciclo vía defaultTransition → CYCLE', () => expect(codes(validateFlowDefinition(flow({ defaultTransition: 'welcome' })))).toContain('CYCLE'))
})

describe('validateFlowDefinition — free_text', () => {
  function flow(over: Partial<{ body: string; storeAs: string; nextNodeId?: string }> = {}): FlowDefinition {
    return {
      nodes: {
        welcome: { id: 'welcome', type: 'interactive_buttons', body: '?', buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: 'capture' }, onFreeText: 'reprompt' },
        capture: { id: 'capture', type: 'free_text', body: over.body ?? 'Déjame tu nombre', storeAs: over.storeAs ?? 'nombre', nextNodeId: over.nextNodeId },
      },
    }
  }
  it('free_text válido → []', () => expect(errors(validateFlowDefinition(flow()))).toEqual([]))
  it('body vacío → FREE_TEXT_BODY_EMPTY', () => expect(codes(validateFlowDefinition(flow({ body: '' })))).toContain('FREE_TEXT_BODY_EMPTY'))
  it('storeAs vacío → FREE_TEXT_STOREAS_EMPTY', () => expect(codes(validateFlowDefinition(flow({ storeAs: '' })))).toContain('FREE_TEXT_STOREAS_EMPTY'))
  it('nextNodeId a inexistente → NODE_REF_NOT_FOUND', () => expect(codes(validateFlowDefinition(flow({ nextNodeId: 'no_existe' })))).toContain('NODE_REF_NOT_FOUND'))
})

describe('validateFlowDefinition — assignment en cierres/free_text', () => {
  it('text_message con assignment inválido → ASSIGNMENT_INVALID', () => {
    const flow = validFlow()
    ;(flow.nodes.closing as { assignment?: unknown }).assignment = { mode: 'executive', executiveId: '' }
    expect(codes(validateFlowDefinition(flow))).toContain('ASSIGNMENT_INVALID')
  })
  it('text_message con assignment válido → sin errores', () => {
    const flow = validFlow()
    ;(flow.nodes.closing as { assignment?: unknown }).assignment = { mode: 'manual' }
    expect(validateFlowDefinition(flow).filter(i => (i.severity ?? 'error') === 'error')).toEqual([])
  })
  it('free_text con assignment inválido → ASSIGNMENT_INVALID', () => {
    const flow = validFlow()
    flow.nodes.capture = { id: 'capture', type: 'free_text', body: '¿Comentario?', storeAs: 'com', assignment: { mode: 'pool', selector: { kind: 'coverage', attribute: '', value: '{{answers.estado}}' }, strategy: 'round_robin' } }
    ;(flow.nodes.welcome as { transitions?: Record<string,string> }).transitions = { comprar: 'capture' }
    expect(codes(validateFlowDefinition(flow))).toContain('ASSIGNMENT_INVALID')
  })
})

describe('validateFlowDefinition — avisos de asignación (warnings)', () => {
  it('rama terminal sin asignación → BRANCH_WITHOUT_ASSIGNMENT (warning)', () => {
    const flow = validFlow()
    const w = validateFlowDefinition(flow).find(i => i.code === 'BRANCH_WITHOUT_ASSIGNMENT')
    expect(w).toBeDefined(); expect(w!.severity).toBe('warning')
  })
  it('rama terminal CON assignment en el cierre → sin warning', () => {
    const flow = validFlow()
    ;(flow.nodes.closing as { assignment?: unknown }).assignment = { mode: 'manual' }
    expect(validateFlowDefinition(flow).filter(i => i.severity === 'warning')).toEqual([])
  })
  it('hijo redefine cuando el ancestro ya la tiene → ASSIGNMENT_REDUNDANT (warning)', () => {
    const flow = validFlow()
    ;(flow.nodes.closing as { assignment?: unknown }).assignment = { mode: 'manual' }
    flow.nodes.closing2 = { id: 'closing2', type: 'text_message', body: 'Fin', assignment: { mode: 'manual' } }
    ;(flow.nodes.closing as { nextNodeId?: string }).nextNodeId = 'closing2'
    const r = validateFlowDefinition(flow).find(i => i.code === 'ASSIGNMENT_REDUNDANT' && i.field.includes('closing2'))
    expect(r).toBeDefined(); expect(r!.severity).toBe('warning')
  })
  it('text_input con assignment (default) y transiciones parciales → sin warning', () => {
    const flow = validFlow()
    flow.nodes.ask = { id: 'ask', type: 'text_input', body: '¿Estado?', storeAs: 'estado', matcher: { dictionaryId: 'd1' }, transitions: { jalisco: 'closing' }, assignment: { mode: 'manual' } }
    ;(flow.nodes.welcome as { transitions?: Record<string,string> }).transitions = { comprar: 'ask' }
    expect(validateFlowDefinition(flow).filter(i => i.severity === 'warning')).toEqual([])
  })
  it('text_input con SOLO assignmentOverrides (sin default) → rama sin override avisa', () => {
    const flow = validFlow()
    flow.nodes.ask = { id: 'ask', type: 'text_input', body: '¿Estado?', storeAs: 'estado', matcher: { dictionaryId: 'd1' }, transitions: { jalisco: 'closing', nuevo_leon: 'closing_nl' }, assignmentOverrides: { jalisco: { mode: 'manual' } } }
    flow.nodes.closing_nl = { id: 'closing_nl', type: 'text_message', body: 'Fin NL' }
    ;(flow.nodes.welcome as { transitions?: Record<string,string> }).transitions = { comprar: 'ask' }
    expect(codes(validateFlowDefinition(flow))).toContain('BRANCH_WITHOUT_ASSIGNMENT')
  })
})

describe('validateFlowDefinition — list_message', () => {
  function listFlow(over: Partial<Record<string, unknown>> = {}): FlowDefinition {
    return {
      nodes: {
        list: {
          id: 'list',
          type: 'list_message',
          body: '¿Qué te interesa?',
          buttonText: 'Ver opciones',
          rows: [
            { id: 'r1', title: 'Maquillaje', description: 'Labiales, bases' },
            { id: 'r2', title: 'Skincare' },
          ],
          transitions: { r1: 'closing', r2: 'closing' },
          onFreeText: 'reprompt',
          ...over,
        },
        closing: { id: 'closing', type: 'text_message', body: '¡Gracias!' },
      },
    }
  }

  it('list_message válido → []', () => {
    expect(errors(validateFlowDefinition(listFlow()))).toEqual([])
  })
  it('list_message como entry node es válido', () => {
    const flow: FlowDefinition = {
      entryNodeId: 'list',
      nodes: {
        list: {
          id: 'list', type: 'list_message', body: '¿?', buttonText: 'Ver opciones',
          rows: [{ id: 'r1', title: 'A' }], transitions: { r1: 'closing' }, onFreeText: 'reprompt',
        },
        closing: { id: 'closing', type: 'text_message', body: 'g' },
      },
    }
    expect(errors(validateFlowDefinition(flow))).toEqual([])
  })
  it('list_message con header y footer → válido', () => {
    expect(errors(validateFlowDefinition(listFlow({ header: 'Título', footer: 'Pie' })))).toEqual([])
  })
  it('body vacío → LIST_BODY_EMPTY', () => {
    expect(codes(validateFlowDefinition(listFlow({ body: '' })))).toContain('LIST_BODY_EMPTY')
  })
  it('buttonText vacío → LIST_BUTTON_TEXT_EMPTY', () => {
    expect(codes(validateFlowDefinition(listFlow({ buttonText: '' })))).toContain('LIST_BUTTON_TEXT_EMPTY')
  })
  it('rows vacío → LIST_ROWS_EMPTY', () => {
    expect(codes(validateFlowDefinition(listFlow({ rows: [] })))).toContain('LIST_ROWS_EMPTY')
  })
  it('rows con 11 elementos → LIST_ROWS_TOO_MANY', () => {
    const rows = Array.from({ length: 11 }, (_, i) => ({ id: `r${i + 1}`, title: `Opción ${i + 1}` }))
    expect(codes(validateFlowDefinition(listFlow({ rows })))).toContain('LIST_ROWS_TOO_MANY')
  })
  it('row con title vacío → LIST_ROW_TITLE_EMPTY', () => {
    const rows = [{ id: 'r1', title: '' }]
    expect(codes(validateFlowDefinition(listFlow({ rows })))).toContain('LIST_ROW_TITLE_EMPTY')
  })
  it('row con id duplicado → LIST_ROW_ID_DUPLICATE', () => {
    const rows = [{ id: 'r1', title: 'A' }, { id: 'r1', title: 'B' }]
    expect(codes(validateFlowDefinition(listFlow({ rows })))).toContain('LIST_ROW_ID_DUPLICATE')
  })
  it('transition a nodo inexistente → NODE_REF_NOT_FOUND', () => {
    expect(codes(validateFlowDefinition(listFlow({ transitions: { r1: 'no_existe' } })))).toContain('NODE_REF_NOT_FOUND')
  })
  it('row sin destino → BRANCH_NOT_TERMINATED', () => {
    const flow: FlowDefinition = {
      nodes: {
        list: {
          id: 'list', type: 'list_message', body: '¿?', buttonText: 'Ver opciones',
          rows: [{ id: 'r1', title: 'A' }], transitions: {}, onFreeText: 'reprompt',
        },
      },
    }
    expect(codes(validateFlowDefinition(flow))).toContain('BRANCH_NOT_TERMINATED')
  })
  it('onFreeText distinto de reprompt → ON_FREE_TEXT_UNSUPPORTED', () => {
    expect(codes(validateFlowDefinition(listFlow({ onFreeText: 'skip' })))).toContain('ON_FREE_TEXT_UNSUPPORTED')
  })
  it('body con más de 1024 chars → LIST_BODY_TOO_LONG', () => {
    expect(codes(validateFlowDefinition(listFlow({ body: 'x'.repeat(1025) })))).toContain('LIST_BODY_TOO_LONG')
  })
  it('buttonText con más de 20 chars → LIST_BUTTON_TEXT_TOO_LONG', () => {
    expect(codes(validateFlowDefinition(listFlow({ buttonText: 'x'.repeat(21) })))).toContain('LIST_BUTTON_TEXT_TOO_LONG')
  })
  it('header con más de 60 chars → LIST_HEADER_TOO_LONG', () => {
    expect(codes(validateFlowDefinition(listFlow({ header: 'x'.repeat(61) })))).toContain('LIST_HEADER_TOO_LONG')
  })
  it('footer con más de 60 chars → LIST_FOOTER_TOO_LONG', () => {
    expect(codes(validateFlowDefinition(listFlow({ footer: 'x'.repeat(61) })))).toContain('LIST_FOOTER_TOO_LONG')
  })
  it('row.title con más de 24 chars → LIST_ROW_TITLE_TOO_LONG', () => {
    const rows = [{ id: 'r1', title: 'x'.repeat(25) }]
    expect(codes(validateFlowDefinition(listFlow({ rows })))).toContain('LIST_ROW_TITLE_TOO_LONG')
  })
  it('row.description con más de 72 chars → LIST_ROW_DESCRIPTION_TOO_LONG', () => {
    const rows = [{ id: 'r1', title: 'A', description: 'x'.repeat(73) }]
    expect(codes(validateFlowDefinition(listFlow({ rows })))).toContain('LIST_ROW_DESCRIPTION_TOO_LONG')
  })
  it('entryNodeId apuntando a list_message → válido', () => {
    const flow = { entryNodeId: 'list', nodes: { list: { id: 'list', type: 'list_message', body: '¿?', buttonText: 'V', rows: [{ id: 'r1', title: 'A' }], transitions: { r1: 'closing' }, onFreeText: 'reprompt' }, closing: { id: 'closing', type: 'text_message', body: 'g' } } }
    expect(errors(validateFlowDefinition(flow))).toEqual([])
  })
  it('entryNodeId apuntando a text_message → ENTRY_NODE_INVALID', () => {
    const flow = { entryNodeId: 'closing', nodes: { list: { id: 'list', type: 'list_message', body: '¿?', buttonText: 'V', rows: [{ id: 'r1', title: 'A' }], transitions: { r1: 'closing' }, onFreeText: 'reprompt' }, closing: { id: 'closing', type: 'text_message', body: 'g' } } }
    expect(codes(validateFlowDefinition(flow))).toContain('ENTRY_NODE_INVALID')
  })
  it('ciclo que incluye list_message → CYCLE', () => {
    const flow: FlowDefinition = {
      nodes: {
        list: { id: 'list', type: 'list_message', body: 'A', buttonText: 'V', rows: [{ id: 'r1', title: 'X' }], transitions: { r1: 'list2' }, onFreeText: 'reprompt' },
        list2: { id: 'list2', type: 'list_message', body: 'B', buttonText: 'V', rows: [{ id: 'r1', title: 'Y' }], transitions: { r1: 'list' }, onFreeText: 'reprompt' },
      },
    }
    expect(codes(validateFlowDefinition(flow))).toContain('CYCLE')
  })
  it('list_message como entry con ciclo → CYCLE', () => {
    const flow: FlowDefinition = {
      entryNodeId: 'list',
      nodes: {
        list: { id: 'list', type: 'list_message', body: 'A', buttonText: 'V', rows: [{ id: 'r1', title: 'X' }], transitions: { r1: 'closing' }, onFreeText: 'reprompt' },
        closing: { id: 'closing', type: 'text_message', body: 'g', nextNodeId: 'list' },
      },
    }
    expect(codes(validateFlowDefinition(flow))).toContain('CYCLE')
  })
  it('rama terminal (row → text_message sin next) sin asignación → BRANCH_WITHOUT_ASSIGNMENT (warning)', () => {
    const flow = listFlow()
    const w = validateFlowDefinition(flow).find(i => i.code === 'BRANCH_WITHOUT_ASSIGNMENT')
    expect(w).toBeDefined(); expect(w!.severity).toBe('warning')
  })
  it('list_message con asignación heredada que llega a text_message con asignación propia → ASSIGNMENT_REDUNDANT (warning)', () => {
    const flow = listFlow()
    ;(flow.nodes.closing as { assignment?: unknown }).assignment = { mode: 'manual' }
    flow.nodes.closing2 = { id: 'closing2', type: 'text_message', body: 'Fin', assignment: { mode: 'manual' } }
    ;(flow.nodes.closing as { nextNodeId?: string }).nextNodeId = 'closing2'
    const r = validateFlowDefinition(flow).find(i => i.code === 'ASSIGNMENT_REDUNDANT' && i.field.includes('closing2'))
    expect(r).toBeDefined(); expect(r!.severity).toBe('warning')
  })
})

describe('validateFlowDefinition — claves storeAs', () => {
  function flowWithStoreAs(storeAsByNode: Record<string, string>): FlowDefinition {
    const flow = validFlow()
    flow.nodes.ask = {
      id: 'ask',
      type: 'text_input',
      body: '¿De qué estado nos contactas?',
      storeAs: storeAsByNode.ask ?? 'estado',
      matcher: { dictionaryId: 'dict-1' },
      transitions: {},
      fallback: 'reprompt',
    }
    ;(flow.nodes.welcome as { transitions: Record<string, string> }).transitions = { comprar: 'ask' }
    ;(flow.nodes.ask as { defaultTransition?: string }).defaultTransition = 'closing'
    if (storeAsByNode.capture !== undefined) {
      flow.nodes.capture = {
        id: 'capture',
        type: 'free_text',
        body: 'Cuéntanos más',
        storeAs: storeAsByNode.capture,
        nextNodeId: 'closing',
      }
      ;(flow.nodes.ask as { defaultTransition?: string }).defaultTransition = 'capture'
    }
    return flow
  }

  it('claves distintas y válidas no generan issues de storeAs', () => {
    const storeAsCodes = validateFlowDefinition(flowWithStoreAs({ ask: 'estado', capture: 'experiencia' }))
      .filter((i) => i.code.startsWith('STOREAS_'))
    expect(storeAsCodes).toEqual([])
  })

  it('clave repetida entre dos nodos → STOREAS_DUPLICATE (warning)', () => {
    const issues = validateFlowDefinition(flowWithStoreAs({ ask: 'respuesta', capture: 'respuesta' }))
    const dup = issues.find((i) => i.code === 'STOREAS_DUPLICATE')
    expect(dup).toBeDefined()
    expect(dup!.severity).toBe('warning')
    expect(dup!.message).toContain('respuesta')
  })

  it('clave con acento o guion → STOREAS_INVALID_FORMAT (error)', () => {
    for (const bad of ['estadó', 'de-que-estado', 'de que estado']) {
      const issues = validateFlowDefinition(flowWithStoreAs({ ask: bad }))
      expect(codes(issues)).toContain('STOREAS_INVALID_FORMAT')
      expect(errors(issues).map((i) => i.code)).toContain('STOREAS_INVALID_FORMAT')
    }
  })

  it('clave igual a un id de nodo → STOREAS_NODE_ID_COLLISION (warning)', () => {
    const issues = validateFlowDefinition(flowWithStoreAs({ ask: 'closing' }))
    const collision = issues.find((i) => i.code === 'STOREAS_NODE_ID_COLLISION')
    expect(collision).toBeDefined()
    expect(collision!.severity).toBe('warning')
  })
})
