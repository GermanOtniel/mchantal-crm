import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { useAuthStore } from '@/store/authStore'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { LeadCapturePage } from '@/pages/LeadCapturePage'
import { CampaignsListPage } from '@/pages/CampaignsListPage'
import { CampaignFormPage } from '@/pages/CampaignFormPage'
import { DictionariesPage } from '@/pages/DictionariesPage'
import { DictionaryEditorPage } from '@/pages/DictionaryEditorPage'
import { ExecutivesPage } from '@/pages/ExecutivesPage'
import { LeadsPage } from '@/pages/LeadsPage'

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
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<><h1>Dashboard</h1></>} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="campaigns" element={<CampaignsListPage />} />
        <Route path="campaigns/new" element={<CampaignFormPage />} />
        <Route path="campaigns/:id/edit" element={<CampaignFormPage />} />
        <Route path="dictionaries" element={<DictionariesPage />} />
        <Route path="dictionaries/new" element={<DictionaryEditorPage />} />
        <Route path="dictionaries/:id/edit" element={<DictionaryEditorPage />} />
        <Route path="executives" element={<ExecutivesPage />} />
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
