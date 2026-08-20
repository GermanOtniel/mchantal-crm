import { useEffect, useRef } from 'react'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { useQueryClient } from '@tanstack/react-query'
import { applyWhatsAppRealtimeEvent } from '@/lib/realtime/applyWhatsAppRealtimeEvent'
import { parseWhatsAppRealtimeEvent } from '@/lib/realtime/whatsappEvents'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { useAuthStore } from '@/store/authStore'
import { usePermission } from '@/hooks/usePermission'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'
const INITIAL_RETRY_MS = 1_000
const MAX_RETRY_MS = 30_000

interface UseWhatsAppRealtimeOptions {
  conversationId?: string
  leadId?: string
  enabled?: boolean
}

export function useWhatsAppRealtime({
  conversationId,
  leadId,
  enabled = true,
}: UseWhatsAppRealtimeOptions = {}) {
  const queryClient = useQueryClient()
  const token = useAuthStore((s) => s.token)
  const canAttendLeads = usePermission(PERMISSIONS.LEADS_ATTEND)
  const retryDelayRef = useRef(INITIAL_RETRY_MS)
  const hadConnectedRef = useRef(false)
  const conversationIdRef = useRef(conversationId)
  const leadIdRef = useRef(leadId)

  conversationIdRef.current = conversationId
  leadIdRef.current = leadId

  useEffect(() => {
    if (!enabled || !canAttendLeads || !token) return

    const abortController = new AbortController()
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null
    let stopped = false

    const scheduleReconnect = () => {
      if (stopped) return
      const delay = retryDelayRef.current
      retryDelayRef.current = Math.min(delay * 2, MAX_RETRY_MS)
      reconnectTimer = setTimeout(() => {
        void connect()
      }, delay)
    }

    const syncAfterReconnect = () => {
      if (!hadConnectedRef.current) {
        hadConnectedRef.current = true
        return
      }

      if (conversationIdRef.current) {
        void queryClient.invalidateQueries({
          queryKey: ['whatsapp', 'messages', conversationIdRef.current],
        })
      }
      if (leadIdRef.current) {
        void queryClient.invalidateQueries({ queryKey: ['lead', leadIdRef.current] })
        void queryClient.invalidateQueries({
          queryKey: ['lead-timeline', leadIdRef.current],
        })
      }
    }

    const connect = async () => {
      if (stopped) return

      try {
        await fetchEventSource(`${API_BASE_URL}/v1/whatsapp/events`, {
          signal: abortController.signal,
          headers: {
            Authorization: `Bearer ${token}`,
          },
          onopen: async (response) => {
            if (!response.ok) {
              throw new Error(`SSE connection failed: ${response.status}`)
            }
            retryDelayRef.current = INITIAL_RETRY_MS
            syncAfterReconnect()
          },
          onmessage: (message) => {
            if (!message.event || !message.data) return

            const parsed = parseWhatsAppRealtimeEvent(message.event, message.data)
            if (!parsed) return

            applyWhatsAppRealtimeEvent(
              queryClient,
              parsed.type,
              parsed.payload,
              {
                activeConversationId: conversationIdRef.current,
              },
            )

            // Refresh the Atender header + timeline on inbound/outbound
            // activity and conversation metadata changes.
            if (
              leadIdRef.current &&
              (parsed.type === 'conversation.updated' ||
                parsed.type === 'message.created')
            ) {
              void queryClient.invalidateQueries({
                queryKey: ['lead', leadIdRef.current],
              })
              void queryClient.invalidateQueries({
                queryKey: ['lead-timeline', leadIdRef.current],
              })
            }
          },
          onclose: () => {
            scheduleReconnect()
          },
          onerror: () => {
            throw new Error('SSE connection error')
          },
        })
      } catch {
        if (!stopped && !abortController.signal.aborted) {
          scheduleReconnect()
        }
      }
    }

    void connect()

    return () => {
      stopped = true
      if (reconnectTimer) clearTimeout(reconnectTimer)
      abortController.abort()
    }
  }, [enabled, canAttendLeads, token, queryClient])
}