import { useEffect, useState } from 'react'
import type { CustomerWindow } from '@/lib/api/leads'

export const WINDOW_CLOSING_MS = 60 * 60 * 1000
/** Cada cuánto se recalcula el contador visible (no hay refetch). */
export const WINDOW_TICK_MS = 30 * 1000

export type WindowState = CustomerWindow['status']

/**
 * Estado efectivo de la ventana en el instante `nowMs`. El servidor manda el
 * `expiresAt`, así que el cliente solo adelanta el estado cuando el contador
 * llega a cero (nunca lo "reabre" ni decide con su propio reloj que está abierta).
 */
export function resolveWindowState(window: CustomerWindow, nowMs: number = Date.now()): WindowState {
  if (window.status === 'never' || !window.expiresAt) return 'never'
  const remaining = new Date(window.expiresAt).getTime() - nowMs
  if (remaining <= 0) return 'closed'
  if (remaining <= WINDOW_CLOSING_MS) return 'closing'
  return 'open'
}

export function remainingMs(window: CustomerWindow, nowMs: number = Date.now()): number {
  if (!window.expiresAt) return 0
  return Math.max(0, new Date(window.expiresAt).getTime() - nowMs)
}

/** "5 h 12 min" / "34 min" / "menos de 1 min". `ceil` para no mostrar "0 min". */
export function formatRemaining(ms: number): string {
  if (ms <= 0) return '0 min'
  const totalMinutes = Math.ceil(ms / 60_000)
  if (totalMinutes < 1) return 'menos de 1 min'
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${totalMinutes} min`
  if (minutes === 0) return `${hours} h`
  return `${hours} h ${minutes} min`
}

/** Estado + remanente que se refrescan cada 30 s mientras el componente vive. */
export function useWindowClock(window: CustomerWindow): { state: WindowState; remaining: number } {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    if (!window.expiresAt) return
    setNowMs(Date.now())
    const id = setInterval(() => setNowMs(Date.now()), WINDOW_TICK_MS)
    return () => clearInterval(id)
  }, [window.expiresAt])

  return {
    state: resolveWindowState(window, nowMs),
    remaining: remainingMs(window, nowMs),
  }
}

/** true cuando el envío de texto libre está bloqueado por ventana cerrada. */
export function isWindowBlocked(state: WindowState): boolean {
  return state === 'closed'
}
