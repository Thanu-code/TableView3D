import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'

export default function AdminRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p className="text-muted">Loading...</p>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (!user.roles.some((role) => role === 'Admin' || role === 'Owner')) {
    return <p className="text-booked">You don't have access to this page.</p>
  }

  return <Outlet />
}
