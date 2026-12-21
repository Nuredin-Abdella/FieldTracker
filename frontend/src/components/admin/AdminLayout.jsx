import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  FileText,
  History,
  RefreshCw,
  Settings,
  Shield,
  LogOut,
  Menu,
  X,
  Download
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { adminAPI } from '../../services/api';
import networkStatusMonitor from '../../services/offline/NetworkStatusMonitor';
import OfflineWarningBanner from '../offline/OfflineWarningBanner';
import { RoleBadge } from '../RoleAndStatusBadges';
import { colors, typography, borderRadius } from '../../theme/designSystem';

export const AdminLayout = ({ children, pendingCountOverride }) => {
  const { user, logout } = useAuth();
  const { canInstall, promptInstall } = usePWAInstall();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingRegistrations, setPendingRegistrations] = useState(0);
  const [isOnline, setIsOnline] = useState(
    () => (typeof navigator !== 'undefined' ? navigator.onLine !== false : true)
  );

  useEffect(() => {
    const info = networkStatusMonitor.getStatusInfo?.();
    if (info && typeof info.isOnline === 'boolean') {
      setIsOnline(info.isOnline);
    }
    const unsub = networkStatusMonitor.subscribe((status) => {
      setIsOnline(status === 'online');
    });
    return () => {
      unsub?.();
    };
  }, []);

  useEffect(() => {
    if (typeof pendingCountOverride === 'number') {
      setPendingRegistrations(pendingCountOverride);
      return;
    }
    let mounted = true;
    adminAPI
      .getDashboardStats()
      .then((res) => {
        if (mounted) {
          setPendingRegistrations(res.data?.data?.users?.pending || 0);
        }
      })
      .catch(() => {
        // Non-fatal in sidebar badge fetch
      });
    return () => {
      mounted = false;
    };
  }, [location.pathname, pendingCountOverride]);

  const isActive = (path) => {
    if (path === '/admin/dashboard') {
      return location.pathname === '/admin/dashboard' || location.pathname === '/admin';
    }
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const navigationItems = [
    { label: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'User Management', path: '/admin/users', icon: Users },
    {
      label: 'Registration Requests',
      path: '/admin/registrations',
      icon: UserCheck,
      badge: pendingRegistrations
    },
    { label: 'All Reports', path: '/admin/reports', icon: FileText },
    { label: 'Activity Logs', path: '/admin/activity', icon: History },
    { label: 'Synchronization Monitoring', path: '/admin/sync', icon: RefreshCw },
    { label: 'Settings', path: '/admin/settings', icon: Settings }
  ];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const getPageLabel = () => {
    if (location.pathname.startsWith('/admin/users/create')) return 'Create User';
    if (location.pathname.startsWith('/admin/users/')) return 'User Details';
    if (location.pathname === '/admin/users') return 'User Management';
    if (location.pathname === '/admin/registrations') return 'Registration Requests';
    if (location.pathname.startsWith('/admin/reports')) return 'All Reports';
    if (location.pathname === '/admin/activity') return 'Activity Logs';
    if (location.pathname === '/admin/sync') return 'Synchronization Monitoring';
    if (location.pathname === '/admin/settings') return 'Settings';
    if (location.pathname.startsWith('/reports/')) return 'Report Details';
    return 'Overview';
  };

  return (
    <div
      className="app-shell"
      style={{
        fontFamily: typography.fontFamily,
        background: colors.workspaceBackground
      }}
    >
      {/* Mobile Backdrop */}
      <div
        className={`sidebar-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Admin Sidebar */}
      <aside
        className={`app-sidebar ${mobileMenuOpen ? 'open' : ''}`}
        style={{
          width: '264px',
          minWidth: '264px',
          background: colors.sidebarBackground,
          padding: '24px 18px',
          justifyContent: 'space-between'
        }}
      >
        <div>
          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '26px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    background: colors.brightLime,
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: colors.sidebarBackground
                  }}
                >
                  <Shield size={19} strokeWidth={2.2} />
                </div>
                <span style={{ color: colors.white, fontSize: '17px', fontWeight: typography.bold }}>
                  fieldtrack
                </span>
              </div>
              <div
                style={{
                  fontSize: '9px',
                  fontWeight: typography.semiBold,
                  color: colors.brightLime,
                  letterSpacing: '1.1px'
                }}
              >
                ADMINISTRATION
              </div>
            </div>

            <button
              className="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close admin menu"
              style={{
                background: 'transparent',
                border: 'none',
                color: colors.white,
                cursor: 'pointer',
                padding: '4px'
              }}
            >
              <X size={20} />
            </button>
          </div>

          <div
            style={{
              fontSize: '9px',
              fontWeight: typography.semiBold,
              color: colors.sidebarSecondary,
              letterSpacing: '1.1px',
              marginBottom: '12px'
            }}
          >
            ADMIN CONTROL CENTER
          </div>

          <nav aria-label="Admin navigation">
            {navigationItems.map((item) => {
              const active = isActive(item.path);
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: active ? colors.selectedNav : 'transparent',
                    color: active ? colors.white : colors.sidebarSecondary,
                    textDecoration: 'none',
                    fontSize: '13px',
                    fontWeight: active ? typography.semiBold : typography.medium,
                    marginBottom: '4px'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Icon
                      size={17}
                      strokeWidth={1.6}
                      color={active ? colors.brightLime : colors.sidebarSecondary}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span
                      style={{
                        background: colors.activityAmber,
                        color: colors.mainDark,
                        borderRadius: '999px',
                        padding: '1px 8px',
                        fontSize: '11px',
                        fontWeight: typography.bold
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Admin User Footer + Connectivity + Logout */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px' }}>
          <div
            style={{
              background: '#1A3A35',
              borderRadius: '12px',
              padding: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: isOnline ? colors.brightLime : colors.activityAmber
                }}
              />
              <span style={{ color: colors.white, fontSize: '12px', fontWeight: typography.semiBold }}>
                {isOnline ? 'Online' : 'Offline mode'}
              </span>
            </div>
            <div style={{ fontSize: '10px', color: colors.sidebarSecondary }}>
              {isOnline ? 'Live data synced' : 'Showing cached data'}
            </div>
          </div>

          <div
            style={{
              background: '#1A3A35',
              borderRadius: '12px',
              padding: '12px'
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: typography.semiBold, color: colors.white, marginBottom: '2px' }}>
              {user?.fullName || 'Administrator'}
            </div>
            <div style={{ fontSize: '11px', color: colors.sidebarSecondary, marginBottom: '8px', wordBreak: 'break-all' }}>
              {user?.email}
            </div>
            <RoleBadge role={user?.role || 'admin'} />
          </div>

          {canInstall && (
            <button
              type="button"
              onClick={promptInstall}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: '10px',
                border: 'none',
                background: colors.brightLime,
                color: colors.sidebarBackground,
                fontSize: '13px',
                fontWeight: typography.semiBold,
                cursor: 'pointer'
              }}
            >
              <Download size={16} />
              <span>Install App</span>
            </button>
          )}

          <button
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.18)',
              background: 'transparent',
              color: colors.sidebarSecondary,
              fontSize: '13px',
              fontWeight: typography.medium,
              cursor: 'pointer'
            }}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="app-main">
        <OfflineWarningBanner />
        <div className="admin-content-container">
          {/* Top Bar */}
          <header className="admin-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
              <button
                className="mobile-menu-toggle"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open admin menu"
                style={{
                  padding: '8px',
                  background: colors.white,
                  border: `1px solid ${colors.subtleBorder}`,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Menu size={18} color={colors.mainDark} />
              </button>
              <span style={{ color: colors.mutedSecondary }}>Admin Console</span>
              <span style={{ color: colors.subtleBorder }}>/</span>
              <span style={{ color: colors.mainDark, fontWeight: typography.semiBold }}>
                {getPageLabel()}
              </span>
            </div>

            <div className="admin-topbar-actions">
              <Link
                to="/admin/registrations"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  background: colors.white,
                  border: `1px solid ${colors.subtleBorder}`,
                  borderRadius: borderRadius.sm,
                  fontSize: '12px',
                  fontWeight: typography.semiBold,
                  color: colors.mainDark,
                  textDecoration: 'none'
                }}
              >
                <UserCheck size={15} color={colors.primaryGreen} />
                <span>Pending Approvals ({pendingRegistrations})</span>
              </Link>
              <Link
                to="/admin/users/create"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  background: colors.primaryGreen,
                  borderRadius: borderRadius.sm,
                  fontSize: '12px',
                  fontWeight: typography.semiBold,
                  color: colors.white,
                  textDecoration: 'none'
                }}
              >
                + Create User
              </Link>
            </div>
          </header>

          {children}
        </div>
      </main>
    </div>
  );
};
