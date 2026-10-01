import { type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { state } = useAuth()
  const location = useLocation()
  if (state.isLoading) {
    return (
      <main className="loading-screen">
        <div className="spinner" />
        <p>Checking your session…</p>
      </main>
    )
  }
  if (!state.session) return <Navigate to={`/login?redirectTo=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (adminOnly && !state.isAdmin) return <Navigate to="/" replace />
  return <>{children}</>
}
