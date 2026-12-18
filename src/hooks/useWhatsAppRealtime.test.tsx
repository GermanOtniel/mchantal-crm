import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { useWhatsAppRealtime } from './useWhatsAppRealtime'
import { useAuthStore } from '@/store/authStore'

vi.mock('@microsoft/fetch-event-source', () => ({
  fetchEventSource: vi.fn(),
}))

const mockedFetch = vi.mocked(fetchEventSource)

type SSEOptions = {
  onmessage?: (ctx: { event: string; data: string }) => void
  onclose?: () => void
}

function captureSSEOptions(): SSEOptions {
  const call = mockedFetch.mock.calls.at(-1)
  if (!call) throw new Error('fetchEventSource no fue llamado')
  return call[1] as SSEOptions
}

const conversationPayload = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    conversationId: 'conv-1',
    lastMessageAt: '2026-12-07T20:00:00Z',
    lastMessageDirection: 'outbound',
    needsReply: false,
    leadId: null,
    contactName: 'Cliente',
    contactWaId: '5215500000000',
    ...overrides,
  })

describe('useWhatsAppRealtime (global, sin conversationId)', () => {
  let qc: QueryClient

  function HookHost() {
    useWhatsAppRealtime()
    return null
  }

  beforeEach(() => {
    vi.useFakeTimers()
    qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    mockedFetch.mockImplementation(() => Promise.resolve())

    useAuthStore.setState({
      token: 'tok',
      user: {
        id: 'u1',
        email: 'a@b.c',
        firstName: 'A',
        middleName: null,
        lastName: 'B',
        secondLastName: null,
        fullName: 'A B',
        roles: [{ id: 'r1', name: 'Super', slug: 'super-admin' }],
        permissions: ['leads.attend'],
      },
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
    useAuthStore.setState({ token: null, user: null })
  })

  it('al limpiarse needsReply (respuesta del operador) invalida ["leads"]', async () => {
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

    render(
      <QueryClientProvider client={qc}>
        <HookHost />
      </QueryClientProvider>,
    )

    const opts = captureSSEOptions()
    await act(async () => {
      await opts.onmessage?.({
        event: 'conversation.updated',
        data: conversationPayload({ needsReply: false }),
      })
    })

    const leadsInvalidated = () =>
      invalidateSpy.mock.calls.some((call) => call[0]?.queryKey?.[0] === 'leads')
    expect(leadsInvalidated()).toBe(false)

    await act(async () => {
      await vi.runAllTimersAsync()
    })

    expect(leadsInvalidated()).toBe(true)
  })

  it('al marcarse needsReply (inbound) invalida ["leads"] y ["unread-count"]', async () => {
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

    render(
      <QueryClientProvider client={qc}>
        <HookHost />
      </QueryClientProvider>,
    )

    const opts = captureSSEOptions()
    await act(async () => {
      await opts.onmessage?.({
        event: 'conversation.updated',
        data: conversationPayload({ needsReply: true, lastMessageDirection: 'inbound' }),
      })
    })

    await act(async () => {
      await vi.runAllTimersAsync()
    })

    expect(invalidateSpy.mock.calls.some((c) => c[0]?.queryKey?.[0] === 'leads')).toBe(true)
    expect(
      invalidateSpy.mock.calls.some((c) => c[0]?.queryKey?.[0] === 'unread-count'),
    ).toBe(true)
  })
})

describe('useWhatsAppRealtime — gate de lectura (leads.view)', () => {
  let qc: QueryClient

  function HookHost() {
    useWhatsAppRealtime()
    return null
  }

  function setPermissions(permissions: string[]) {
    useAuthStore.setState({
      token: 'tok',
      user: {
        id: 'u1',
        email: 'a@b.c',
        firstName: 'A',
        middleName: null,
        lastName: 'B',
        secondLastName: null,
        fullName: 'A B',
        roles: [],
        permissions,
      },
    })
  }

  beforeEach(() => {
    qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    mockedFetch.mockReset()
    mockedFetch.mockImplementation(() => Promise.resolve())
  })

  afterEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ token: null, user: null })
  })

  it('con sólo leads.view abre el stream (el visor ve el chat en vivo)', async () => {
    setPermissions(['leads.read', 'leads.read.all', 'leads.view'])
    render(
      <QueryClientProvider client={qc}>
        <HookHost />
      </QueryClientProvider>,
    )
    await act(async () => {
      await Promise.resolve()
    })
    expect(mockedFetch).toHaveBeenCalled()
  })

  it('sin leads.view ni leads.attend no abre el stream', async () => {
    setPermissions(['leads.read'])
    render(
      <QueryClientProvider client={qc}>
        <HookHost />
      </QueryClientProvider>,
    )
    await act(async () => {
      await Promise.resolve()
    })
    expect(mockedFetch).not.toHaveBeenCalled()
  })
})

describe('useWhatsAppRealtime — lead del evento', () => {
  let qc: QueryClient

  function HookHost() {
    useWhatsAppRealtime()
    return null
  }

  beforeEach(() => {
    vi.useFakeTimers()
    qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    mockedFetch.mockImplementation(() => Promise.resolve())
    useAuthStore.setState({
      token: 'tok',
      user: {
        id: 'u1',
        email: 'a@b.c',
        firstName: 'A',
        middleName: null,
        lastName: 'B',
        secondLastName: null,
        fullName: 'A B',
        roles: [{ id: 'r1', name: 'Super', slug: 'super-admin' }],
        permissions: ['leads.attend'],
      },
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
    useAuthStore.setState({ token: null, user: null })
  })

  it('invalida el lead que trae el payload del evento (sin depender del lead abierto)', async () => {
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

    render(
      <QueryClientProvider client={qc}>
        <HookHost />
      </QueryClientProvider>,
    )

    const opts = captureSSEOptions()
    await act(async () => {
      await opts.onmessage?.({
        event: 'conversation.updated',
        data: conversationPayload({ leadId: 'lead-9', needsReply: false, lastMessageDirection: 'outbound' }),
      })
    })

    expect(
      invalidateSpy.mock.calls.some(
        (c) => c[0]?.queryKey?.[0] === 'lead' && c[0]?.queryKey?.[1] === 'lead-9',
      ),
    ).toBe(true)
  })
})
