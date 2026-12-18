import { useEffect, useRef } from 'react'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { useQueryClient } from '@tanstack/react-query'
import { applyWhatsAppRealtimeEvent } from '@/lib/realtime/applyWhatsAppRealtimeEvent'
import {
  parseWhatsAppRealtimeEvent,
  isConversationUpdatedPayload,
  isMessageCreatedPayload,
} from '@/lib/realtime/whatsappEvents'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { useAuthStore } from '@/store/authStore'
import { usePermission } from '@/hooks/usePermission'
import { useNotificationsStore } from '@/store/notificationsStore'
import { playBeep, showBrowserNotification } from '@/lib/notifications/browserNotifications'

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
  // Lectura: el visor (`leads.view`) también recibe el stream en vivo.
  const canViewLeads = usePermission([PERMISSIONS.LEADS_VIEW, PERMISSIONS.LEADS_ATTEND])
  const retryDelayRef = useRef(INITIAL_RETRY_MS)
  const hadConnectedRef = useRef(false)
  const conversationIdRef = useRef(conversationId)
  const leadIdRef = useRef(leadId)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const notifyCountsRef = useRef(new Map<string, number>())

  conversationIdRef.current = conversationId
  leadIdRef.current = leadId

  useEffect(() => {
    if (!enabled || !canViewLeads || !token) return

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
      // Global: refresh leads + unread count on reconnect
      void queryClient.invalidateQueries({ queryKey: ['leads'] })
      void queryClient.invalidateQueries({ queryKey: ['unread-count'] })
    }

    const debounceLeadsInvalidation = () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      debounceTimerRef.current = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ['leads'] })
      }, 2_000)
    }

    const maybeNotify = (message: {
      direction: string
      bodyText: string | null
      leadId: string | null
      contactName: string | null
    }) => {
      if (message.direction !== 'inbound') return
      const prefs = useNotificationsStore.getState().prefs
      if (!prefs.enabled) return
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return

      const msgLeadId = message.leadId
      if (!msgLeadId) return

      // Don't notify if the user is currently on this lead's attend page
      const path = window.location.pathname
      const match = path.match(/\/leads\/([^/]+)\/attend$/)
      if (match && match[1] === msgLeadId) return

      // Grouping counter
      const counts = notifyCountsRef.current
      const current = counts.get(msgLeadId) ?? 0
      counts.set(msgLeadId, current + 1)
      const total = counts.get(msgLeadId)!

      const title = message.contactName ?? 'Nuevo mensaje'
      const bodyText = message.bodyText ?? ''
      const body =
        total > 1
          ? `${message.contactName ?? 'Contacto'} envió ${total} mensaje(s)`
          : bodyText.slice(0, 80)

      showBrowserNotification({
        title,
        body,
        tag: `lead-${msgLeadId}`,
        onClick: () => {
          window.location.href = `/leads/${msgLeadId}/attend`
        },
      })

      if (prefs.sound) {
        playBeep()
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

            // Global handling (no specific conversation/lead context)
            if (!conversationIdRef.current) {
              if (
                parsed.type === 'conversation.updated' &&
                isConversationUpdatedPayload(parsed.payload)
              ) {
                // Tanto inbound (needsReply=true) como la respuesta que lo
                // limpia (false) deben refrescar listados de leads + contador.
                debounceLeadsInvalidation()
                void queryClient.invalidateQueries({ queryKey: ['unread-count'] })
                // El payload trae el lead afectado: refrescar su detalle aunque
                // el evento venga de otro cliente (el hook corre sin leadId).
                const { leadId: eventLeadId } = parsed.payload
                if (eventLeadId) {
                  void queryClient.invalidateQueries({ queryKey: ['lead', eventLeadId] })
                }
              }

              if (
                parsed.type === 'message.created' &&
                isMessageCreatedPayload(parsed.payload)
              ) {
                const { message: msg } = parsed.payload
                maybeNotify(msg)
              }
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
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      abortController.abort()
    }
  }, [enabled, canViewLeads, token, queryClient])
}
