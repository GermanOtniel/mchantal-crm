import axios from 'axios'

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

const AUTH_PATH_PREFIX = '/v1/auth/'

function isAuthEndpoint(url: string | undefined): boolean {
  if (!url) return false
  const path = url.startsWith('http') ? new URL(url).pathname : url
  return path.includes(AUTH_PATH_PREFIX)
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const hadToken = Boolean(error.config?.headers?.Authorization)
    const url = error.config?.url as string | undefined

    // 401 en login/registro/etc. es credenciales inválidas, no sesión expirada
    if (status === 401 && hadToken && !isAuthEndpoint(url)) {
      localStorage.removeItem('mc_token')
      localStorage.removeItem('mc_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)
