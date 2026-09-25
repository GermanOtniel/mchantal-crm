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