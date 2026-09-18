import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { FlowEditor } from './FlowEditor'
import { newInteractiveNode, newTextInputNode, type FlowDefinition, type InteractiveButtonsNode } from './flowModel'

vi.mock('@/lib/api/matcher-dictionaries', () => ({
  fetchDictionaries: vi.fn(async () => [
    { id: 'd1', slug: 'estados-de-mexico', name: 'Estados de México', categories: [{ id: 'jalisco', label: 'Jalisco', aliases: ['jalisco', 'guadalajara'] }, { id: 'nuevo_leon', label: 'Nuevo León', aliases: ['nuevo leon', 'monterrey'] }], isSystem: true },
  ]),
}))
vi.mock('@/lib/api/executives', () => ({
  fetchExecutives: vi.fn(async () => []),
}))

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
describe('FlowEditor — text_input', () => {
  function flowWithTextInput(): FlowDefinition {
    return {
      nodes: {
        welcome: {
          id: 'welcome', type: 'interactive_buttons', body: '¿?',
          buttons: [{ id: 'cotizar', title: 'Cotizar' }],
          transitions: { cotizar: 'ask_estado' },
          onFreeText: 'reprompt' as const,
        },
        ask_estado: { ...newTextInputNode('ask_estado', '¿De qué estado nos escribes?'), matcher: { dictionaryId: 'd1' } },
      },
    } as unknown as FlowDefinition
  }

  function renderWithProviders(value: FlowDefinition, onChange: (n: FlowDefinition) => void = () => {}) {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <FlowEditor value={value} onChange={onChange} />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it('muestra el prompt, el selector de diccionario y la caja de asignación', async () => {
    renderWithProviders(flowWithTextInput())
    expect(screen.getByDisplayValue('¿De qué estado nos escribes?')).toBeInTheDocument()
    expect(screen.getByText('Asignación')).toBeInTheDocument()
    // el diccionario se carga async
    const dictSelect = await screen.findByLabelText('Diccionario')
    expect(dictSelect).toBeInTheDocument()
  })

  it('al elegir modo "Pool por cobertura" llama a onChange con assignment pool', async () => {
    let next: FlowDefinition | undefined
    renderWithProviders(flowWithTextInput(), (n) => (next = n))
    await screen.findByLabelText('Diccionario')
    fireEvent.click(screen.getByRole('button', { name: 'Pool por cobertura' }))
    const node = (next as FlowDefinition).nodes.ask_estado as { assignment?: { mode: string } }
    expect(node.assignment?.mode).toBe('pool')
  })

  it('por defecto no muestra todas las categorías; muestra destino general y checkbox de excepciones', async () => {
    renderWithProviders(flowWithTextInput())
    await screen.findByText('Destino (cualquier categoría detectada)')
    expect(screen.queryByText('Jalisco')).not.toBeInTheDocument()
  })

  it('al marcar el checkbox de excepciones aparece el CategoryPicker buscador', async () => {
    renderWithProviders(flowWithTextInput())
    await screen.findByLabelText('Diccionario')
    const checkbox = await screen.findByRole('checkbox')
    fireEvent.click(checkbox)
    expect(await screen.findByPlaceholderText('Busca categorías para darles un destino especial…')).toBeInTheDocument()
  })

  it('free_text: muestra prompt, storeAs y selector Continuar a', async () => {
    renderWithProviders({
      nodes: {
        welcome: { id: 'welcome', type: 'interactive_buttons', body: '¿?', buttons: [{ id: 'cotizar', title: 'Cotizar' }], transitions: { cotizar: 'capture' }, onFreeText: 'reprompt' as const },
        capture: { id: 'capture', type: 'free_text', body: '¿Cómo te llamas?', storeAs: 'nombre', nextNodeId: 'closing' },
        closing: { id: 'closing', type: 'text_message', body: 'Gracias {{answers.nombre}}' },
      },
    } as unknown as FlowDefinition)
    await screen.findByDisplayValue('¿Cómo te llamas?')
    expect(screen.getByText('Continuar a')).toBeInTheDocument()
    expect(screen.getByDisplayValue('nombre')).toBeInTheDocument()
  })

  it('free_text: al pulsar "Captura libre" en un botón sin destino crea un nodo free_text', async () => {
    let next: FlowDefinition | undefined
    renderWithProviders(
      { nodes: { welcome: { id: 'welcome', type: 'interactive_buttons', body: '¿?', buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: '' }, onFreeText: 'reprompt' as const } } } as unknown as FlowDefinition,
      (n) => (next = n),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Captura libre' }))
    const parent = (next as FlowDefinition).nodes.welcome as { transitions: Record<string, string> }
    const targetId = parent.transitions.b1
    expect(targetId).not.toBe('')
    expect((next as FlowDefinition).nodes[targetId].type).toBe('free_text')
  })


  it('convergencia: dos botones al mismo nodo se colapsan independientemente', async () => {
    const flow = {
      nodes: {
        welcome: {
          id: 'welcome', type: 'interactive_buttons', body: '¿?',
          buttons: [{ id: 'mas', title: 'mas de 1000' }, { id: 'menos', title: 'menos de 1000' }],
          transitions: { mas: 'ubicacion', menos: 'ubicacion' },
          onFreeText: 'reprompt' as const,
        },
        ubicacion: { id: 'ubicacion', type: 'text_input', body: '¿De qué estado?', storeAs: 'estado', matcher: { dictionaryId: 'd1' }, transitions: {}, fallback: 'reprompt' as const },
      },
    } as unknown as FlowDefinition
    renderWithProviders(flow)
    await screen.findByLabelText('Diccionario')
    // 3 chevrons "Colapsar": welcome + 2 ocurrencias de ubicacion
    expect(screen.getAllByLabelText('Colapsar')).toHaveLength(3)
    // colapsa la primera ocurrencia de ubicacion (índice 1; [0] es welcome)
    fireEvent.click(screen.getAllByLabelText('Colapsar')[1])
    // independientes: welcome + la 2a ocurrencia siguen "Colapsar"; solo la 1a pasa a "Expandir"
    expect(screen.getAllByLabelText('Colapsar')).toHaveLength(2)
    expect(screen.getAllByLabelText('Expandir')).toHaveLength(1)
  })

  it('al elegir Pool por cobertura, el atributo toma una dimensión existente de los ejecutivos', async () => {
    let next: FlowDefinition | undefined
    renderWithProviders(flowWithTextInput(), (n) => (next = n))
    await screen.findByLabelText('Diccionario')
    fireEvent.click(screen.getByRole('button', { name: 'Pool por cobertura' }))
    const directive = (next as FlowDefinition).nodes.ask_estado as { assignment?: { selector: { attribute: string } } }
    expect(directive.assignment?.selector.attribute).toBe('states')
  })
})

describe('FlowEditor — asignación en cierre y captura libre', () => {
  function renderWithProviders(value: FlowDefinition, onChange: (n: FlowDefinition) => void = () => {}) {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <FlowEditor value={value} onChange={onChange} />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it('ClosingCard permite setear asignación manual', () => {
    let next: FlowDefinition | undefined
    const flow = {
      nodes: {
        welcome: { id: 'welcome', type: 'interactive_buttons', body: 'Hola', buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: 'closing' }, onFreeText: 'reprompt' as const },
        closing: { id: 'closing', type: 'text_message', body: 'Fin' },
      },
    } as unknown as FlowDefinition
    renderWithProviders(flow, (n) => (next = n))
    fireEvent.click(screen.getByRole('button', { name: 'Pendiente manual' }))
    const closing = (next as FlowDefinition).nodes.closing as { assignment?: { mode: string } }
    expect(closing.assignment?.mode).toBe('manual')
  })

  it('un nodo que hereda asignación muestra "Heredada" (read-only)', () => {
    const flow = {
      nodes: {
        welcome: { id: 'welcome', type: 'interactive_buttons', body: 'Hola', buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: 'closing' }, onFreeText: 'reprompt' as const },
        closing: { id: 'closing', type: 'text_message', body: 'Fin', nextNodeId: 'closing2', assignment: { mode: 'manual' } },
        closing2: { id: 'closing2', type: 'text_message', body: 'Fin 2' },
      },
    } as unknown as FlowDefinition
    renderWithProviders(flow)
    const card2 = screen.getByTestId('card-closing2')
    expect(within(card2).getByText(/Heredada/i)).toBeInTheDocument()
    expect(within(card2).queryByRole('button', { name: 'Pendiente manual' })).not.toBeInTheDocument()
  })

  it('un warning pinta la card amarillo (no destructivo)', () => {
    const flow = {
      nodes: {
        welcome: { id: 'welcome', type: 'interactive_buttons', body: 'Hola', buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: 'closing' }, onFreeText: 'reprompt' as const },
        closing: { id: 'closing', type: 'text_message', body: 'Fin' },
      },
    } as unknown as FlowDefinition
    renderWithProviders(flow)
    const card = screen.getByTestId('card-closing')
    expect(card.className).toMatch(/border-warning/)
    expect(card.className).not.toMatch(/border-destructive/)
  })
})