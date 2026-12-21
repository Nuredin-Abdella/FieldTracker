import React, { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Grid,
  List,
  PlusCircle,
  RefreshCw,
  History,
  User,
  FileText,
  CheckCircle,
  Clock,
  LogOut,
  Menu,
  X,
  Download
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useTranslation } from '../hooks/useTranslation';
import OfflineContext from '../context/OfflineContext';
import OfflineWarningBanner from './offline/OfflineWarningBanner';
import StatusIndicator from './offline/StatusIndicator';
import LanguageSwitcher from './LanguageSwitcher';
import { colors, typography } from '../theme/designSystem';

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { canInstall, promptInstall } = usePWAInstall();
  const { t } = useTranslation();
  const context = useContext(OfflineContext);
  const isOnline = context?.isOnline !== false;
  const pendingOperations = context?.pendingOperations || 0;
  const isSyncing = context?.isSyncing || false;
  const syncNow = context?.syncNow;
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isCoordinator = user?.role === 'coordinator';
  const overviewPath = isCoordinator ? '/coordinator/dashboard' : '/worker/dashboard';

  const isActive = (path) =>
    location.pathname === path ||
    (path !== overviewPath && location.pathname.startsWith(path + '/'));

  const navigationItems = isCoordinator
    ? [
        { label: t('layout.overview'), path: overviewPath, icon: Grid },
        { label: t('layout.allReports'), path: '/reports/all', icon: FileText },
        { label: t('layout.syncCenter'), path: '/sync', icon: RefreshCw, badge: pendingOperations },
        { label: t('layout.activity'), path: '/activity', icon: History },
        { label: t('layout.profile'), path: '/profile', icon: User }
      ]
    : [
        { label: t('layout.overview'), path: overviewPath, icon: Grid },
        { label: t('layout.myReports'), path: '/reports/my', icon: List },
        { label: t('layout.reportIssue'), path: '/reports/create', icon: PlusCircle },
        { label: t('layout.syncCenter'), path: '/sync', icon: RefreshCw, badge: pendingOperations },
        { label: t('layout.activity'), path: '/activity', icon: History },
        { label: t('layout.profile'), path: '/profile', icon: User }
      ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getPageLabel = () => {
    if (location.pathname === '/worker/dashboard' || location.pathname === '/coordinator/dashboard' || location.pathname === '/dashboard') {
      return isCoordinator ? t('layout.coordinatorOverview') : t('layout.workerOverview');
    }
    if (location.pathname === '/reports/create') return t('layout.newReport');
    if (location.pathname === '/reports/my' || location.pathname === '/reports') return t('layout.myReports');
    if (location.pathname === '/reports/all') return t('layout.allReports');
    if (location.pathname === '/sync') return t('layout.syncCenter');
    if (location.pathname === '/activity') return t('layout.activityHistory');
    if (location.pathname === '/profile') return t('layout.profile');
    if (location.pathname.startsWith('/reports/')) return t('layout.reportDetails');
    return t('layout.workspace');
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

      {/* SIDEBAR */}
      <aside
        className={`app-sidebar ${mobileMenuOpen ? 'open' : ''}`}
        style={{
          background: colors.sidebarBackground,
          padding: '24px 18px',
          justifyContent: 'space-between'
        }}
      >
        <div>
          {/* Brand Lockup */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    background: colors.brightLime,
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    fontWeight: typography.bold,
                    color: colors.sidebarBackground
                  }}
                >
                  F
                </div>
                <span style={{ color: colors.white, fontSize: '17px', fontWeight: typography.bold }}>
                  fieldtrack
                </span>
              </div>
              <div
                style={{
                  fontSize: '9px',
                  fontWeight: typography.semiBold,
                  color: colors.sidebarSecondary,
                  letterSpacing: '1.1px'
                }}
              >
                {isCoordinator ? 'COORDINATOR PORTAL' : 'FIELD OPERATIONS'}
              </div>
            </div>

            <button
              className="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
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

          {/* Workspace Label */}
          <div
            style={{
              fontSize: '9px',
              fontWeight: typography.semiBold,
              color: colors.sidebarSecondary,
              letterSpacing: '1.1px',
              marginBottom: '12px'
            }}
          >
            WORKSPACE
          </div>

          {/* Navigation */}
          <nav>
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
                    fontWeight: typography.medium,
                    marginBottom: '4px'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Icon
                      size={17}
                      strokeWidth={1.5}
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
                        padding: '1px 7px',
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

        {/* Bottom Panel: Connectivity + User/Logout */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
                {isOnline ? t('common.online') : t('common.offlineMode')}
              </span>
            </div>
            <div style={{ fontSize: '10px', color: colors.sidebarSecondary }}>
              {pendingOperations > 0
                ? t('layout.changesPending', { count: pendingOperations })
                : t('layout.changesSavedLocally')}
            </div>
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
              <span>{t('common.installApp')}</span>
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
              border: '1px solid rgba(255,255,255,0.15)',
              background: 'transparent',
              color: colors.sidebarSecondary,
              fontSize: '13px',
              fontWeight: typography.medium,
              cursor: 'pointer'
            }}
          >
            <LogOut size={16} />
            <span>{t('common.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* WORKSPACE */}
      <main className="app-main">
        <OfflineWarningBanner />

        <div className="workspace-content-container">
          {/* Top Bar */}
          <div className="workspace-topbar">
            {/* Left: Mobile toggle + Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
              <button
                className="mobile-menu-toggle"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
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
              <span style={{ color: colors.mutedSecondary }}>{t('layout.workspace')}</span>
              <span style={{ color: colors.subtleBorder }}>/</span>
              <span style={{ color: colors.mainDark, fontWeight: typography.semiBold }}>
                {getPageLabel()}
              </span>
            </div>

            {/* Right: Language Switcher + Network Indicator + Sync Pill */}
            <div className="workspace-topbar-actions">
              <LanguageSwitcher />
              <StatusIndicator />
              <button
                onClick={() => {
                  if (isOnline && pendingOperations > 0 && syncNow) {
                    syncNow({ force: true });
                  } else {
                    navigate('/sync');
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  background: colors.white,
                  border: `1px solid ${colors.subtleBorder}`,
                  borderRadius: '100px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
                title={isOnline && pendingOperations > 0 ? 'Click to sync now' : 'Open Sync Center'}
              >
                {isSyncing ? (
                  <>
                    <RefreshCw size={14} color={colors.activityBlue} />
                    <span style={{ color: colors.activityBlue, fontWeight: typography.semiBold }}>
                      {t('sync.synchronizing')}
                    </span>
                  </>
                ) : pendingOperations > 0 ? (
                  <>
                    <Clock size={14} color={colors.activityAmber} />
                    <span style={{ color: '#92400E', fontWeight: typography.semiBold }}>
                      {t('layout.pendingPill', { count: pendingOperations })}
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle size={14} color={colors.primaryGreen} />
                    <span style={{ color: colors.primaryGreen, fontWeight: typography.semiBold }}>
                      {t('syncStatus.synchronized')}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
};
