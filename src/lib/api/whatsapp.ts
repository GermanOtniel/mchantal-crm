import { api } from '@/lib/axios'

export type MessageDirection = 'inbound' | 'outbound'

export type MessageDeliveryStatus =
  | 'pending'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed'

export interface Message {
  id: string
  conversationId: string
  direction: MessageDirection
  providerMessageId: string
  type: string
  bodyText: string | null
  status: MessageDeliveryStatus
  sentAt: string
  mediaUrl: string | null
  mediaType: string | null
  mediaCaption: string | null
  mediaFileName: string | null
  leadId: string | null
  contactName: string | null
}

export interface PaginatedResponse<T> {
  items: T[]
  nextCursor: string | null
}

export interface ListMessagesParams {
  limit?: number
  cursor?: string
}

export interface SendMessagePayload {
  conversationId: string
  text: string
}

export interface SendMessageResult {
  providerMessageId: string
  conversationId: string
}

export async function listMessages(
  conversationId: string,
  params?: ListMessagesParams,
): Promise<PaginatedResponse<Message>> {
  const { data } = await api.get<PaginatedResponse<Message>>(
    `/v1/whatsapp/conversations/${conversationId}/messages`,
    { params },
  )
  return data
}

export async function sendMessage(
  payload: SendMessagePayload,
): Promise<SendMessageResult> {
  const { data } = await api.post<SendMessageResult>(
    '/v1/whatsapp/messages',
    payload,
  )
  return data
}

export interface SendMediaMessagePayload {
  conversationId: string
  campaignDocumentId: string
  caption?: string
}

export async function sendMediaMessage(
  payload: SendMediaMessagePayload,
): Promise<SendMessageResult> {
  const { data } = await api.post<SendMessageResult>(
    '/v1/whatsapp/messages/media',
    payload,
  )
  return data
}

/** ---------- Plantillas de WhatsApp (design 2026-12-15) ---------- */

export type TemplateButton = {
  type: string
  text: string
  url?: string
  phone_number?: string
}

export type TemplateItem = {
  id: string
  name: string
  language: string
  category: string
  status: string
  qualityScore: string | null
  parameterFormat: string
  bodyText: string | null
  headerText: string | null
  footerText: string | null
  buttons: TemplateButton[] | null
  variablesCount: number
  sendSupported: boolean
  lastSyncedAt: string
}

export type SyncTemplatesResult = { synced: number }

export async function listTemplates(): Promise<TemplateItem[]> {
  const { data } = await api.get<{ items: TemplateItem[] }>('/v1/whatsapp/templates')
  return data.items
}

export async function syncTemplates(): Promise<SyncTemplatesResult> {
  const { data } = await api.post<SyncTemplatesResult>('/v1/whatsapp/templates/sync')
  return data
}

export type SendTemplatePayload = {
  conversationId: string
  templateId: string
  /** POSITIONAL: array en orden {{1}}.. · NAMED: record {nombre: valor}. */
  variables: string[] | Record<string, string>
}

export async function sendTemplateMessage(payload: SendTemplatePayload): Promise<SendMessageResult> {
  const { data } = await api.post<SendMessageResult>(
    '/v1/whatsapp/messages/template',
    payload,
  )
  return data
}