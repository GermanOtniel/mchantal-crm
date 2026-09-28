import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { FlowEditor } from './FlowEditor'
import { newInteractiveNode, newTextInputNode, newListMessageNode, type FlowDefinition, type InteractiveButtonsNode, type ListMessageNode } from './flowModel'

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

  it('empty state: bienvenida con botones crea nodo interactive_buttons', () => {
    let next: FlowDefinition | undefined
    render(<FlowEditor value={{ nodes: {} } as unknown as FlowDefinition} onChange={(n) => (next = n)} />)
    fireEvent.click(screen.getByRole('button', { name: /Bienvenida con botones/ }))
    const nodes = (next as FlowDefinition).nodes
    expect(nodes.welcome).toBeDefined()
    expect((nodes.welcome as InteractiveButtonsNode).type).toBe('interactive_buttons')
    expect((next as FlowDefinition).entryNodeId).toBe('welcome')
  })

  it('empty state: bienvenida con lista crea nodo list_message', () => {
    let next: FlowDefinition | undefined
    render(<FlowEditor value={{ nodes: {} } as unknown as FlowDefinition} onChange={(n) => (next = n)} />)
    fireEvent.click(screen.getByRole('button', { name: /Bienvenida con lista/ }))
    const nodes = (next as unknown as FlowDefinition).nodes
    expect(nodes.welcome).toBeDefined()
    expect((nodes.welcome as ListMessageNode).type).toBe('list_message')
    expect((next as unknown as FlowDefinition).entryNodeId).toBe('welcome')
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

describe('FlowEditor — list_message', () => {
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

  function listFlow(): FlowDefinition {
    return {
      entryNodeId: 'list',
      nodes: {
        list: {
          ...newListMessageNode('list', '¿Qué te interesa?'),
        },
      },
    } as unknown as FlowDefinition
  }

  it('muestra ListCard con badge "Lista"', () => {
    const { container } = renderWithProviders(listFlow())
    const card = screen.getByTestId('card-list')
    expect(within(card).getByText('Lista')).toBeInTheDocument()
  })

  it('muestra el body en un textarea', () => {
    renderWithProviders(listFlow())
    expect(screen.getByDisplayValue('¿Qué te interesa?')).toBeInTheDocument()
  })

  it('muestra buttonText en un input', () => {
    renderWithProviders(listFlow())
    expect(screen.getByDisplayValue('Ver opciones')).toBeInTheDocument()
  })

  it('escribir en el body actualiza el nodo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    const bodyTextarea = screen.getByDisplayValue('¿Qué te interesa?')
    fireEvent.change(bodyTextarea, { target: { value: '¿Qué quieres comprar?' } })
    const list = (next as FlowDefinition).nodes.list as { body: string }
    expect(list.body).toBe('¿Qué quieres comprar?')
  })

  it('escribir en buttonText actualiza el nodo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    const btnInput = screen.getByDisplayValue('Ver opciones')
    fireEvent.change(btnInput, { target: { value: 'Elegir' } })
    const list = (next as FlowDefinition).nodes.list as { buttonText: string }
    expect(list.buttonText).toBe('Elegir')
  })

  it('escribir en header actualiza el nodo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    const headerInput = screen.getByPlaceholderText('Título (opcional)')
    fireEvent.change(headerInput, { target: { value: 'Catálogo' } })
    const list = (next as FlowDefinition).nodes.list as { header?: string }
    expect(list.header).toBe('Catálogo')
  })

  it('escribir en footer actualiza el nodo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    const footerInput = screen.getByPlaceholderText('Pie (opcional)')
    fireEvent.change(footerInput, { target: { value: 'Gracias' } })
    const list = (next as FlowDefinition).nodes.list as { footer?: string }
    expect(list.footer).toBe('Gracias')
  })

  it('muestra rows con input de título y descripción', () => {
    renderWithProviders(listFlow())
    expect(screen.getByDisplayValue('Opción 1')).toBeInTheDocument()
  })

  it('escribir el título de una row actualiza el nodo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    const titleInput = screen.getByDisplayValue('Opción 1')
    fireEvent.change(titleInput, { target: { value: 'Maquillaje' } })
    const list = (next as FlowDefinition).nodes.list as { rows: { id: string; title: string }[] }
    expect(list.rows[0].title).toBe('Maquillaje')
  })

  it('botón "Agregar opción" agrega una row', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    fireEvent.click(screen.getByRole('button', { name: /Agregar opción/ }))
    const list = (next as FlowDefinition).nodes.list as { rows: { id: string }[] }
    expect(list.rows).toHaveLength(2)
  })

  it('botón "Agregar opción" se deshabilita cuando hay 10 rows', () => {
    const flow = listFlow()
    const list = flow.nodes.list as { rows: { id: string; title: string }[] }
    while (list.rows.length < 10) {
      list.rows.push({ id: `r${list.rows.length + 1}`, title: `Opción ${list.rows.length + 1}` })
    }
    renderWithProviders(flow)
    expect(screen.getByRole('button', { name: /Agregar opción/ })).toBeDisabled()
  })

  it('muestra contador N/10', () => {
    renderWithProviders(listFlow())
    expect(screen.getByText('1/10')).toBeInTheDocument()
  })

  it('eliminar row funciona con callback', () => {
    let next: FlowDefinition | undefined
    const flow = listFlow()
    const list = flow.nodes.list as { rows: { id: string; title: string }[] }
    list.rows.push({ id: 'r2', title: 'Skincare' })
    renderWithProviders(flow, (n) => (next = n))
    const deleteButtons = screen.getAllByLabelText('Eliminar opción')
    fireEvent.click(deleteButtons[0])
    const result = (next as FlowDefinition).nodes.list as { rows: { id: string }[] }
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0].id).toBe('r2')
  })

  it('data-testid card-{node.id} presente', () => {
    renderWithProviders(listFlow())
    expect(screen.getByTestId('card-list')).toBeInTheDocument()
  })

  it('row sin transition muestra botones de opciones de hijo', () => {
    renderWithProviders(listFlow())
    // The row r1 has empty transition → shows child option buttons
    expect(screen.getByRole('button', { name: /Sub-pregunta/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pregunta abierta' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Captura libre' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Mensaje de cierre/ })).toBeInTheDocument()
  })

  it('click en "Sub-pregunta" desde row crea interactive_buttons hijo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    fireEvent.click(screen.getByRole('button', { name: /Sub-pregunta/ }))
    const list = (next as FlowDefinition).nodes.list as { transitions: Record<string, string> }
    const targetId = list.transitions.r1
    expect(targetId).not.toBe('')
    expect((next as FlowDefinition).nodes[targetId].type).toBe('interactive_buttons')
  })

  it('click en "Mensaje de cierre" desde row crea text_message hijo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    fireEvent.click(screen.getByRole('button', { name: /Mensaje de cierre/ }))
    const list = (next as FlowDefinition).nodes.list as { transitions: Record<string, string> }
    const target = (next as FlowDefinition).nodes[list.transitions.r1]
    expect(target.type).toBe('text_message')
  })

  it('click en "Pregunta abierta" desde row crea text_input hijo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    fireEvent.click(screen.getByRole('button', { name: 'Pregunta abierta' }))
    const list = (next as FlowDefinition).nodes.list as { transitions: Record<string, string> }
    expect((next as FlowDefinition).nodes[list.transitions.r1].type).toBe('text_input')
  })

  it('click en "Captura libre" desde row crea free_text hijo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    fireEvent.click(screen.getByRole('button', { name: 'Captura libre' }))
    const list = (next as FlowDefinition).nodes.list as { transitions: Record<string, string> }
    expect((next as FlowDefinition).nodes[list.transitions.r1].type).toBe('free_text')
  })

  it('click en "Lista" desde row crea list_message hijo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders(listFlow(), (n) => (next = n))
    // "Lista" button in the child options
    const listaButton = screen.getByRole('button', { name: /^Lista$/ })
    fireEvent.click(listaButton)
    const list = (next as FlowDefinition).nodes.list as { transitions: Record<string, string> }
    expect((next as FlowDefinition).nodes[list.transitions.r1].type).toBe('list_message')
  })

  it('row con transition válida renderiza el sub-árbol recursivamente', () => {
    const flow = {
      entryNodeId: 'list',
      nodes: {
        list: {
          ...newListMessageNode('list', '¿Qué?'),
          transitions: { r1: 'child' },
        },
        child: newInteractiveNode('child', 'Sub-pregunta'),
      },
    } as unknown as FlowDefinition
    renderWithProviders(flow)
    expect(screen.getByTestId('card-child')).toBeInTheDocument()
  })
})

