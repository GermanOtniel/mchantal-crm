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
        <h1 className="text-xl sm:text-2xl font-semibold text-text-base">Usuarios</h1>
        <p className="text-sm text-text-muted">Asigna roles a los usuarios del sistema.</p>
      </div>

      {usersQuery.isLoading ? (
        <p className="text-sm text-text-muted">Cargando…</p>
      ) : users.length === 0 ? (
        <div className="rounded-lg border border-dashed border-surface-border bg-surface-card p-10 text-center text-sm text-text-muted">
          Aún no hay usuarios.
        </div>
      ) : (
        <>
          {/* ── Mobile: cards ── */}
          <div className="flex flex-col gap-3 lg:hidden">
            {users.map((user) => (
              <div key={user.id} className="rounded-lg border border-surface-border bg-surface-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-text-base truncate">{user.fullName}</span>
                  <Button variant="ghost" size="sm" onClick={() => setManaging(user)} aria-label={`Gestionar roles de ${user.fullName}`}>
                    <UserCog className="size-4" />
                  </Button>
                </div>
                <p className="text-xs text-text-muted truncate">{user.email}</p>
                <div className="flex flex-wrap gap-1 pt-1 border-t border-surface-border/60">
                  {user.roles.length === 0 ? (
                    <Badge variant="outline" className="text-text-muted">Sin rol</Badge>
                  ) : (
                    user.roles.map((r) => (
                      <Badge key={r.id} variant="secondary">{r.name}</Badge>
                    ))
                  )}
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
          </div>
        </>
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