const AUTH_PATH_PREFIX = '/v1/auth/'

export function isAuthEndpoint(url: string | undefined): boolean {
  if (!url) return false
  const path = url.startsWith('http') ? (() => { try { return new URL(url).pathname } catch { return url } })() : url
  return path.includes(AUTH_PATH_PREFIX)
}

type RefreshTokens = { accessToken: string; refreshToken: string }

export type RefreshHandlerDeps = {
  getRefreshToken: () => string | null
  refresh: (refreshToken: string) => Promise<RefreshTokens>
  onTokens: (accessToken: string, refreshToken: string) => void
  onLogout: () => void
  apiRequest: (config: unknown) => Promise<unknown>
  isAuthEndpoint: (url: string | undefined) => boolean
}

type AxiosErrorLike = {
  config?: {
    url?: string
    headers?: { Authorization?: string } & Record<string, unknown>
    __retried?: boolean
  }
  response?: { status?: number }
}

/**
 * Crea un manejador de errores de respuesta axios que, ante un 401 con token,
 * refresca la sesión (single-flight) y reintenta el request original una vez.
 */
export function createRefreshHandler(deps: RefreshHandlerDeps) {
  let refreshing: Promise<string> | null = null

  return async function handleRefreshOnError(error: AxiosErrorLike): Promise<unknown> {
    const config = error?.config
    const status = error?.response?.status
    const hadAuth = Boolean(config?.headers?.Authorization)

    if (
      status !== 401 ||
      !hadAuth ||
      !config ||
      deps.isAuthEndpoint(config.url) ||
      config.__retried
    ) {
      return Promise.reject(error)
    }

    const refreshToken = deps.getRefreshToken()
    if (!refreshToken) {
      deps.onLogout()
      return Promise.reject(error)
    }

    if (!refreshing) {
      refreshing = (async () => {
        try {
          const tokens = await deps.refresh(refreshToken)
          deps.onTokens(tokens.accessToken, tokens.refreshToken)
          return tokens.accessToken
        } catch (e) {
          deps.onLogout()
          throw e
        }
      })().finally(() => {
        refreshing = null
      })
    }

    try {
      const newToken = await refreshing
      config.headers = { ...config.headers, Authorization: `Bearer ${newToken}` }
      config.__retried = true
      return deps.apiRequest(config)
    } catch {
      return Promise.reject(error)
    }
  }
}