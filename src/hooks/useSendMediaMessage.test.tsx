import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as whatsappApi from '@/lib/api/whatsapp'
import { useSendMediaMessage } from './useSendMediaMessage'

vi.mock('@/lib/api/whatsapp', async () => {
  const actual = await vi.importActual<typeof whatsappApi>('@/lib/api/whatsapp')
  return {
    ...actual,
    sendMediaMessage: vi.fn(),
  }
})

const sendMediaMessage = vi.mocked(whatsappApi.sendMediaMessage)

beforeEach(() => {
  vi.clearAllMocks()
})

function Sender({ conversationId, leadId }: { conversationId: string; leadId?: string }) {
  const mutation = useSendMediaMessage(conversationId, leadId)
  return (
    <button
      type="button"
      onClick={() => mutation.mutate({ conversationId, campaignDocumentId: 'doc-1' })}
      data-testid="send-media"
    >
      send-media
    </button>
  )
}

function renderSender(leadId?: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')
  const utils = render(
    <QueryClientProvider client={qc}>
      <Sender conversationId="c1" leadId={leadId} />
    </QueryClientProvider>,
  )
  return { ...utils, invalidateSpy }
}

const invalidatedKeys = (spy: { mock: { calls: unknown[][] } }) =>
  spy.mock.calls.map((call) => (call[0] as { queryKey?: unknown[] } | undefined)?.queryKey?.[0])

describe('useSendMediaMessage', () => {
  it('al enviar el archivo invalida los mensajes de la conversación', async () => {
    sendMediaMessage.mockResolvedValue({ providerMessageId: 'p', conversationId: 'c1' })
    const { getByTestId, invalidateSpy } = renderSender('lead-1')

    getByTestId('send-media').click()

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['whatsapp', 'messages', 'c1'],
      })
    })
  })

  it('invalida leads, unread-count y el lead atendido (el aviso se limpia al responder)', async () => {
    sendMediaMessage.mockResolvedValue({ providerMessageId: 'p', conversationId: 'c1' })
    const { getByTestId, invalidateSpy } = renderSender('lead-1')

    getByTestId('send-media').click()

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['leads'] })
    })
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['unread-count'] })
    })
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['lead', 'lead-1'] })
    })
  })

  it('no invalida un lead concreto cuando no se recibe leadId', async () => {
    sendMediaMessage.mockResolvedValue({ providerMessageId: 'p', conversationId: 'c1' })
    const { getByTestId, invalidateSpy } = renderSender()

    getByTestId('send-media').click()

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['leads'] })
    })
    expect(invalidatedKeys(invalidateSpy)).not.toContain('lead')
  })
})
