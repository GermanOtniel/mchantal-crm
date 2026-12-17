import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WhatsappUsageBlock } from './WhatsappUsageBlock'
import * as analytics from '@/lib/api/analytics'

vi.mock('@/lib/api/analytics', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/api/analytics')>()
  return {
    ...mod,
    fetchWhatsappUsage: vi.fn(),
    fetchWhatsappMetaUsage: vi.fn(),
  }
})

const usage: analytics.WhatsappUsage = {
  period: { from: '2026-12-01T00:00:00.000Z', to: '2027-01-01T00:00:00.000Z' },
  outbound: { sent: 120, delivered: 110, charged: 40, free: 65, unclassified: 5 },
  templates: { sent: 10, delivered: 9, charged: 8 },
  spendEstimate: {
    mxn: 7.16,
    byCategory: [
      { category: 'marketing', count: 8, mxn: 5.84 },
      { category: 'utility', count: 2, mxn: 0.31 },
    ],
  },
}

function renderBlock() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <WhatsappUsageBlock />
    </QueryClientProvider>
  )
}

describe('WhatsappUsageBlock', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(analytics.fetchWhatsappUsage).mockResolvedValue(usage)
    vi.mocked(analytics.fetchWhatsappMetaUsage).mockResolvedValue({
      granularity: 'DAILY',
      volume: 130,
      cost: 9.9,
      byDay: [],
    })
  })

  it('muestra counters y gasto estimado del mes', async () => {
    renderBlock()
    await waitFor(() => expect(screen.getByText('120')).toBeInTheDocument())
    expect(screen.getByText('40')).toBeInTheDocument()
    expect(screen.getByText('MX$ 7.16')).toBeInTheDocument()
    expect(screen.getByText(/marketing: 8 · MX\$ 5.84/)).toBeInTheDocument()
    const now = new Date()
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    expect(screen.getByText(`Consumo oficial de Meta (${currentMonth})`)).toBeInTheDocument()
    expect(screen.getByText(/mensajes entregados · costo/)).toHaveTextContent('9.90')
  })

  it('pasa el mes seleccionado al endpoint', async () => {
    renderBlock()
    await waitFor(() =>
      expect(analytics.fetchWhatsappUsage).toHaveBeenCalledWith({ month: expect.any(String) })
    )
    expect(analytics.fetchWhatsappUsage).toHaveBeenCalledTimes(1)
  })

  it('si el tile de Meta falla (503) el bloque sigue mostrando lo propio', async () => {
    vi.mocked(analytics.fetchWhatsappMetaUsage).mockRejectedValue(
      Object.assign(new Error('Meta rechazó'), { response: { status: 503 } })
    )
    renderBlock()
    await waitFor(() => expect(screen.getByText('120')).toBeInTheDocument())
    expect(screen.queryByText(/Consumo oficial de Meta/)).not.toBeInTheDocument()
  })
})
