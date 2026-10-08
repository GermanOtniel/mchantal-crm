import { useEffect, useState } from 'react'
import { useNotificationsStore } from '@/store/notificationsStore'
import { Switch } from '@/components/ui/switch'
import { ChangePasswordForm } from '@/components/settings/ChangePasswordForm'

export function SettingsPage() {
  const { prefs, setEnabled, setSound, loadPrefs } = useNotificationsStore()
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  useEffect(() => {
    loadPrefs()
  }, [loadPrefs])

  const permissionStatus =
    typeof Notification === 'undefined'
      ? 'unsupported'
      : Notification.permission

  async function handleToggleEnabled(checked: boolean) {
    if (checked) {
      if (typeof Notification === 'undefined') {
        setStatusMessage('Tu navegador no soporta notificaciones')
        return
      }
      if (Notification.permission === 'denied') {
        setStatusMessage('Las notificaciones están bloqueadas por el navegador')
        return
      }
      if (Notification.permission === 'default') {
        const result = await Notification.requestPermission()
        if (result === 'granted') {
          setEnabled(true)
          setStatusMessage('Notificaciones activadas')
        } else if (result === 'denied') {
          setEnabled(false)
          setStatusMessage('Las notificaciones fueron bloqueadas por el navegador')
        } else {
          setEnabled(false)
        }
      } else if (Notification.permission === 'granted') {
        setEnabled(true)
        setStatusMessage('Notificaciones activadas')
      }
    } else {
      setEnabled(false)
      setStatusMessage('Notificaciones desactivadas')
    }
  }

  function handleToggleSound(checked: boolean) {
    setSound(checked)
  }

  const statusLabel =
    permissionStatus === 'unsupported'
      ? 'No soportadas'
      : permissionStatus === 'denied'
        ? 'Bloqueadas por el navegador'
        : prefs.enabled
          ? 'Activadas'
          : 'Desactivadas'

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-xl sm:text-2xl font-semibold text-text-base">Configuración</h1>

      <div className="rounded-lg border border-surface-border bg-surface-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-text-base">Notificaciones de navegador</h2>
          <p className="text-xs text-text-muted mt-1">
            Recibe una notificación cuando un lead te escribe y no estás en su conversación.
          </p>
        </div>

        <div className="flex items-center justify-between py-2 border-t border-surface-border">
          <div>
            <p className="text-sm text-text-base">Activar notificaciones</p>
            <p className="text-xs text-text-muted mt-0.5">
              Estado: <span className="font-medium">{statusLabel}</span>
            </p>
          </div>
          <Switch
            checked={prefs.enabled}
            onCheckedChange={handleToggleEnabled}
            disabled={permissionStatus === 'denied' || permissionStatus === 'unsupported'}
            aria-label="Activar notificaciones"
          />
        </div>

        <div className="flex items-center justify-between py-2 border-t border-surface-border">
          <div>
            <p className="text-sm text-text-base">Sonido de notificación</p>
            <p className="text-xs text-text-muted mt-0.5">
              Reproduce un beep al recibir un mensaje nuevo.
            </p>
          </div>
          <Switch
            checked={prefs.sound}
            onCheckedChange={handleToggleSound}
            disabled={!prefs.enabled}
            aria-label="Sonido de notificación"
          />
        </div>

        {statusMessage && (
          <p className="text-xs text-text-muted border-t border-surface-border pt-3">
            {statusMessage}
          </p>
        )}
      </div>

      <div className="rounded-lg border border-surface-border bg-surface-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-text-base">Seguridad</h2>
          <p className="text-xs text-text-muted mt-1">
            Cambia tu contraseña de acceso al CRM.
          </p>
        </div>
        <ChangePasswordForm />
      </div>
    </div>
  )
}