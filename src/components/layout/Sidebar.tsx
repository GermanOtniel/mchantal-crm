import { ChevronLeft, ChevronRight, LogOut, Megaphone, BookOpen, Users, Inbox } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { queryClient } from '@/lib/queryClient'
import { useNavigate, NavLink } from 'react-router-dom'

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUIStore()
  const { user, clearSession } = useAuthStore()
  const navigate = useNavigate()

  function handleLogout() {
    clearSession()
    queryClient.clear()
    navigate('/login')
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 h-screen z-30 flex flex-col transition-all duration-300',
        'bg-[#281c2e] text-white',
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
        <button
          onClick={toggleSidebar}
          className="ml-auto p-1.5 rounded-md hover:bg-white/10 transition-colors text-white/60 hover:text-white"
          aria-label={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav — los items se agregarán cuando se definan los módulos */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        <NavLink
          to="/campaigns"
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm transition-colors',
              isActive
                ? 'bg-[rgba(249,61,133,0.18)] text-white'
                : 'text-white/65 hover:text-white hover:bg-white/[0.07]'
            )
          }
        >
          <Megaphone size={16} className="shrink-0" />
          {!sidebarCollapsed && <span>Campañas</span>}
        </NavLink>
        <NavLink
          to="/leads"
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm transition-colors',
              isActive
                ? 'bg-[rgba(249,61,133,0.18)] text-white'
                : 'text-white/65 hover:text-white hover:bg-white/[0.07]'
            )
          }
        >
          <Inbox size={16} className="shrink-0" />
          {!sidebarCollapsed && <span>Leads</span>}
        </NavLink>
        <NavLink
          to="/dictionaries"
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm transition-colors',
              isActive
                ? 'bg-[rgba(249,61,133,0.18)] text-white'
                : 'text-white/65 hover:text-white hover:bg-white/[0.07]'
            )
          }
        >
          <BookOpen size={16} className="shrink-0" />
          {!sidebarCollapsed && <span>Diccionarios</span>}
        </NavLink>
        <NavLink
          to="/executives"
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm transition-colors',
              isActive
                ? 'bg-[rgba(249,61,133,0.18)] text-white'
                : 'text-white/65 hover:text-white hover:bg-white/[0.07]'
            )
          }
        >
          <Users size={16} className="shrink-0" />
          {!sidebarCollapsed && <span>Ejecutivos</span>}
        </NavLink>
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
              <p className="text-[11px] text-white/40 truncate capitalize">{user.roles?.[0]?.name ?? 'Usuario'}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-white/50 hover:text-white hover:bg-white/[0.07] transition-colors"
        >
          <LogOut size={16} className="shrink-0" />
          {!sidebarCollapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </aside>
  )
}
