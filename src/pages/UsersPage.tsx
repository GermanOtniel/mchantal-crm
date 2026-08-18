import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { UserCog } from 'lucide-react'
import { fetchRoles, fetchUsersWithRoles, type UserWithRoles } from '@/lib/api/rbac'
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
import { UserRolesDialog } from '@/components/rbac/UserRolesDialog'

export function UsersPage() {
  const [managing, setManaging] = useState<UserWithRoles | null>(null)

  const usersQuery = useQuery({ queryKey: ['rbac', 'users'], queryFn: fetchUsersWithRoles })
  const rolesQuery = useQuery({ queryKey: ['rbac', 'roles'], queryFn: fetchRoles })

  const users = usersQuery.data ?? []

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-text-base">Usuarios</h1>
        <p className="text-sm text-text-muted">Asigna roles a los usuarios del sistema.</p>
      </div>

      {usersQuery.isLoading ? (
        <p className="text-sm text-text-muted">Cargando…</p>
      ) : users.length === 0 ? (
        <div className="rounded-lg border border-dashed border-surface-border bg-surface-card p-10 text-center text-sm text-text-muted">
          Aún no hay usuarios.
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-surface-border bg-surface-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium text-text-base">{user.fullName}</TableCell>
                  <TableCell className="text-text-muted">{user.email}</TableCell>
                  <TableCell>
                    {user.roles.length === 0 ? (
                      <Badge variant="outline" className="text-text-muted">Sin rol</Badge>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((r) => (
                          <Badge key={r.id} variant="secondary">{r.name}</Badge>
                        ))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setManaging(user)}
                      aria-label={`Gestionar roles de ${user.fullName}`}
                    >
                      <UserCog className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <UserRolesDialog
        user={managing}
        roles={rolesQuery.data ?? []}
        open={Boolean(managing)}
        onOpenChange={(o) => !o && setManaging(null)}
      />
    </div>
  )
}