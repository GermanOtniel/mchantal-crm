import { describe, it, expect } from 'vitest'
import {
  validateFlowDefinition,
  validateEntryMessage,
  type FlowDefinition,
} from './flowValidator'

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

describe('validateFlowDefinition', () => {
  it('flujo válido no genera issues', () => {
    expect(validateFlowDefinition(validFlow())).toEqual([])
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
    expect(validateFlowDefinition(flow)).toEqual([])
  })
  it('entryNodeId que apunta a inexistente → ENTRY_NODE_INVALID', () => {
    const flow = { entryNodeId: 'nope', nodes: { welcome: { id: 'welcome', type: 'interactive_buttons', body: '?', buttons: [{ id: 'b1', title: 'X' }], transitions: { b1: 'closing' }, onFreeText: 'reprompt' }, closing: { id: 'closing', type: 'text_message', body: 'g' } } }
    expect(codes(validateFlowDefinition(flow))).toContain('ENTRY_NODE_INVALID')
  })
})
