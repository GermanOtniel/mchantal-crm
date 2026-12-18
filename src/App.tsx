import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { RequirePermission } from '@/components/auth/PermissionGate'
import { useAuthStore } from '@/store/authStore'
import { hasPermission, PERMISSIONS } from '@/lib/rbac/permissions'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { LeadCapturePage } from '@/pages/LeadCapturePage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { CampaignAnalyticsPage } from '@/pages/CampaignAnalyticsPage'
import { CampaignsListPage } from '@/pages/CampaignsListPage'
import { CampaignFormPage } from '@/pages/CampaignFormPage'
import { DictionariesPage } from '@/pages/DictionariesPage'
import { DictionaryEditorPage } from '@/pages/DictionaryEditorPage'
import { ExecutivesPage } from '@/pages/ExecutivesPage'
import { LeadsPage } from '@/pages/LeadsPage'
import { LeadAttendPage } from '@/pages/LeadAttendPage'
import { RolesPage } from '@/pages/RolesPage'
import { TemplatesPage } from '@/pages/TemplatesPage'
import { UsersPage } from '@/pages/UsersPage'
import { SettingsPage } from '@/pages/SettingsPage'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? <Navigate to="/" replace /> : <>{children}</>
}

function FallbackRoute() {
  const { isAuthenticated } = useAuthStore()
  return <Navigate to={isAuthenticated ? '/' : '/login'} replace />
}

function HomeRedirect() {
  const permissions = useAuthStore((s) => s.user?.permissions ?? [])

  if (hasPermission(permissions, PERMISSIONS.ANALYTICS_READ)) {
    return <Navigate to="/analytics" replace />
  }
  if (hasPermission(permissions, PERMISSIONS.CAMPAIGNS_MANAGE)) {
    return <Navigate to="/campaigns" replace />
  }
  if (hasPermission(permissions, PERMISSIONS.ROLES_MANAGE)) {
    return <Navigate to="/settings/roles" replace />
  }
  if (hasPermission(permissions, PERMISSIONS.USERS_MANAGE)) {
    return <Navigate to="/settings/users" replace />
  }
  if (hasPermission(permissions, PERMISSIONS.LEADS_READ)) {
    return <Navigate to="/leads" replace />
  }

  return (
    <div className="mx-auto max-w-lg rounded-xl border border-surface-border bg-surface-card p-6 text-center">
      <h1 className="text-lg font-semibold text-text-base">Sin acceso asignado</h1>
      <p className="mt-2 text-sm text-text-muted">
        Tu cuenta no tiene permisos configurados. Contacta a un administrador.
      </p>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<HomeRedirect />} />
        <Route path="dashboard" element={<HomeRedirect />} />
        <Route
          path="analytics"
          element={
            <RequirePermission permission={PERMISSIONS.ANALYTICS_READ}>
              <AnalyticsPage />
            </RequirePermission>
          }
        />
        <Route
          path="analytics/campaigns/:id"
          element={
            <RequirePermission permission={PERMISSIONS.ANALYTICS_READ}>
              <CampaignAnalyticsPage />
            </RequirePermission>
          }
        />
        <Route
          path="leads"
          element={
            <RequirePermission permission={PERMISSIONS.LEADS_READ}>
              <LeadsPage />
            </RequirePermission>
          }
        />
        {/* Ver un lead: `leads.view` (solo lectura) o `leads.attend` (operador). */}
        <Route
          path="leads/:id/attend"
          element={
            <RequirePermission permission={[PERMISSIONS.LEADS_VIEW, PERMISSIONS.LEADS_ATTEND]}>
              <LeadAttendPage />
            </RequirePermission>
          }
        />
        <Route
          path="settings"
          element={
            <PrivateRoute>
              <SettingsPage />
            </PrivateRoute>
          }
        />
        <Route
          path="campaigns"
          element={
            <RequirePermission permission={PERMISSIONS.CAMPAIGNS_MANAGE}>
              <CampaignsListPage />
            </RequirePermission>
          }
        />
        <Route
          path="campaigns/new"
          element={
            <RequirePermission permission={PERMISSIONS.CAMPAIGNS_MANAGE}>
              <CampaignFormPage />
            </RequirePermission>
          }
        />
        <Route
          path="campaigns/:id/edit"
          element={
            <RequirePermission permission={PERMISSIONS.CAMPAIGNS_MANAGE}>
              <CampaignFormPage />
            </RequirePermission>
          }
        />
        <Route
          path="dictionaries"
          element={
            <RequirePermission permission={[PERMISSIONS.MATCHER_DICTIONARIES_READ, PERMISSIONS.MATCHER_DICTIONARIES_MANAGE]}>
              <DictionariesPage />
            </RequirePermission>
          }
        />
        <Route
          path="dictionaries/new"
          element={
            <RequirePermission permission={PERMISSIONS.MATCHER_DICTIONARIES_MANAGE}>
              <DictionaryEditorPage />
            </RequirePermission>
          }
        />
        <Route
          path="dictionaries/:id/edit"
          element={
            <RequirePermission permission={PERMISSIONS.MATCHER_DICTIONARIES_MANAGE}>
              <DictionaryEditorPage />
            </RequirePermission>
          }
        />
        <Route
          path="executives"
          element={
            <RequirePermission permission={PERMISSIONS.USERS_MANAGE}>
              <ExecutivesPage />
            </RequirePermission>
          }
        />
        <Route
          path="settings/roles"
          element={
            <RequirePermission permission={PERMISSIONS.ROLES_MANAGE}>
              <RolesPage />
            </RequirePermission>
          }
        />
        <Route
          path="settings/users"
          element={
            <RequirePermission permission={PERMISSIONS.USERS_MANAGE}>
              <UsersPage />
            </RequirePermission>
          }
        />
        <Route
          path="plantillas"
          element={
            <RequirePermission permission={PERMISSIONS.WHATSAPP_TEMPLATES_MANAGE}>
              <TemplatesPage />
            </RequirePermission>
          }
        />
      </Route>

      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />
      <Route
        path="/reset-password"
        element={
          <PublicRoute>
            <ResetPasswordPage />
          </PublicRoute>
        }
      />

      <Route path="/go/:slug" element={<LeadCapturePage />} />

      <Route path="*" element={<FallbackRoute />} />
    </Routes>
  )
}