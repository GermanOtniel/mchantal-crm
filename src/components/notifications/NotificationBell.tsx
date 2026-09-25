import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { fetchLeads } from '@/lib/api/leads'
import { useUnreadCount } from '@/hooks/useUnreadCount'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/lib/rbac/permissions'
import { relativeTime } from '@/lib/utils/relativeTime'

export function NotificationBell() {
  const navigate = useNavigate()
  const canAttendLeads = usePermission(PERMISSIONS.LEADS_ATTEND)
  const { data: unreadCount } = useUnreadCount()
  const [open, setOpen] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const { data } = useQuery({
    queryKey: ['leads', { needsReply: true, sortBy: 'lastMessageReceivedAt', sortOrder: 'desc' as const, pageSize: 20 }],
    queryFn: () =>
      fetchLeads({
        needsReply: true,
        sortBy: 'lastMessageReceivedAt',
        sortOrder: 'desc',
        pageSize: 20,
      }),
    enabled: open && canAttendLeads,
  })

  useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        btnRef.current &&
        !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    const close = () => setOpen(false)
    document.addEventListener('mousedown', handleClick)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  if (!canAttendLeads) return null

  const count = unreadCount ?? 0
  const items = data?.items ?? []

  return (
    <div className="relative">
      <button
        ref={btnRef}
        onClick={() => setOpen((v) => !v)}
        className="relative p-1.5 rounded-md hover:bg-white/10 transition-colors text-white/60 hover:text-white"
        aria-label="Notificaciones"
      >
        <Bell size={16} />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] flex items-center justify-center rounded-full bg-[#f93d85] text-white text-[10px] font-medium leading-none px-0.5">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>
      {open && (
        <div
          ref={panelRef}
          className="absolute right-0 top-full mt-2 w-72 rounded-lg border border-white/10 bg-[#281c2e] shadow-xl z-50 overflow-hidden"
        >
          <div className="px-3 py-2 border-b border-white/10 text-xs font-semibold uppercase tracking-wide text-white/50">
            Requieren respuesta
          </div>
          {items.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-white/40">
              No hay mensajes pendientes
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              {items.map((lead) => (
                <button
                  key={lead.id}
                  onClick={() => {
                    setOpen(false)
                    navigate(`/leads/${lead.id}/attend`)
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-white/[0.07] transition-colors"
                >
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm text-white truncate">
                      {lead.contactName ?? lead.folio ?? lead.contactWaId}
                    </p>
                    <p className="text-xs text-white/40">
                      {relativeTime(lead.lastMessageReceivedAt)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}