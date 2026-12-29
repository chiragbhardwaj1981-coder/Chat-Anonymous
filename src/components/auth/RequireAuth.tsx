import { LoaderCircle } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../features/auth/hooks/useAuth'

export function RequireAuth() {
  const { session, loading, error } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <LoaderCircle className="animate-spin text-blue-400" aria-label="Loading session" />
      </div>
    )
  }

  if (error) {
    return (
      <div role="alert" className="mx-auto max-w-xl px-4 py-16 text-center text-red-200">
        {error.message}
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
