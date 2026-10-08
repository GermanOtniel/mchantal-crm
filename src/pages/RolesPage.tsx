import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, ShieldCheck, Pencil, Trash2, KeyRound } from 'lucide-react'
import { fetchPermissions, fetchRoles, deleteRole, type Role } from '@/lib/api/rbac'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { RolePermissionsDialog } from '@/components/rbac/RolePermissionsDialog'
import { RoleFormDialog } from '@/components/rbac/RoleFormDialog'
import { toast } from 'sonner'

export function RolesPage() {
  const queryClient = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Role | null>(null)
  const [permsFor, setPermsFor] = useState<Role | null>(null)
  const [deleting, setDeleting] = useState<Role | null>(null)

  const rolesQuery = useQuery({ queryKey: ['rbac', 'roles'], queryFn: fetchRoles })
  const permsQuery = useQuery({ queryKey: ['rbac', 'permissions'], queryFn: fetchPermissions })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteRole(id),
    onSuccess: () => {
      toast.success('Rol eliminado')
      void queryClient.invalidateQueries({ queryKey: ['rbac', 'roles'] })
      setDeleting(null)
    },
    onError: () => toast.error('No se pudo eliminar el rol.'),
  })

  const roles = rolesQuery.data ?? []

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-text-base">Roles</h1>
          <p className="text-sm text-text-muted">Gestiona roles y sus permisos en el sistema.</p>
        </div>
        <Button onClick={() => { setEditing(null); setFormOpen(true) }}>
          <Plus className="size-4" /> Nuevo rol
        </Button>
      </div>

      {rolesQuery.isLoading ? (
        <p className="text-sm text-text-muted">Cargando…</p>
      ) : roles.length === 0 ? (
        <div className="rounded-lg border border-dashed border-surface-border bg-surface-card p-10 text-center text-sm text-text-muted">
          Aún no hay roles.
        </div>
      ) : (
        <>
          {/* ── Mobile: cards ── */}
          <div className="flex flex-col gap-3 lg:hidden">
            {roles.map((role) => (
              <div key={role.id} className="rounded-lg border border-surface-border bg-surface-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-text-base truncate">{role.name}</div>
                    <code className="text-xs text-text-muted">{role.slug}</code>
                  </div>
                  {role.isSystem ? (
                    <Badge variant="outline" className="shrink-0 gap-1">
                      <ShieldCheck className="size-3" /> Sistema
                    </Badge>
                  ) : (
                    <Badge variant="ghost" className="shrink-0 text-text-muted">Personalizado</Badge>
                  )}
                </div>
                {role.description && (
                  <p className="text-xs text-text-muted truncate">{role.description}</p>
                )}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-surface-border/60">
                  <Badge variant="secondary">{role.permissions.length} permisos</Badge>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setPermsFor(role)} aria-label={`Permisos de ${role.name}`}>
                      <KeyRound className="size-4" />
                    </Button>
                    {!role.isSystem && (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => { setEditing(role); setFormOpen(true) }} aria-label={`Editar ${role.name}`}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDeleting(role)} aria-label={`Eliminar ${role.name}`}>
                          <Trash2 className="size-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Desktop: table ── */}
          <div className="hidden lg:block">
            <div className="overflow-hidden rounded-lg border border-surface-border bg-surface-card">
            <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rol</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Permisos</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell>
                    <div className="font-medium text-text-base">{role.name}</div>
                    <code className="text-xs text-text-muted">{role.slug}</code>
                  </TableCell>
                  <TableCell className="text-text-muted">
                    {role.description ?? '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{role.permissions.length}</Badge>
                  </TableCell>
                  <TableCell>
                    {role.isSystem ? (
                      <Badge variant="outline" className="gap-1">
                        <ShieldCheck className="size-3" /> Sistema
                      </Badge>
                    ) : (
                      <Badge variant="ghost" className="text-text-muted">Personalizado</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPermsFor(role)}
                        aria-label={`Permisos de ${role.name}`}
                      >
                        <KeyRound className="size-4" />
                      </Button>
                      {!role.isSystem && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setEditing(role); setFormOpen(true) }}
                            aria-label={`Editar ${role.name}`}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleting(role)}
                            aria-label={`Eliminar ${role.name}`}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
            </div>
          </div>
        </>
      )}

      <RoleFormDialog role={editing} open={formOpen} onOpenChange={setFormOpen} />
      <RolePermissionsDialog
        role={permsFor}
        permissions={permsQuery.data ?? []}
        open={Boolean(permsFor)}
        onOpenChange={(o) => !o && setPermsFor(null)}
      />

      <Dialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Eliminar rol</DialogTitle>
            <DialogDescription>
              ¿Seguro que quieres eliminar el rol “{deleting?.name}”? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleting && deleteMutation.mutate(deleting.id)}
            >
              {deleteMutation.isPending ? 'Eliminando…' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}