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
import { setUserRoles, type Role, type UserWithRoles } from '@/lib/api/rbac'
import { useAuthStore, authUserToSessionUser } from '@/store/authStore'
import { fetchMe } from '@/lib/api/auth'

type Props = {
  user: UserWithRoles | null
  roles: Role[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function UserRolesDialog({ user, roles, open, onOpenChange }: Props) {
  const queryClient = useQueryClient()
  const currentUserId = useAuthStore((s) => s.user?.id)
  const [selected, setSelected] = useState<string[]>([])

  useEffect(() => {
    if (user) setSelected(user.roles.map((r) => r.id))
  }, [user, open])

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const mutation = useMutation({
    mutationFn: (ids: string[]) => setUserRoles(user!.id, ids),
    onSuccess: async () => {
      toast.success('Roles actualizados')
      void queryClient.invalidateQueries({ queryKey: ['rbac', 'users'] })
      // Si el target es el usuario en sesión, refrescar sus permisos
      if (user && currentUserId === user.id) {
        try {
          const me = await fetchMe()
          useAuthStore.getState().updateUser(authUserToSessionUser(me))
        } catch {
          // ignorar: el refresh-on-401 lo maneja
        }
      }
      onOpenChange(false)
    },
    onError: () => toast.error('No se pudieron actualizar los roles.'),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Roles de {user?.fullName}</DialogTitle>
          <DialogDescription>
            Selecciona los roles que tendrá este usuario.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[55vh] space-y-2 overflow-y-auto py-1">
          {roles.length === 0 && (
            <p className="text-sm text-text-muted">No hay roles disponibles.</p>
          )}
          {roles.map((role) => (
            <label
              key={role.id}
              className="flex cursor-pointer items-start gap-2 rounded-md p-2 hover:bg-surface-bg"
            >
              <Checkbox
                checked={selected.includes(role.id)}
                onCheckedChange={() => toggle(role.id)}
              />
              <div className="leading-tight">
                <span className="text-sm text-text-base">{role.name}</span>
                {role.description && (
                  <p className="text-xs text-text-muted">{role.description}</p>
                )}
              </div>
            </label>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(selected)}
          >
            {mutation.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}