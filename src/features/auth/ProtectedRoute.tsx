import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './useAuth'

function Loading() {
  return <p className="py-16 text-center text-muted">Cargando…</p>
}

export function ProtectedRoute() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!session) return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />
  return <Outlet />
}

export function AdminRoute() {
  const { isAdmin, loading } = useAuth()
  if (loading) return <Loading />
  if (!isAdmin) return <Navigate to="/" replace />
  return <Outlet />
}
