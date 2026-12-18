import { useEffect } from 'react'
import { BarChart3, ChevronLeft, ChevronRight, LogOut, Megaphone, BookOpen, Users, Inbox, ShieldCheck, UserCog, Settings, Menu, Send } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { queryClient } from '@/lib/queryClient'
import { useNavigate, NavLink, Link, useLocation } from 'react-router-dom'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { useUnreadCount } from '@/hooks/useUnreadCount'
import { NotificationBell } from '@/components/notifications/NotificationBell'

const itemClass = (isActive: boolean) =>
  cn(
    'flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm transition-colors',
    isActive
      ? 'bg-[rgba(249,61,133,0.18)] text-white'
      : 'text-white/65 hover:text-white hover:bg-white/[0.07]'
  )

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, mobileSidebarOpen, setMobileSidebarOpen } = useUIStore()
  const { user, clearSession } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  const canAnalytics = usePermission(PERMISSIONS.ANALYTICS_READ)
  const canCampaigns = usePermission(PERMISSIONS.CAMPAIGNS_MANAGE)
  const canLeads = usePermission(PERMISSIONS.LEADS_READ)
  const canDictionaries = usePermission([PERMISSIONS.MATCHER_DICTIONARIES_READ, PERMISSIONS.MATCHER_DICTIONARIES_MANAGE])
  const canExecutives = usePermission(PERMISSIONS.USERS_MANAGE)
  const canRoles = usePermission(PERMISSIONS.ROLES_MANAGE)
  const canUsers = usePermission(PERMISSIONS.USERS_MANAGE)
  const canTemplates = usePermission(PERMISSIONS.WHATSAPP_TEMPLATES_MANAGE)
  const canViewLeads = usePermission([PERMISSIONS.LEADS_VIEW, PERMISSIONS.LEADS_ATTEND])
  const showSettings = canRoles || canUsers
  const { data: unreadCount } = useUnreadCount()

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname, setMobileSidebarOpen])

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileSidebarOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [mobileSidebarOpen])

  function handleLogout() {
    const refresh = localStorage.getItem('mc_refresh')
    if (refresh) {
      // best-effort revoke server-side
      import('@/lib/api/auth').then(({ revokeRefreshToken }) => revokeRefreshToken(refresh))
    }
    clearSession()
    queryClient.clear()
    navigate('/login')
  }

  const navContent = (
    <>
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {canAnalytics && (
          <NavLink to="/analytics" className={({ isActive }) => itemClass(isActive)}>
            <BarChart3 size={16} className="shrink-0" />
            {!sidebarCollapsed && <span>Dashboard</span>}
          </NavLink>
        )}
        {canCampaigns && (
          <NavLink to="/campaigns" className={({ isActive }) => itemClass(isActive)}>
            <Megaphone size={16} className="shrink-0" />
            {!sidebarCollapsed && <span>Campañas</span>}
          </NavLink>
        )}
        {canLeads && (
          <NavLink to="/leads" className={({ isActive }) => itemClass(isActive)}>
            <Inbox size={16} className="shrink-0" />
            {!sidebarCollapsed && (
              <span className="flex items-center gap-2">
                Leads
                {canViewLeads && unreadCount != null && unreadCount > 0 && (
                  <span className="bg-[#f93d85] text-white text-[10px] font-medium rounded-full px-1.5 leading-4">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </span>
            )}
          </NavLink>
        )}
        {canDictionaries && (
          <NavLink to="/dictionaries" className={({ isActive }) => itemClass(isActive)}>
            <BookOpen size={16} className="shrink-0" />
            {!sidebarCollapsed && <span>Diccionarios</span>}
          </NavLink>
        )}
        {canExecutives && (
          <NavLink to="/executives" className={({ isActive }) => itemClass(isActive)}>
            <Users size={16} className="shrink-0" />
            {!sidebarCollapsed && <span>Ejecutivos</span>}
          </NavLink>
        )}

        {showSettings && (
          <>
            <p className={cn('px-3 pt-4 pb-1 text-[10px] uppercase tracking-wider text-white/35', sidebarCollapsed && 'sr-only')}>
              Settings
            </p>
            {canRoles && (
              <NavLink to="/settings/roles" className={({ isActive }) => itemClass(isActive)}>
                <ShieldCheck size={16} className="shrink-0" />
                {!sidebarCollapsed && <span>Roles</span>}
              </NavLink>
            )}
            {canUsers && (
              <NavLink to="/settings/users" className={({ isActive }) => itemClass(isActive)}>
                <UserCog size={16} className="shrink-0" />
                {!sidebarCollapsed && <span>Usuarios</span>}
              </NavLink>
            )}
            {canTemplates && (
              <NavLink to="/plantillas" className={({ isActive }) => itemClass(isActive)}>
                <Send size={16} className="shrink-0" />
                {!sidebarCollapsed && <span>Plantillas</span>}
              </NavLink>
            )}
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="border-t border-white/10 p-3">
        {!sidebarCollapsed && user && (
          <div className="flex items-center gap-2.5 px-2 py-2 mb-1">
            <div className="w-7 h-7 rounded-full bg-[#f93d85]/30 flex items-center justify-center text-xs font-medium text-[#f93d85] shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-medium text-white truncate">{user.name}</p>
              <p className="text-[11px] text-white/40 truncate capitalize">
                {user.roles?.[0]?.name ?? 'Usuario'}
              </p>
            </div>
            <Link
              to="/settings"
              className="p-1.5 rounded-md text-white/40 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              aria-label="Configuración"
            >
              <Settings size={16} />
            </Link>
          </div>
        )}
        {sidebarCollapsed && (
          <Link
            to="/settings"
            className="flex items-center justify-center w-full py-2 rounded-lg text-white/40 hover:text-white hover:bg-white/[0.07] transition-colors"
            aria-label="Configuración"
          >
            <Settings size={16} />
          </Link>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-white/50 hover:text-white hover:bg-white/[0.07] transition-colors"
        >
          <LogOut size={16} className="shrink-0" />
          {!sidebarCollapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </>
  )

  return (
    <>
      {/* ── Mobile top bar ── */}
      <header className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-surface-border bg-surface-card px-4 lg:hidden lg:h-16">
        <button
          onClick={() => setMobileSidebarOpen(true)}
          className="rounded-md p-1.5 text-text-muted hover:bg-muted hover:text-text-base transition-colors"
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>
        <p className="text-sm font-medium text-text-base">Madame Chantal</p>
        {canViewLeads && (
          <div className="ml-auto">
            <NotificationBell variant="light" />
          </div>
        )}
      </header>

      {/* ── Mobile drawer overlay ── */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden
        />
      )}

      {/* ── Mobile drawer (slides from left) ── */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex flex-col transition-transform duration-300',
          'bg-[#281c2e] text-white w-[240px]',
          'h-[100dvh] lg:hidden',
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Header */}
        <div className="flex items-center h-16 px-4 border-b border-white/10">
          <div className="flex-1 overflow-hidden">
            <p className="text-[10px] tracking-[0.2em] text-white/40 uppercase">CRM</p>
            <p className="text-sm font-medium text-white truncate">Madame Chantal</p>
          </div>
        </div>
        {navContent}
      </aside>

      {/* ── Desktop sidebar (fixed, collapsible) ── */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-30 hidden flex-col transition-all duration-300 lg:flex',
          'bg-[#281c2e] text-white h-[100dvh]',
          sidebarCollapsed ? 'w-[68px]' : 'w-[240px]',
        )}
      >
        {/* Header */}
        <div className="flex items-center h-16 px-4 border-b border-white/10">
          {!sidebarCollapsed && (
            <div className="flex-1 overflow-hidden">
              <p className="text-[10px] tracking-[0.2em] text-white/40 uppercase">CRM</p>
              <p className="text-sm font-medium text-white truncate">Madame Chantal</p>
            </div>
          )}
          {canViewLeads && <NotificationBell />}
          <button
            onClick={toggleSidebar}
            className="ml-auto p-1.5 rounded-md hover:bg-white/10 transition-colors text-white/60 hover:text-white"
            aria-label={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
        {navContent}
      </aside>
    </>
  )
}