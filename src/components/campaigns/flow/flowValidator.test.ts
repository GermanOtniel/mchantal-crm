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
