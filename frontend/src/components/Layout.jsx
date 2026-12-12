import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Grid, List, MapPin, BarChart3, Users, Settings, 
  Bell, RefreshCw, CheckCircle 
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useOfflineContext } from '../context/OfflineContext';
import { colors, typography, layout } from '../theme/designSystem';

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { isOnline } = useOfflineContext();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const navigationItems = [
    { label: 'Overview', path: '/dashboard', icon: Grid },
    { label: 'Issues', path: '/reports', icon: List },
    { label: 'Field map', path: '/map', icon: MapPin },
    { label: 'Reports', path: '/reports/all', icon: BarChart3 },
    { label: 'Team', path: '/team', icon: Users },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <div style={{
      display: 'flex',
      width: layout.frameWidth,
      height: layout.frameHeight,
      fontFamily: typography.fontFamily,
      overflow: 'hidden',
    }}>
      {/* SIDEBAR */}
      <aside style={{
        width: layout.sidebarWidth,
        height: '100%',
        background: colors.sidebarBackground,
        padding: '28px 22px 26px',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Brand Lockup */}
        <div style={{ marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              background: colors.brightLime,
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              fontWeight: typography.bold,
              color: colors.sidebarBackground,
            }}>
              F
            </div>
            <span style={{
              color: colors.white,
              fontSize: '17px',
              fontWeight: typography.bold,
            }}>
              fieldtrack
            </span>
          </div>
          <div style={{
            fontSize: '8px',
            fontWeight: typography.semiBold,
            color: colors.sidebarSecondary,
            letterSpacing: '1.1px',
          }}>
            FIELD OPERATIONS
          </div>
        </div>

        {/* Workspace Label */}
        <div style={{
          fontSize: '9px',
          fontWeight: typography.semiBold,
          color: colors.sidebarSecondary,
          letterSpacing: '1.1px',
          marginBottom: '12px',
        }}>
          WORKSPACE
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1 }}>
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
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: active ? colors.selectedNav : 'transparent',
                  color: active ? colors.white : colors.sidebarSecondary,
                  textDecoration: 'none',
                  fontSize: '13px',
                  fontWeight: typography.medium,
                  marginBottom: '4px',
                  transition: 'all 0.2s',
                }}
              >
                <Icon 
                  size={17} 
                  strokeWidth={1.25} 
                  color={active ? colors.brightLime : colors.sidebarSecondary} 
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Offline Status Panel */}
        <div style={{
          background: '#1A3A35',
          borderRadius: '12px',
          padding: '12px',
          width: '146px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: isOnline ? colors.brightLime : colors.activityAmber,
            }} />
            <span style={{
              color: colors.white,
              fontSize: '11px',
              fontWeight: typography.semiBold,
            }}>
              {isOnline ? 'Online' : 'Offline ready'}
            </span>
          </div>
          <div style={{
            fontSize: '9px',
            color: colors.sidebarSecondary,
          }}>
            Changes save on this device
          </div>
        </div>
      </aside>

      {/* WORKSPACE */}
      <main style={{
        flex: 1,
        height: '100%',
        background: colors.workspaceBackground,
        overflow: 'auto',
      }}>
        <div style={{
          padding: `${layout.workspacePadding} ${layout.workspacePadding} 0`,
          maxWidth: layout.workspaceWidth,
        }}>
          {/* Top Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            height: '58px',
            marginBottom: '20px',
          }}>
            {/* Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
              <span style={{ color: colors.mutedSecondary }}>Operations</span>
              <span style={{ color: colors.subtleBorder }}>/</span>
              <span style={{ color: colors.mainDark, fontWeight: typography.semiBold }}>
                {location.pathname === '/dashboard' ? 'Overview' : 'Issues'}
              </span>
            </div>

            {/* Top Bar Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {/* Sync Status */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                background: colors.white,
                borderRadius: '100px',
                fontSize: '11px',
              }}>
                <CheckCircle size={14} color={colors.primaryGreen} />
                <span style={{ color: colors.primaryGreen, fontWeight: typography.semiBold }}>
                  Synced
                </span>
              </div>

              {/* Notifications */}
              <button style={{
                width: '42px',
                height: '42px',
                background: colors.white,
                border: 'none',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}>
                <Bell size={18} strokeWidth={1.5} color={colors.mainDark} />
              </button>

              {/* Report Issue Button */}
              <button 
                onClick={() => navigate('/reports/create')}
                style={{
                  padding: '0 20px',
                  height: '42px',
                  background: colors.primaryGreen,
                  color: colors.white,
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: typography.semiBold,
                  cursor: 'pointer',
                }}
              >
                Report issue
              </button>
            </div>
          </div>

          {/* Page Content */}
          {children}
        </div>
      </main>
    </div>
  );
};
