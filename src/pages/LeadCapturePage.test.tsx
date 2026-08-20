import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { LeadCapturePage } from './LeadCapturePage'
import * as publicApi from '@/lib/api/public'

vi.mock('@/lib/api/public', () => ({
  publicApi: {
    post: vi.fn(),
  },
  createPublicLeadCapture: vi.fn(),
}))

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/go/:slug" element={<LeadCapturePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(publicApi.createPublicLeadCapture).mockResolvedValue({
    folio: 'MC-AAA',
    redirectUrl: 'https://wa.me/123',
  })
  // jsdom no implementa location.replace
  Object.defineProperty(window, 'location', {
    value: { replace: vi.fn(), href: '' },
    writable: true,
  })
})

describe('LeadCapturePage — origin', () => {
  it('envía el origin del query string al crear la captura', async () => {
    renderAt('/go/demo?origin=Facebook')
    await waitFor(() =>
      expect(publicApi.createPublicLeadCapture).toHaveBeenCalledWith('demo', 'Facebook'),
    )
  })

  it('sin origin en la URL llama con undefined', async () => {
    renderAt('/go/demo')
    await waitFor(() =>
      expect(publicApi.createPublicLeadCapture).toHaveBeenCalledWith('demo', undefined),
    )
  })
})