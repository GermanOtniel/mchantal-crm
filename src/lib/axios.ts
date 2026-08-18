import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/store/authStore'
import { revokeRefreshToken } from '@/lib/api/auth'
import { createRefreshHandler, isAuthEndpoint } from '@/lib/refresh-handler'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3001',
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('mc_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error),
)

// Instancia separada para /refresh: NO pasa por el interceptor de respuesta
// (evita recursión si el refresh mismo responde 401).
const authAxios = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3001',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

function persistTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem('mc_token', accessToken)
  localStorage.setItem('mc_refresh', refreshToken)
  useAuthStore.setState({ token: accessToken })
}

function logoutAndRedirect() {
  const refresh = localStorage.getItem('mc_refresh')
  if (refresh) void revokeRefreshToken(refresh)
  useAuthStore.getState().clearSession()
  window.location.href = '/login'
}

const handleRefreshOnError = createRefreshHandler({
  getRefreshToken: () => localStorage.getItem('mc_refresh'),
  refresh: async (refreshToken) => {
    const { data } = await authAxios.post<{ accessToken: string; refreshToken: string }>(
      '/v1/auth/refresh',
      { refreshToken },
    )
    return data
  },
  onTokens: persistTokens,
  onLogout: logoutAndRedirect,
  apiRequest: (config) => api.request(config as InternalAxiosRequestConfig),
  isAuthEndpoint,
})

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => handleRefreshOnError(error as never) as Promise<never>,
)