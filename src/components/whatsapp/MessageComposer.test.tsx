import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MessageComposer } from './MessageComposer'
import * as whatsappApi from '@/lib/api/whatsapp'
import { useAuthStore } from '@/store/authStore'

vi.mock('@/lib/api/whatsapp', () => ({
  sendMessage: vi.fn(),
  listTemplates: vi.fn(async () => []),
  syncTemplates: vi.fn(async () => ({ synced: 0 })),
  sendTemplateMessage: vi.fn(),
}))

function renderComposer() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <MessageComposer conversationId="c1" />
    </QueryClientProvider>,
  )
}

function setUser(perms: string[]) {
  useAuthStore.setState({
    user: { id: 'u1', name: 'A', email: 'a@b.com', roles: [], permissions: perms },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: null })
  vi.mocked(whatsappApi.sendMessage).mockResolvedValue({
    providerMessageId: 'pm1',
    conversationId: 'c1',
  })
})

describe('MessageComposer — permiso leads.attend', () => {
  it('con leads.attend renderiza textarea y botón de envío', () => {
    setUser(['leads.attend'])
    renderComposer()
    expect(screen.getByPlaceholderText(/escribe un mensaje/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /enviar mensaje/i })).toBeInTheDocument()
  })

  it('sin leads.attend no renderiza nada', () => {
    setUser([])
    const { container } = renderComposer()
    expect(container.firstChild).toBeNull()
  })

  it('escribir y enviar llama a sendMessage', async () => {
    setUser(['leads.attend'])
    const user = userEvent.setup()
    renderComposer()

    const textarea = screen.getByPlaceholderText(/escribe un mensaje/i)
    await user.type(textarea, 'Hola lead')
    await user.click(screen.getByRole('button', { name: /enviar mensaje/i }))

    await waitFor(() =>
      expect(whatsappApi.sendMessage).toHaveBeenCalledWith({
        conversationId: 'c1',
        text: 'Hola lead',
      }),
    )
  })
})
describe('MessageComposer — ventana de 24 h', () => {
  function renderWithWindow(window: Parameters<typeof MessageComposer>[0]['messagingWindow']) {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    return render(
      <QueryClientProvider client={qc}>
        <MessageComposer conversationId="c1" leadId="l1" messagingWindow={window} />
      </QueryClientProvider>,
    )
  }

  const closed = {
    status: 'closed' as const,
    lastInboundAt: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    remainingMs: 0,
  }

  const open = {
    status: 'open' as const,
    lastInboundAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
    remainingMs: 5 * 60 * 60 * 1000,
  }

  it('ventana cerrada → textarea y botón deshabilitados, sin llamar a sendMessage', async () => {
    setUser(['leads.attend'])
    const user = userEvent.setup()
    renderWithWindow(closed)

    const textarea = screen.getByPlaceholderText(/la ventana de 24 h se cerró/i)
    expect(textarea).toBeDisabled()
    expect(screen.getByRole('button', { name: /enviar mensaje/i })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /enviar mensaje/i }))
    expect(whatsappApi.sendMessage).not.toHaveBeenCalled()
  })

  it('ventana cerrada → muestra el banner de aviso', () => {
    setUser(['leads.attend'])
    renderWithWindow(closed)
    expect(screen.getByRole('status')).toHaveTextContent(/plantilla aprobada/i)
  })

  it('ventana abierta → permite escribir y enviar', async () => {
    setUser(['leads.attend'])
    const user = userEvent.setup()
    renderWithWindow(open)

    const textarea = screen.getByPlaceholderText(/escribe un mensaje/i)
    expect(textarea).not.toBeDisabled()
    await user.type(textarea, 'Hola lead')
    await user.click(screen.getByRole('button', { name: /enviar mensaje/i }))

    await waitFor(() => expect(whatsappApi.sendMessage).toHaveBeenCalledOnce())
  })

  it('sin messagingWindow → no bloquea (compatibilidad)', () => {
    setUser(['leads.attend'])
    renderComposer()
    expect(screen.getByPlaceholderText(/escribe un mensaje/i)).not.toBeDisabled()
  })
})

describe('MessageComposer — botón de plantilla (re-engagement)', () => {
  const closed = {
    status: 'closed' as const,
    lastInboundAt: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    remainingMs: 0,
  }

  it('ventana cerrada → muestra botón "Enviar plantilla"; al abrirlo aparece el picker', async () => {
    setUser(['leads.attend', 'whatsapp_templates.send'])
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    render(
      <QueryClientProvider client={qc}>
        <MessageComposer conversationId="c1" leadId="l1" messagingWindow={closed} />
      </QueryClientProvider>,
    )
    const user = userEvent.setup()
    const button = screen.getByRole('button', { name: /enviar plantilla/i })
    expect(button).toBeInTheDocument()
    await user.click(button)
    expect(screen.getByRole('dialog', { name: /enviar plantilla de whatsapp/i })).toBeInTheDocument()
  })

  it('ventana abierta → NO muestra el botón de plantilla', () => {
    setUser(['leads.attend'])
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    render(
      <QueryClientProvider client={qc}>
        <MessageComposer
          conversationId="c1"
          leadId="l1"
          messagingWindow={{
            status: 'open',
            lastInboundAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
            remainingMs: 5 * 60 * 60 * 1000,
          }}
        />
      </QueryClientProvider>,
    )
    expect(screen.queryByRole('button', { name: /enviar plantilla/i })).toBeNull()
  })

  it('leads.attend SIN whatsapp_templates.send → no aparece la barra de plantilla aunque la ventana esté cerrada', () => {
    setUser(['leads.attend'])
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    render(
      <QueryClientProvider client={qc}>
        <MessageComposer
          conversationId="c1"
          leadId="l1"
          messagingWindow={{
            status: 'closed',
            lastInboundAt: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(),
            expiresAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
            remainingMs: 0,
          }}
        />
      </QueryClientProvider>,
    )
    expect(screen.queryByRole('button', { name: /enviar plantilla/i })).toBeNull()
  })
})
