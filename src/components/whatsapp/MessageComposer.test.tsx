import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MessageComposer } from './MessageComposer'
import * as whatsappApi from '@/lib/api/whatsapp'
import { useAuthStore } from '@/store/authStore'

vi.mock('@/lib/api/whatsapp', () => ({
  sendMessage: vi.fn(),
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