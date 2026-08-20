import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as whatsappApi from '@/lib/api/whatsapp'
import { useMessages } from './useMessages'

vi.mock('@/lib/api/whatsapp', async () => {
  const actual = await vi.importActual<typeof whatsappApi>('@/lib/api/whatsapp')
  return {
    ...actual,
    listMessages: vi.fn(),
  }
})

const listMessages = vi.mocked(whatsappApi.listMessages)

beforeEach(() => {
  vi.clearAllMocks()
})

function withClient(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const result = render(
    <QueryClientProvider client={qc}>{ui}</QueryClientProvider>,
  )
  return { qc, ...result }
}

function Probe({ conversationId }: { conversationId: string | undefined }) {
  const q = useMessages(conversationId)
  return (
    <div data-testid="status">{q.isLoading ? 'loading' : 'ready'}</div>
  )
}

describe('useMessages', () => {
  it('llama a listMessages con limit 50 y el conversationId', async () => {
    listMessages.mockResolvedValue({ items: [], nextCursor: null })

    withClient(<Probe conversationId="c1" />)

    await waitFor(() => {
      expect(listMessages).toHaveBeenCalledWith('c1', { limit: 50, cursor: undefined })
    })
  })

  it('no llama a listMessages si conversationId es undefined', async () => {
    listMessages.mockResolvedValue({ items: [], nextCursor: null })

    withClient(<Probe conversationId={undefined} />)

    await waitFor(() => {
      expect(listMessages).not.toHaveBeenCalled()
    })
  })
})