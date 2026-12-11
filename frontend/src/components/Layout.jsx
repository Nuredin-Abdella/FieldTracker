import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, LogOut, FileText, Users, BarChart3, Clock, User, Shield } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import StatusIndicator from './offline/StatusIndicator'
import OfflineWarningBanner from './offline/OfflineWarningBanner'
import PendingOperationsCounter from './offline/PendingOperationsCounter'
import '../styles/layout.css'

export const Layout = ({ children }) => {
  const { user, logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

  const navigationItems = [
    { label: 'Dashboard', path: '/dashboard', icon: BarChart3, roles: ['field_worker', 'coordinator', 'admin'] },
    { label: 'Create Report', path: '/reports/create', icon: FileText, roles: ['field_worker', 'coordinator', 'admin'] },
    { label: 'My Reports', path: '/reports/my', icon: FileText, roles: ['field_worker', 'coordinator', 'admin'] },
    { label: 'All Reports', path: '/reports/all', icon: Users, roles: ['coordinator', 'admin'] },
    { label: 'Sync Center', path: '/sync', icon: BarChart3, roles: ['field_worker', 'coordinator', 'admin'] },
    { label: 'Activity', path: '/activity', icon: Clock, roles: ['coordinator', 'admin'] },
    { label: 'Admin', path: '/admin', icon: Shield, roles: ['coordinator'] },
  ]

  const filteredNavItems = navigationItems.filter(item => item.roles.includes(user?.role))

  const handleLogout = () => {
    logout()
  }

  const sidebarClass = sidebarOpen ? 'layout-sidebar open' : 'layout-sidebar'
  const navLinkClass = (path) => isActive(path) ? 'sidebar-nav-link active' : 'sidebar-nav-link'

  return (
    <div className='layout'>
      <OfflineWarningBanner />
      
      <aside className={sidebarClass}>
        <div className='sidebar-logo'>
          <FileText size={24} />
          <span>FieldTracks</span>
        </div>

        <nav className='sidebar-nav'>
          {filteredNavItems.map((item) => (
            <li key={item.path} className='sidebar-nav-item'>
              <Link
                to={item.path}
                className={navLinkClass(item.path)}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </nav>

        <div style={{ position: 'absolute', bottom: 0, width: '100%', borderTop: '1px solid var(--color-gray-200)', padding: 'var(--spacing-4)' }}>
          <Link to='/profile' className='sidebar-nav-link' onClick={() => setSidebarOpen(false)}>
            <User size={20} />
            <span>Profile</span>
          </Link>
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-4)',
              padding: 'var(--spacing-4) var(--spacing-6)',
              color: 'var(--color-gray-600)',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
            }}
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main style={{ display: 'flex', flexDirection: 'column' }}>
        <header className='layout-header'>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              display: 'none',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <Menu size={24} />
          </button>

          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: '600' }}>FieldTracks</h1>

          <div className='header-user-menu' style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <StatusIndicator />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className='user-avatar'>{user?.email?.charAt(0).toUpperCase()}</div>
              <div>
                <p style={{ fontSize: 'var(--font-size-sm)', fontWeight: '600' }}>{user?.first_name || 'User'}</p>
                <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>{user?.role}</p>
              </div>
            </div>
          </div>
        </header>

        <div className='layout-content'>
          {children}
        </div>
      </main>

      <PendingOperationsCounter />
    </div>
  )
}

