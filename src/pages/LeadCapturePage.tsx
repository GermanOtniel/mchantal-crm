import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Loader2, MessageCircle, AlertCircle } from 'lucide-react'
import { createPublicLeadCapture } from '@/lib/api/public'

type Status = 'loading' | 'redirecting' | 'error'

export function LeadCapturePage() {
  const { slug } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState<Status>('loading')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (!slug) {
      setStatus('error')
      setErrorMsg('Falta el identificador de la campaña.')
      return
    }
    let cancelled = false
    const origin = searchParams.get('origin') ?? undefined
    createPublicLeadCapture(slug, origin)
      .then(({ redirectUrl }) => {
        if (cancelled) return
        setStatus('redirecting')
        window.location.replace(redirectUrl)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setStatus('error')
        const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code
        setErrorMsg(
          code === 'CAMPAIGN_NOT_FOUND'
            ? 'Campaña no encontrada.'
            : 'No se pudo iniciar la conversación. Intenta de nuevo más tarde.'
        )
      })
    return () => {
      cancelled = true
    }
  }, [slug, searchParams])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-bg px-6 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-brand-secondary">
        <MessageCircle className="size-7 text-brand-secondary-text" />
      </div>

      {status === 'error' ? (
        <>
          <AlertCircle className="size-6 text-destructive" />
          <p className="text-sm text-text-base">{errorMsg}</p>
        </>
      ) : (
        <>
          <h1 className="text-lg font-semibold text-text-base">Abriendo WhatsApp…</h1>
          <div className="flex items-center gap-2 text-sm text-text-muted">
            <Loader2 className="size-4 animate-spin" />
            Te estamos redirigiendo a la conversación.
          </div>
        </>
      )}
    </div>
  )
}