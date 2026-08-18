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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createRole, updateRole, type Role } from '@/lib/api/rbac'

type Props = {
  role: Role | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function RoleFormDialog({ role, open, onOpenChange }: Props) {
  const queryClient = useQueryClient()
  const isEdit = Boolean(role && !role.isSystem)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [description, setDescription] = useState('')

  useEffect(() => {
    setName(role?.name ?? '')
    setSlug(role?.slug ?? '')
    setSlugTouched(Boolean(role?.slug))
    setDescription(role?.description ?? '')
  }, [role, open])

  const effectiveSlug = slugTouched ? slug : slugify(name)

  const mutation = useMutation({
    mutationFn: async () => {
      if (isEdit && role) {
        return updateRole(role.id, { name, description: description || null })
      }
      return createRole({
        name,
        slug: slugTouched ? slug || undefined : undefined,
        description: description || null,
        permissionKeys: [],
      })
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Rol actualizado' : 'Rol creado')
      void queryClient.invalidateQueries({ queryKey: ['rbac', 'roles'] })
      onOpenChange(false)
    },
    onError: () => toast.error('No se pudo guardar el rol.'),
  })

  const valid = name.trim().length >= 2

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar rol' : 'Nuevo rol'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Modifica el nombre o la descripción del rol.'
              : 'Crea un rol personalizado. Podrás asignarle permisos después.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="role-name">Nombre</Label>
            <Input
              id="role-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (!slugTouched) setSlug(slugify(e.target.value))
              }}
              placeholder="Ej. Ejecutivo regional"
            />
          </div>
          {!isEdit && (
            <div className="space-y-1.5">
              <Label htmlFor="role-slug">Slug</Label>
              <Input
                id="role-slug"
                value={effectiveSlug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(slugify(e.target.value))
                }}
                placeholder="ejecutivo-regional"
                className="font-mono text-sm"
              />
              <p className="text-xs text-text-muted">Se genera desde el nombre si lo dejas vacío.</p>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="role-desc">Descripción</Label>
            <Input
              id="role-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Opcional"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button disabled={!valid || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? 'Guardando…' : isEdit ? 'Guardar' : 'Crear rol'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}