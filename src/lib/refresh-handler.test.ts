import { describe, expect, it, vi } from 'vitest'
import { createRefreshHandler, isAuthEndpoint } from './refresh-handler'

function makeError(over: Partial<{ url: string; status: number; hadAuth: boolean; retried: boolean }> = {}) {
  return {
    config: {
      url: over.url ?? '/v1/leads',
      headers: { Authorization: over.hadAuth === false ? undefined : 'Bearer old' },
      __retried: over.retried ?? false,
    },
    response: { status: over.status ?? 401 },
  }
}

function makeDeps(over: Partial<{
  getRefreshToken: () => string | null
  refresh: (t: string) => Promise<{ accessToken: string; refreshToken: string }>
  onTokens: (a: string, r: string) => void
  onLogout: () => void
  apiRequest: (c: unknown) => Promise<unknown>
}> = {}) {
  return {
    getRefreshToken: over.getRefreshToken ?? (() => 'refresh-xyz'),
    refresh:
      over.refresh ??
      (vi.fn(async () => ({ accessToken: 'new-access', refreshToken: 'new-refresh' })) as unknown as (t: string) => Promise<{ accessToken: string; refreshToken: string }>),
    onTokens: over.onTokens ?? vi.fn(),
    onLogout: over.onLogout ?? vi.fn(),
    apiRequest: over.apiRequest ?? vi.fn(async (c: unknown) => ({ ok: true, config: c })),
    isAuthEndpoint,
  }
}

describe('isAuthEndpoint', () => {
  it('true para /v1/auth/login', () => {
    expect(isAuthEndpoint('/v1/auth/login')).toBe(true)
  })
  it('false para /v1/leads', () => {
    expect(isAuthEndpoint('/v1/leads')).toBe(false)
  })
})

describe('createRefreshHandler', () => {
  it('401 con refresh exitoso → persiste tokens y reintenta con nuevo Bearer', async () => {
    const refresh = vi.fn(async () => ({ accessToken: 'new-a', refreshToken: 'new-r' }))
    const onTokens = vi.fn()
    const apiRequest = vi.fn(async (c: unknown) => ({ retried: c }))
    const handler = createRefreshHandler(makeDeps({ refresh, onTokens, apiRequest }))

    const result = await handler(makeError() as never)

    expect(refresh).toHaveBeenCalledWith('refresh-xyz')
    expect(onTokens).toHaveBeenCalledWith('new-a', 'new-r')
    expect(apiRequest).toHaveBeenCalledTimes(1)
    const retriedConfig = (apiRequest.mock.calls[0] as unknown[])[0] as { headers: { Authorization: string }; __retried: boolean }
    expect(retriedConfig.headers.Authorization).toBe('Bearer new-a')
    expect(retriedConfig.__retried).toBe(true)
    expect(result).toEqual({ retried: expect.any(Object) })
  })

  it('401 sin refresh token → onLogout y reject', async () => {
    const onLogout = vi.fn()
    const refresh = vi.fn()
    const handler = createRefreshHandler(makeDeps({ getRefreshToken: () => null, onLogout, refresh: refresh as never }))
    await expect(handler(makeError() as never)).rejects.toBeDefined()
    expect(onLogout).toHaveBeenCalled()
    expect(refresh).not.toHaveBeenCalled()
  })

  it('refresh falla → onLogout y reject', async () => {
    const onLogout = vi.fn()
    const refresh = vi.fn(async () => {
      throw new Error('boom')
    })
    const handler = createRefreshHandler(makeDeps({ refresh: refresh as never, onLogout }))
    await expect(handler(makeError() as never)).rejects.toBeDefined()
    expect(onLogout).toHaveBeenCalled()
  })

  it('401 en endpoint de auth → no refresh, reject directo', async () => {
    const refresh = vi.fn()
    const handler = createRefreshHandler(makeDeps({ refresh: refresh as never }))
    await expect(handler(makeError({ url: '/v1/auth/login' }) as never)).rejects.toBeDefined()
    expect(refresh).not.toHaveBeenCalled()
  })

  it('403 → reject sin onLogout ni refresh', async () => {
    const onLogout = vi.fn()
    const refresh = vi.fn()
    const handler = createRefreshHandler(makeDeps({ onLogout, refresh: refresh as never }))
    await expect(handler(makeError({ status: 403 }) as never)).rejects.toBeDefined()
    expect(onLogout).not.toHaveBeenCalled()
    expect(refresh).not.toHaveBeenCalled()
  })

  it('401 ya reintentado → reject sin refresh', async () => {
    const refresh = vi.fn()
    const handler = createRefreshHandler(makeDeps({ refresh: refresh as never }))
    await expect(handler(makeError({ retried: true }) as never)).rejects.toBeDefined()
    expect(refresh).not.toHaveBeenCalled()
  })

  it('401s concurrentes → refresh sólo una vez', async () => {
    const refresh = vi.fn(async () => ({ accessToken: 'new-a', refreshToken: 'new-r' }))
    const apiRequest = vi.fn(async (c: unknown) => c)
    const handler = createRefreshHandler(makeDeps({ refresh, apiRequest }))
    const e1 = makeError()
    const e2 = makeError()
    const [r1, r2] = await Promise.all([handler(e1 as never), handler(e2 as never)])
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(apiRequest).toHaveBeenCalledTimes(2)
    expect((r1 as { headers: { Authorization: string } }).headers.Authorization).toBe('Bearer new-a')
    expect((r2 as { headers: { Authorization: string } }).headers.Authorization).toBe('Bearer new-a')
  })
})