import { type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function LoadingSkeleton() {
  return <main style={{ minHeight: '80vh', display: 'grid', placeItems: 'center' }}><div style={{ textAlign: 'center' }}><div className="logo-mark" style={{ width: 60, height: 60, margin: '0 auto' }}></div><h3 style={{ marginTop: 12 }}>Checking session…</h3></div></main>
}

export default function ProtectedRoute({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { state } = useAuth()
  if (!state) return <LoadingSkeleton />
  if (state.isLoading) return <LoadingSkeleton />
  const location = useLocation()
  if (!state.session) return <Navigate to={`/login?redirectTo=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (adminOnly && !state.isAdmin) return <Navigate to="/" replace />
  return <>{children}</>
}
