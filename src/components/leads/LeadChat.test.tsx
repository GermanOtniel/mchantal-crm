import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { LeadChat } from './LeadChat'
import * as whatsappApi from '@/lib/api/whatsapp'
import { useAuthStore } from '@/store/authStore'

vi.mock('@/lib/api/whatsapp', () => ({
  listMessages: vi.fn(),
  sendMessage: vi.fn(),
}))

vi.mock('@/hooks/useWhatsAppRealtime', () => ({
  useWhatsAppRealtime: () => {},
}))

// jsdom no implementa scrollTo; lo polyfillamos para el auto-scroll de MessageList.
beforeAll(() => {
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = () => {}
  }
})

function renderChat(props: Parameters<typeof LeadChat>[0]) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <LeadChat {...props} />
      </MemoryRouter>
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
})

describe('LeadChat', () => {
  it('con conversationId=null muestra el estado vacío y no renderiza el composer', () => {
    setUser(['leads.attend'])
    renderChat({ conversationId: null, leadId: 'l1' })
    expect(
      screen.getByText(/Este lead no tiene conversación de WhatsApp activa/i),
    ).toBeInTheDocument()
    // No composer → no send button
    expect(screen.queryByRole('button', { name: /enviar mensaje/i })).not.toBeInTheDocument()
  })

  it('con conversationId válido renderiza la lista de mensajes y el composer', async () => {
    setUser(['leads.attend'])
    vi.mocked(whatsappApi.listMessages).mockResolvedValue({
      items: [
        {
          id: 'm1',
          conversationId: 'c1',
          direction: 'inbound',
          providerMessageId: 'p1',
          type: 'text',
          bodyText: 'Hola lead',
          status: 'read',
          sentAt: '2026-08-18T10:00:00Z',
        },
      ],
      nextCursor: null,
    })
    renderChat({ conversationId: 'c1', leadId: 'l1' })
    await waitFor(() => expect(screen.getByText('Hola lead')).toBeInTheDocument())
    expect(
      screen.getByRole('button', { name: /enviar mensaje/i }),
    ).toBeInTheDocument()
  })
})