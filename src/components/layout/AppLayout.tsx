import { Outlet } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Sidebar } from './Sidebar'
import { useUIStore } from '@/store/uiStore'
import { cn } from '@/lib/utils'

export function AppLayout() {
  const { sidebarCollapsed } = useUIStore()

  return (
    <div className="flex h-screen overflow-hidden bg-[#fbfafa]">
      <Sidebar />

      <main
        className={cn(
          'flex-1 overflow-y-auto transition-all duration-300',
          sidebarCollapsed ? 'ml-[68px]' : 'ml-[240px]',
        )}
      >
        <div className="min-h-full p-6">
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
