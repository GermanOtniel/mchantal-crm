import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Sidebar } from './Sidebar'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { fetchMe } from '@/lib/api/auth'
import { authUserToSessionUser } from '@/store/authStore'
import { useNotificationsStore } from '@/store/notificationsStore'
import { useWhatsAppRealtime } from '@/hooks/useWhatsAppRealtime'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

export function AppLayout() {
  const { sidebarCollapsed } = useUIStore()
  const token = useAuthStore((s) => s.token)
  const [bootstrapped, setBootstrapped] = useState(!token)

  // Load notification preferences on mount
  useEffect(() => {
    useNotificationsStore.getState().loadPrefs()
  }, [])

  // Global SSE connection — handles leads invalidation, unread count, browser notifications
  useWhatsAppRealtime({})

  // Al montar: si hay token, refresca la sesión desde /me para sincronizar
  // roles/permisos (cambios hechos vía CLI o admin UI) sin forzar relogin.
  useEffect(() => {
    if (!token) return
    let cancelled = false
    fetchMe()
      .then((me) => {
        if (cancelled) return
        useAuthStore.getState().updateUser(authUserToSessionUser(me))
      })
      .catch(() => {
        // token inválido + refresh fallido → el interceptor de axios redirige a /login
      })
      .finally(() => {
        if (!cancelled) setBootstrapped(true)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  if (!bootstrapped) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-surface-bg">
        <Loader2 className="size-5 animate-spin text-text-muted" />
      </div>
    )
  }

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-surface-bg">
      <Sidebar />

      <main
        className={cn(
          'flex-1 overflow-y-auto transition-all duration-300',
          'pt-14 lg:pt-0',
          sidebarCollapsed ? 'lg:ml-[68px]' : 'lg:ml-[240px]',
        )}
      >
        <div className="min-h-full p-4 pb-2 sm:p-6">
          <Outlet />
        </div>
      </main>

      <Toaster
        richColors
        position="top-right"
        toastOptions={{
          classNames: {
            toast: 'rounded-xl text-sm shadow-md',
            title: 'font-medium',
          },
        }}
      />
    </div>
  )
}