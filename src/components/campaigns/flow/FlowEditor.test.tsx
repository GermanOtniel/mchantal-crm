import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { FlowEditor } from './FlowEditor'
import { newInteractiveNode, type FlowDefinition, type InteractiveButtonsNode } from './flowModel'

function withWelcome(): FlowDefinition {
  return { nodes: { welcome: newInteractiveNode('welcome', 'Hola, ¿qué quieres?') } } as unknown as FlowDefinition
}

describe('FlowEditor', () => {
  it('muestra el body de la bienvenida y sus botones', () => {
    render(<FlowEditor value={withWelcome()} onChange={() => {}} />)
    expect(screen.getByDisplayValue('Hola, ¿qué quieres?')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Opción 1')).toBeInTheDocument()
  })

  it('al pulsar "Sub-pregunta" llama a onChange con una nueva pregunta hija enlazada', () => {
    let next: FlowDefinition | undefined
    render(<FlowEditor value={withWelcome()} onChange={(n) => (next = n)} />)
    fireEvent.click(screen.getByRole('button', { name: /Sub-pregunta/ }))
    expect(next).toBeDefined()
    const parent = (next as FlowDefinition).nodes.welcome as InteractiveButtonsNode
    const targetId = parent.transitions.b1
    expect(targetId).not.toBe('')
    expect((next as FlowDefinition).nodes[targetId].type).toBe('interactive_buttons')
  })

  it('al pulsar "Mensaje de cierre" llama a onChange con una hija text_message sin nextNodeId', () => {
    let next: FlowDefinition | undefined
    render(<FlowEditor value={withWelcome()} onChange={(n) => (next = n)} />)
    fireEvent.click(screen.getByRole('button', { name: /Mensaje de cierre/ }))
    const parent = (next as FlowDefinition).nodes.welcome as InteractiveButtonsNode
    const target = (next as FlowDefinition).nodes[parent.transitions.b1]
    expect(target.type).toBe('text_message')
    expect((target as { nextNodeId?: string }).nextNodeId).toBeUndefined()
  })

  it('muestra issues cuando una rama no termina', () => {
    const flow = {
      nodes: {
        welcome: {
          id: 'welcome', type: 'interactive_buttons', body: '¿?',
          buttons: [{ id: 'comprar', title: 'Comprar' }],
          transitions: { comprar: '' },
          onFreeText: 'reprompt' as const,
        },
      },
    } as unknown as FlowDefinition
    render(<FlowEditor value={flow} onChange={() => {}} />)
    expect(screen.getByText(/no conduce a un cierre/)).toBeInTheDocument()
  })

  it('empty state: "Añadir bienvenida" crea el nodo welcome', () => {
    let next: FlowDefinition | undefined
    render(<FlowEditor value={{ nodes: {} } as unknown as FlowDefinition} onChange={(n) => (next = n)} />)
    fireEvent.click(screen.getByRole('button', { name: /Añadir bienvenida/ }))
    const nodes = (next as FlowDefinition).nodes
    expect(nodes.welcome).toBeDefined()
    expect((nodes.welcome as InteractiveButtonsNode).type).toBe('interactive_buttons')
    expect((next as FlowDefinition).entryNodeId).toBe('welcome')
  })
})