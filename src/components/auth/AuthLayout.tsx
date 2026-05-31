import { Link } from 'react-router-dom'
import { Toaster } from 'sonner'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: React.ReactNode
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="flex flex-col justify-center bg-brand-primary px-8 py-10 text-white md:w-1/2 md:px-12 md:py-16">
        <Link to="/login" className="mb-8 inline-block">
          <p className="text-[10px] tracking-[0.2em] text-white/60 uppercase">CRM</p>
          <p className="text-xl font-medium md:text-2xl">Madame Chantal</p>
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        <p className="mt-2 max-w-sm text-sm text-white/80 md:text-base">{subtitle}</p>
      </aside>

      <main className="flex flex-1 items-center justify-center bg-surface-bg px-4 py-10 md:px-8">
        <div className="w-full max-w-md rounded-xl border border-surface-border bg-surface-card p-6 shadow-lg md:p-8">
          {children}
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
