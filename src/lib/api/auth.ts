import { isAxiosError } from 'axios'
import { api } from '@/lib/axios'

export interface MessageResponse {
  message: string
}

export interface UserPublic {
  id: string
  email: string
  firstName: string
  middleName: string | null
  lastName: string
  secondLastName: string | null
  fullName: string
}

export interface RoleSummary {
  id: string
  name: string
  slug: string
}

export interface AuthUser extends UserPublic {
  roles: RoleSummary[]
  permissions: string[]
}

export interface AuthTokensResponse {
  accessToken: string
  refreshToken: string
}

export type RegisterResult = { user: AuthUser } & AuthTokensResponse
export type LoginResult = { user: AuthUser } & AuthTokensResponse
export type MeResult = { user: AuthUser }

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  email: string
  password: string
  firstName: string
  middleName?: string
  lastName: string
  secondLastName?: string
}

export interface ApiErrorResponse {
  code: string
  message: string
}

export interface RequestPasswordResetPayload {
  email: string
}

export interface ResetPasswordPayload {
  token: string
  newPassword: string
}

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Ocurrió un error. Intenta de nuevo.',
): string {
  if (isAxiosError(error) && error.response?.data) {
    const data = error.response.data as Partial<ApiErrorResponse>
    if (typeof data.message === 'string' && data.message.length > 0) {
      return data.message
    }
  }
  return fallback
}

export async function login(payload: LoginPayload): Promise<LoginResult> {
  const { data } = await api.post<LoginResult>('/v1/auth/login', payload)
  return data
}

export async function register(payload: RegisterPayload): Promise<RegisterResult> {
  const { data } = await api.post<RegisterResult>('/v1/auth/register', payload)
  return data
}

export async function fetchMe(): Promise<AuthUser> {
  const { data } = await api.get<MeResult>('/v1/auth/me')
  return data.user
}

export async function requestPasswordReset(
  payload: RequestPasswordResetPayload,
): Promise<MessageResponse> {
  const { data } = await api.post<MessageResponse>(
    '/v1/auth/forgot-password',
    payload,
  )
  return data
}

export async function resetPassword(
  payload: ResetPasswordPayload,
): Promise<void> {
  await api.post('/v1/auth/reset-password', payload)
}

export async function revokeRefreshToken(refreshToken: string): Promise<void> {
  try {
    await api.post('/v1/auth/logout', { refreshToken })
  } catch {
    // best-effort: no bloquear logout si el refresh ya expiró/no es válido
  }
}

export interface ChangePasswordPayload {
  currentPassword: string
  newPassword: string
}

export async function changePassword(payload: ChangePasswordPayload): Promise<void> {
  await api.post('/v1/auth/change-password', payload)
}