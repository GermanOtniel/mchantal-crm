import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as leadsApi from './leads'

vi.mock('@/lib/axios', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

import { api } from '@/lib/axios'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('leads api client', () => {
  it('fetchLeads pasa query params y retorna LeadsPageResult', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { items: [{ id: 'l1' }], page: 2, pageSize: 50, total: 60, totalPages: 2 },
    } as never)
    const res = await leadsApi.fetchLeads({ page: 2, campaignId: 'c1', status: 'new', assignment: 'unassigned', q: 'MC' })
    expect(api.get).toHaveBeenCalledWith('/v1/leads', { params: { page: 2, campaignId: 'c1', status: 'new', assignment: 'unassigned', q: 'MC' } })
    expect(res).toEqual({ items: [{ id: 'l1' }], page: 2, pageSize: 50, total: 60, totalPages: 2 })
  })

  it('fetchLeadFilterOptions retorna {campaigns, executives}', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { campaigns: [{ id: 'c1', name: 'C' }], executives: [] } } as never)
    const res = await leadsApi.fetchLeadFilterOptions()
    expect(api.get).toHaveBeenCalledWith('/v1/leads/filter-options')
    expect(res).toEqual({ campaigns: [{ id: 'c1', name: 'C' }], executives: [] })
  })

  it('clearNeedsReply hace POST y no retorna nada', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: '' } as never)
    await leadsApi.clearNeedsReply('l1')
    expect(api.post).toHaveBeenCalledWith('/v1/leads/l1/clear-needs-reply')
  })
})