import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import Dashboard from './admin/Dashboard'

export default function RoleHome() {
  const { hasRole } = useAuth()
  if (hasRole('Admin', 'Trainer')) return <Dashboard />
  if (hasRole('Parent', 'Player')) return <Navigate to="/app/parent" replace />
  return <Navigate to="/app/parent" replace />
}
