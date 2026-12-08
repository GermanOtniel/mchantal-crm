import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as whatsappApi from '@/lib/api/whatsapp'
import { useSendMessage } from './useSendMessage'

vi.mock('@/lib/api/whatsapp', async () => {
  const actual = await vi.importActual<typeof whatsappApi>('@/lib/api/whatsapp')
  return {
    ...actual,
    sendMessage: vi.fn(),
  }
})

const sendMessage = vi.mocked(whatsappApi.sendMessage)

beforeEach(() => {
  vi.clearAllMocks()
})

function Sender({ conversationId }: { conversationId: string }) {
  const mutation = useSendMessage(conversationId)
  return (
    <button
      type="button"
      onClick={() => mutation.mutate('hola')}
      data-testid="send"
    >
      send
    </button>
  )
}

describe('useSendMessage', () => {
  it('llama a sendMessage con { conversationId, text }', async () => {
    sendMessage.mockResolvedValue({ providerMessageId: 'p', conversationId: 'c1' })
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

    const { getByTestId } = render(
      <QueryClientProvider client={qc}>
        <Sender conversationId="c1" />
      </QueryClientProvider>,
    )

    getByTestId('send').click()

    await waitFor(() => {
      expect(sendMessage).toHaveBeenCalledWith({ conversationId: 'c1', text: 'hola' })
    })
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['whatsapp', 'messages', 'c1'],
      })
    })
  })

  it('invalida ["leads"] al responder con éxito (panel de notificaciones coherente)', async () => {
    sendMessage.mockResolvedValue({ providerMessageId: 'p', conversationId: 'c1' })
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

    const { getByTestId } = render(
      <QueryClientProvider client={qc}>
        <Sender conversationId="c1" />
      </QueryClientProvider>,
    )

    getByTestId('send').click()

    const called = () =>
      invalidateSpy.mock.calls.some((call) => call[0]?.queryKey?.[0] === 'leads')
    await waitFor(() => {
      expect(sendMessage).toHaveBeenCalled()
    })
    await waitFor(() => {
      expect(called()).toBe(true)
    })
  })

  it('resuelve con { providerMessageId, conversationId } sin message', async () => {
    sendMessage.mockResolvedValue({ providerMessageId: 'p', conversationId: 'c1' })
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    let captured: whatsappApi.SendMessageResult | undefined
    function Probe({ conversationId }: { conversationId: string }) {
      const m = useSendMessage(conversationId)
      return (
        <button
          type="button"
          onClick={async () => {
            captured = await m.mutateAsync('x')
          }}
          data-testid="send"
        >
          send
        </button>
      )
    }

    const { getByTestId } = render(
      <QueryClientProvider client={qc}>
        <Probe conversationId="c1" />
      </QueryClientProvider>,
    )

    getByTestId('send').click()

    await waitFor(() => {
      expect(captured).toEqual({ providerMessageId: 'p', conversationId: 'c1' })
    })
  })
})