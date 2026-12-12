import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Users, FileText, Settings, 
  BarChart3, Shield, LogOut, Bell, Search
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { colors, typography, spacing, borderRadius } from '../../theme/designSystem';

export const AdminLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const navigationItems = [
    { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { label: 'All Issues', path: '/admin/issues', icon: FileText },
    { label: 'Users', path: '/admin/users', icon: Users },
    { label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
    { label: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      fontFamily: typography.fontFamily,
      background: colors.workspaceBackground,
    }}>
      {/* Admin Sidebar */}
      <aside style={{
        width: '280px',
        background: colors.white,
        borderRight: '1px solid ${colors.activityAmber}',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Admin Brand */}
        <div style={{
          padding: '28px 24px',
          borderBottom: '1px solid ${colors.activityAmber}',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              background: colors.primaryGreen,
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Shield size={22} strokeWidth={2} color={colors.white} />
            </div>
            <div>
              <div style={{
                fontSize: '18px',
                fontWeight: typography.bold,
                color: colors.mainDark,
              }}>
                Admin Panel
              </div>
              <div style={{
                fontSize: typography.supporting,
                color: colors.mutedSecondary,
              }}>
                FieldTracks
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: '20px 16px' }}>
          {navigationItems.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  borderRadius: borderRadius.sm,
                  background: active ? \\10\ : 'transparent',
                  color: active ? colors.primaryGreen : colors.mainDark,
                  textDecoration: 'none',
                  fontSize: typography.bodyText,
                  fontWeight: active ? typography.semiBold : typography.medium,
                  marginBottom: '4px',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => !active && (e.currentTarget.style.background = colors.metadataSurface)}
                onMouseLeave={(e) => !active && (e.currentTarget.style.background = 'transparent')}
              >
                <Icon size={20} strokeWidth={1.5} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Profile */}
        <div style={{
          padding: '20px 24px',
          borderTop: '1px solid ${colors.activityAmber}',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: colors.primaryGreen,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: colors.white,
              fontSize: '16px',
              fontWeight: typography.semiBold,
            }}>
              {user?.email?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: typography.bodyText,
                fontWeight: typography.semiBold,
                color: colors.mainDark,
              }}>
                {user?.fullName || 'Admin User'}
              </div>
              <div style={{
                fontSize: typography.supporting,
                color: colors.mutedSecondary,
                textTransform: 'capitalize',
              }}>
                {user?.role}
              </div>
            </div>
          </div>
          <button
            onClick={logout}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px',
              background: 'transparent',
              border: '1px solid ${colors.activityAmber}',
              borderRadius: borderRadius.sm,
              color: colors.mutedSecondary,
              fontSize: typography.bodyText,
              fontWeight: typography.medium,
              cursor: 'pointer',
            }}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Admin Content */}
      <main style={{ flex: 1, overflow: 'auto' }}>
        {/* Top Bar */}
        <header style={{
          height: '72px',
          background: colors.white,
          borderBottom: '1px solid ${colors.activityAmber}',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 32px',
        }}>
          {/* Search */}
          <div style={{ position: 'relative', width: '400px' }}>
            <Search 
              size={18} 
              strokeWidth={2}
              style={{ 
                position: 'absolute', 
                left: '14px', 
                top: '50%', 
                transform: 'translateY(-50%)', 
                color: colors.mutedSecondary 
              }} 
            />
            <input
              type="text"
              placeholder="Search issues, users..."
              style={{
                width: '100%',
                height: '42px',
                padding: '0 14px 0 42px',
                border: '1px solid ${colors.activityAmber}',
                borderRadius: borderRadius.sm,
                fontSize: typography.bodyText,
                fontFamily: typography.fontFamily,
                background: colors.metadataSurface,
                color: colors.mainDark,
              }}
            />
          </div>

          {/* Right Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
            {/* Back to Field App */}
            <button
              onClick={() => navigate('/dashboard')}
              style={{
                padding: '10px 16px',
                background: 'transparent',
                border: '1px solid ${colors.activityAmber}',
                borderRadius: borderRadius.sm,
                fontSize: typography.bodyText,
                fontWeight: typography.medium,
                color: colors.mainDark,
                cursor: 'pointer',
              }}
            >
              Back to Field App
            </button>

            {/* Notifications */}
            <button style={{
              width: '42px',
              height: '42px',
              background: colors.metadataSurface,
              border: 'none',
              borderRadius: borderRadius.sm,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              position: 'relative',
            }}>
              <Bell size={20} strokeWidth={1.5} color={colors.mainDark} />
              <div style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: colors.priorityText,
              }} />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div style={{ padding: '32px' }}>
          {children}
        </div>
      </main>
    </div>
  );
};
