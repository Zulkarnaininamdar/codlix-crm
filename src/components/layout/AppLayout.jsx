import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import './AppLayout.css'

function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const { user, authLoading } = useAuth()
  const location = useLocation()

  if (authLoading) return null
  if (!user) return <Navigate to="/" replace />

  if (
    user.role === 'social-media-manager' &&
    !location.pathname.startsWith('/marketing/social') &&
    location.pathname !== '/profile'
  ) {
    return <Navigate to="/marketing/social" replace />
  }

  // HR is its own area, confined the same way Social Media is: nothing from Sales or Social
  // shows here, and HR does not show in the Sales or Social dashboards either.
  if (
    user.role === 'hr-manager' &&
    !location.pathname.startsWith('/hr') &&
    location.pathname !== '/profile'
  ) {
    return <Navigate to="/hr" replace />
  }

  if (location.pathname.startsWith('/team') && user.role !== 'sales-manager') {
    return <Navigate to="/dashboard" replace />
  }

  if (location.pathname.startsWith('/clients') && user.role !== 'sales-manager') {
    return <Navigate to="/dashboard" replace />
  }

  if (location.pathname.startsWith('/website-leads') && user.role !== 'sales-manager') {
    return <Navigate to="/dashboard" replace />
  }

  if (location.pathname.startsWith('/projects') && user.role !== 'sales-manager') {
    return <Navigate to="/dashboard" replace />
  }

  if (location.pathname.startsWith('/finance') && user.role !== 'sales-manager') {
    return <Navigate to="/dashboard" replace />
  }

  if (location.pathname.startsWith('/insights') && user.role !== 'sales-manager') {
    return <Navigate to="/dashboard" replace />
  }

  // Calling and Lead Finder AI are sales-manager tools; executives don't see them.
  if (
    (location.pathname.startsWith('/leadfinder') || location.pathname.startsWith('/calling')) &&
    user.role !== 'sales-manager'
  ) {
    return <Navigate to="/dashboard" replace />
  }

  function handleMenuClick() {
    if (window.innerWidth <= 1024) {
      setMobileOpen((v) => !v)
    } else {
      setSidebarOpen((v) => !v)
    }
  }

  return (
    <div className="app-layout">
      <div
        className={`app-layout__sidebar${mobileOpen ? ' is-open' : ''}${!sidebarOpen ? ' is-collapsed' : ''}`}
      >
        <Sidebar />
      </div>

      {mobileOpen && (
        <div className="app-layout__backdrop" onClick={() => setMobileOpen(false)} />
      )}

      <div className="app-layout__main">
        <Topbar onMenuClick={handleMenuClick} />
        <main className="app-layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AppLayout
