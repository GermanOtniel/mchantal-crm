import axios from 'axios'

/** Cliente HTTP público (sin token de auth) para endpoints como /v1/public/lead-captures. */
export const publicApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3001',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

export type LeadCaptureResponse = { folio: string; redirectUrl: string }

export async function createPublicLeadCapture(
  slug: string,
  origin?: string,
): Promise<LeadCaptureResponse> {
  const { data } = await publicApi.post<LeadCaptureResponse>('/v1/public/lead-captures', {
    slug,
    origin,
  })
  return data
}