describe('FlowEditor — "Lista" button en opciones de hijo de otros nodos', () => {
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

  it('interactive_buttons sin transition muestra botón "Lista"', () => {
    renderWithProviders({
      nodes: {
        welcome: { id: 'welcome', type: 'interactive_buttons', body: '¿?', buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: '' }, onFreeText: 'reprompt' as const },
      },
    } as unknown as FlowDefinition)
    expect(screen.getByRole('button', { name: /^Lista$/ })).toBeInTheDocument()
  })

  it('click en "Lista" desde interactive_buttons crea list_message hijo', () => {
    let next: FlowDefinition | undefined
    renderWithProviders({
      nodes: {
        welcome: { id: 'welcome', type: 'interactive_buttons', body: '¿?', buttons: [{ id: 'b1', title: 'Ir' }], transitions: { b1: '' }, onFreeText: 'reprompt' as const },
      },
    } as unknown as FlowDefinition, (n) => (next = n))
    fireEvent.click(screen.getByRole('button', { name: /^Lista$/ }))
    const parent = (next as FlowDefinition).nodes.welcome as { transitions: Record<string, string> }
    const targetId = parent.transitions.b1
    expect(targetId).not.toBe('')
    expect((next as FlowDefinition).nodes[targetId].type).toBe('list_message')
  })
})