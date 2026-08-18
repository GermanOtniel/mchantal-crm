import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { setRolePermissions, type Permission, type Role } from '@/lib/api/rbac'

type Props = {
  role: Role | null
  permissions: Permission[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function RolePermissionsDialog({ role, permissions, open, onOpenChange }: Props) {
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<string[]>([])

  const readOnly = role?.isSystem ?? false

  useEffect(() => {
    if (role) setSelected(role.permissions.map((p) => p.key))
  }, [role, open])

  const modules = Array.from(new Set(permissions.map((p) => p.module))).sort()
  const byModule = (mod: string) => permissions.filter((p) => p.module === mod)

  const toggle = (key: string) =>
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    )
  const toggleModule = (mod: string) => {
    const keys = byModule(mod).map((p) => p.key)
    setSelected((prev) =>
      keys.every((k) => prev.includes(k))
        ? prev.filter((k) => !keys.includes(k))
        : Array.from(new Set([...prev, ...keys]))
    )
  }

  const mutation = useMutation({
    mutationFn: (keys: string[]) => setRolePermissions(role!.id, keys),
    onSuccess: () => {
      toast.success('Permisos actualizados')
      void queryClient.invalidateQueries({ queryKey: ['rbac', 'roles'] })
      onOpenChange(false)
    },
    onError: () => toast.error('No se pudieron actualizar los permisos.'),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Permisos de {role?.name}</DialogTitle>
          <DialogDescription>
            {readOnly
              ? 'Rol del sistema: los permisos no se pueden modificar.'
              : 'Selecciona los permisos que tendrá este rol.'}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[55vh] space-y-4 overflow-y-auto py-2">
          {modules.map((mod) => {
            const items = byModule(mod)
            const allOn = items.every((p) => selected.includes(p.key))
            return (
              <div key={mod} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`mod-${mod}`}
                    checked={allOn}
                    disabled={readOnly}
                    onCheckedChange={() => toggleModule(mod)}
                  />
                  <Label htmlFor={`mod-${mod}`} className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                    {mod}
                  </Label>
                </div>
                <div className="ml-6 space-y-2">
                  {items.map((p) => (
                    <div key={p.key} className="flex items-start gap-2">
                      <Checkbox
                        id={p.key}
                        checked={selected.includes(p.key)}
                        disabled={readOnly}
                        onCheckedChange={() => toggle(p.key)}
                      />
                      <div className="leading-tight">
                        <Label htmlFor={p.key} className="text-sm text-text-base">
                          {p.key}
                        </Label>
                        <p className="text-xs text-text-muted">{p.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            disabled={readOnly || mutation.isPending}
            onClick={() => mutation.mutate(selected)}
          >
            {mutation.isPending ? 'Guardando…' : 'Guardar permisos'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}