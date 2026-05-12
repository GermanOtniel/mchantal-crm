import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { useAuthStore } from '@/store/authStore'

// Las rutas se irán agregando módulo por módulo

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      {/* Ruta protegida con layout */}
      <Route
        path="/"
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        {/* Aquí irán las rutas de cada módulo */}
        <Route path="dashboard" element={<><h1>Dashboard</h1></>} />
        <Route path="leads" element={<><h1>Leads</h1></>} />
      </Route>

      <Route path="/login" element={<><h1>Login</h1></>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
