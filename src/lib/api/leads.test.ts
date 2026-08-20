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

  it('fetchLead retorna LeadDetail', async () => {
    const detail = {
      id: 'l1',
      folio: 'MC-1',
      campaignId: 'c1',
      campaignName: 'C',
      contact: { name: 'Jane', waId: '55' },
      status: 'new',
      assignedExecutive: { id: 'u1', fullName: 'Exec' },
      needsReply: false,
      enrolledAt: '2026-01-01T00:00:00Z',
      flowState: 'active',
      conversationId: 'conv1',
      answers: [{ storeAs: 'q1', prompt: 'Q?', value: 'A' }],
    }
    vi.mocked(api.get).mockResolvedValue({ data: detail } as never)
    const res = await leadsApi.fetchLead('l1')
    expect(api.get).toHaveBeenCalledWith('/v1/leads/l1')
    expect(res).toEqual(detail)
  })

  it('fetchLeadTimeline unwrap data.items', async () => {
    const items = [{ id: 'e1', leadId: 'l1', type: 'status_change', fromValue: null, toValue: 'new', reason: null, milestoneKind: null, actorUserId: null, createdAt: '2026-01-01T00:00:00Z' }]
    vi.mocked(api.get).mockResolvedValue({ data: { items } } as never)
    const res = await leadsApi.fetchLeadTimeline('l1')
    expect(api.get).toHaveBeenCalledWith('/v1/leads/l1/timeline')
    expect(res).toEqual(items)
  })

  it('reassignLead hace POST con assigneeUserId y reason', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: '' } as never)
    await leadsApi.reassignLead('l1', { assigneeUserId: 'u2', reason: 'r' })
    expect(api.post).toHaveBeenCalledWith('/v1/leads/l1/reassign', { assigneeUserId: 'u2', reason: 'r' })
  })

  it('reassignLead unassign envía assigneeUserId null', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: '' } as never)
    await leadsApi.reassignLead('l1', { assigneeUserId: null, reason: 'r' })
    expect(api.post).toHaveBeenCalledWith('/v1/leads/l1/reassign', { assigneeUserId: null, reason: 'r' })
  })

  it('changeLeadStatus hace POST con status y reason', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: '' } as never)
    await leadsApi.changeLeadStatus('l1', { status: 'in_progress', reason: 'r' })
    expect(api.post).toHaveBeenCalledWith('/v1/leads/l1/status', { status: 'in_progress', reason: 'r' })
  })

  it('resumeLeadFlow hace POST a resume-flow', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: '' } as never)
    await leadsApi.resumeLeadFlow('l1')
    expect(api.post).toHaveBeenCalledWith('/v1/leads/l1/resume-flow')
  })

  it('fetchLeadExecutives unwrap data.items', async () => {
    const items = [{ userId: 'u1', fullName: 'Exec', activeLeads: 3 }]
    vi.mocked(api.get).mockResolvedValue({ data: { items } } as never)
    const res = await leadsApi.fetchLeadExecutives('l1')
    expect(api.get).toHaveBeenCalledWith('/v1/leads/l1/executives')
    expect(res).toEqual(items)
  })
})