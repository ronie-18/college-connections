import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { useAuth } from './context/AuthContext'
import { ConnectionsPage, NotificationsPage, ProfilePage } from './pages/Community'
import Dashboard from './pages/Dashboard'
import ForumPage from './pages/Forum'
import { AlumniDirectory, JobsPage } from './pages/Opportunities'
import { AuthPage, LandingPage } from './pages/PublicPages'

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <div className="text-center">
          <span className="loader mx-auto" />
          <p className="mt-4 text-sm text-slate-500">Loading your workspace…</p>
        </div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/forum" element={<ForumPage />} />
        <Route path="/alumni" element={<ProtectedRoute roles={['STUDENT']}><AlumniDirectory /></ProtectedRoute>} />
        <Route path="/connections" element={<ProtectedRoute roles={['STUDENT', 'ALUMNI']}><ConnectionsPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute roles={['STUDENT', 'ALUMNI']}><ProfilePage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute roles={['STUDENT', 'ALUMNI']}><NotificationsPage /></ProtectedRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
