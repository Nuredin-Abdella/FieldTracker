import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  Users,
  UserCheck,
  FileText,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  PlusCircle,
  Shield,
  Activity
} from 'lucide-react';
import { adminAPI } from '../../services/api';
import { RoleBadge, AccountStatusBadge } from '../../components/RoleAndStatusBadges';
import { colors, typography, components, spacing, borderRadius } from '../../theme/designSystem';
import { getStatusColor, getStatusBackgroundColor, formatStatusForDisplay } from '../../utils/statusHelpers';

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [stats, setStats] = useState({
    users: { total: 0, admins: 0, coordinators: 0, fieldWorkers: 0, active: 0, pending: 0, rejected: 0, suspended: 0 },
    reports: { total: 0, draft: 0, submitted: 0, assigned: 0, inProgress: 0, resolved: 0, rejected: 0 },
    sync: { pendingOperations: 0, successfulOperations: 0, failedOperations: 0, conflictOperations: 0 }
  });
  const [recentUsers, setRecentUsers] = useState([]);
  const [pendingRegistrations, setPendingRegistrations] = useState([]);
  const [recentReports, setRecentReports] = useState([]);
  const [recentActivity, setRecentActivity] = useState({ adminLogs: [], reportLogs: [] });
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      const [statsRes, usersRes, pendingRes, reportsRes, activityRes] = await Promise.all([
        adminAPI.getDashboardStats(),
        adminAPI.getRecentUsers({ limit: 6 }),
        adminAPI.getRegistrations({ status: 'pending', limit: 5 }),
        adminAPI.getReports({ limit: 6, offset: 0 }),
        adminAPI.getRecentActivity({ limit: 8 })
      ]);

      if (statsRes.data?.data) setStats(statsRes.data.data);
      setRecentUsers(usersRes.data?.data || []);
      setPendingRegistrations(pendingRes.data?.data?.users || []);
      setRecentReports(reportsRes.data?.data?.reports || []);
      setRecentActivity(activityRes.data?.data || { adminLogs: [], reportLogs: [] });
    } catch (err) {
      console.error('[AdminDashboard] Failed to load dashboard data:', err);
      setError(err.response?.data?.error?.message || 'Failed to load administrator dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickApprove = async (userId) => {
    try {
      setBusyId(userId);
      setActionNotice('');
      await adminAPI.approveRegistration(userId);
      setActionNotice('Registration approved and user activated.');
      await loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to approve registration');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickReject = async (userId) => {
    const reason = window.prompt('Optional rejection reason:', 'Does not meet verification requirements');
    if (reason === null) return;
    try {
      setBusyId(userId);
      setActionNotice('');
      await adminAPI.rejectRegistration(userId, { reason });
      setActionNotice('Registration rejected.');
      await loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to reject registration');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading administrator overview...
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout pendingCountOverride={stats.users.pending}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark, marginBottom: '6px' }}>
            Administrator Overview
          </h1>
          <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
            Real-time user management, registration approvals, reports, and synchronization health
          </p>
        </div>
        <button
          onClick={loadDashboardData}
          style={{
            padding: '9px 16px',
            background: colors.white,
            border: `1px solid ${colors.subtleBorder}`,
            borderRadius: borderRadius.sm,
            fontSize: '12px',
            fontWeight: typography.semiBold,
            color: colors.mainDark,
            cursor: 'pointer'
          }}
        >
          Refresh Data
        </button>
      </div>

      {error && (
        <div style={{ padding: '14px 16px', background: colors.priorityBackground, color: colors.priorityText, borderRadius: borderRadius.sm, marginBottom: '20px', fontSize: typography.bodyText }}>
          {error}
        </div>
      )}

      {actionNotice && (
        <div style={{ padding: '14px 16px', background: '#DCFCE7', color: '#15803D', borderRadius: borderRadius.sm, marginBottom: '20px', fontSize: typography.bodyText }}>
          {actionNotice}
        </div>
      )}

      {/* Quick Actions */}
      <div style={{ ...components.card, marginBottom: '24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark }}>
          Quick Actions
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <Link to="/admin/users/create?role=coordinator" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 14px', background: '#DBEAFE', color: '#1D4ED8', borderRadius: borderRadius.sm, textDecoration: 'none', fontSize: '12px', fontWeight: typography.semiBold }}>
            <PlusCircle size={15} /> Create Coordinator
          </Link>
          <Link to="/admin/users/create?role=field_worker" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 14px', background: '#DCFCE7', color: '#15803D', borderRadius: borderRadius.sm, textDecoration: 'none', fontSize: '12px', fontWeight: typography.semiBold }}>
            <PlusCircle size={15} /> Create Field Worker
          </Link>
          <Link to="/admin/registrations" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 14px', background: '#FEF3C7', color: '#B45309', borderRadius: borderRadius.sm, textDecoration: 'none', fontSize: '12px', fontWeight: typography.semiBold }}>
            <UserCheck size={15} /> Review Pending ({stats.users.pending})
          </Link>
          <Link to="/admin/reports" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 14px', background: colors.metadataSurface, color: colors.mainDark, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, textDecoration: 'none', fontSize: '12px', fontWeight: typography.semiBold }}>
            <FileText size={15} /> All Reports
          </Link>
          <Link to="/admin/sync" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 14px', background: colors.metadataSurface, color: colors.mainDark, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, textDecoration: 'none', fontSize: '12px', fontWeight: typography.semiBold }}>
            <RefreshCw size={15} /> Sync Monitor
          </Link>
        </div>
      </div>

      {/* Top KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: spacing.lg, marginBottom: '24px' }}>
        <div style={{ ...components.card, background: `linear-gradient(135deg, ${colors.sidebarBackground} 0%, ${colors.primaryGreen} 100%)`, color: colors.white, border: 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '12px', opacity: 0.9 }}>Total Users</span>
            <Users size={20} />
          </div>
          <div style={{ fontSize: '32px', fontWeight: typography.bold }}>{stats.users.total}</div>
          <div style={{ fontSize: '11px', opacity: 0.85, marginTop: '6px' }}>
            {stats.users.admins} Admin • {stats.users.coordinators} Coord • {stats.users.fieldWorkers} Worker
          </div>
        </div>

        <div style={components.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '12px', color: colors.mutedSecondary }}>Pending Registrations</span>
            <UserCheck size={20} color="#B45309" />
          </div>
          <div style={{ fontSize: '32px', fontWeight: typography.bold, color: colors.mainDark }}>{stats.users.pending}</div>
          <div style={{ fontSize: '11px', color: colors.mutedSecondary, marginTop: '6px' }}>
            {stats.users.active} active • {stats.users.suspended} suspended • {stats.users.rejected} rejected
          </div>
        </div>

        <div style={components.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '12px', color: colors.mutedSecondary }}>Total Field Reports</span>
            <FileText size={20} color={colors.primaryGreen} />
          </div>
          <div style={{ fontSize: '32px', fontWeight: typography.bold, color: colors.mainDark }}>{stats.reports.total}</div>
          <div style={{ fontSize: '11px', color: colors.mutedSecondary, marginTop: '6px' }}>
            {stats.reports.submitted + stats.reports.assigned} awaiting resolution • {stats.reports.resolved} resolved
          </div>
        </div>

        <div style={components.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '12px', color: colors.mutedSecondary }}>Sync Operations</span>
            <RefreshCw size={20} color={colors.activityBlue} />
          </div>
          <div style={{ fontSize: '32px', fontWeight: typography.bold, color: colors.mainDark }}>{stats.sync.successfulOperations}</div>
          <div style={{ fontSize: '11px', color: colors.mutedSecondary, marginTop: '6px' }}>
            {stats.sync.pendingOperations} pending • {stats.sync.failedOperations} failed • {stats.sync.conflictOperations} conflicts
          </div>
        </div>
      </div>

      {/* Detailed Statistics Overview Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: spacing.lg, marginBottom: '24px' }}>
        {/* User Statistics */}
        <div style={components.card}>
          <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '16px' }}>
            User & Account Status Overview
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {[
              { label: 'Administrators', value: stats.users.admins, color: '#6D28D9' },
              { label: 'Coordinators', value: stats.users.coordinators, color: '#1D4ED8' },
              { label: 'Field Workers', value: stats.users.fieldWorkers, color: '#15803D' },
              { label: 'Active Accounts', value: stats.users.active, color: '#15803D' },
              { label: 'Pending Approval', value: stats.users.pending, color: '#B45309' },
              { label: 'Rejected', value: stats.users.rejected, color: '#B91C1C' },
              { label: 'Suspended', value: stats.users.suspended, color: '#4B5563' },
              { label: 'Total Users', value: stats.users.total, color: colors.mainDark }
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: colors.metadataSurface, borderRadius: borderRadius.sm }}>
                <span style={{ fontSize: '12px', color: colors.mainDark }}>{item.label}</span>
                <span style={{ fontSize: '15px', fontWeight: typography.bold, color: item.color }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Report Status Overview */}
        <div style={components.card}>
          <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '16px' }}>
            Report Status Overview
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {[
              { label: 'Draft', value: stats.reports.draft, color: colors.mutedSecondary },
              { label: 'Submitted', value: stats.reports.submitted, color: colors.activityBlue },
              { label: 'Assigned', value: stats.reports.assigned, color: '#8b5cf6' },
              { label: 'In Progress', value: stats.reports.inProgress, color: colors.activityAmber },
              { label: 'Resolved', value: stats.reports.resolved, color: colors.primaryGreen },
              { label: 'Rejected', value: stats.reports.rejected, color: colors.priorityText }
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: colors.metadataSurface, borderRadius: borderRadius.sm }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: colors.mainDark }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: item.color }} />
                  {item.label}
                </span>
                <span style={{ fontSize: '15px', fontWeight: typography.bold, color: colors.mainDark }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Synchronization Overview */}
        <div style={components.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark }}>
              Synchronization Overview
            </h2>
            <Link to="/admin/sync" style={{ fontSize: '12px', color: colors.primaryGreen, textDecoration: 'none', fontWeight: typography.semiBold }}>
              Details
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { label: 'Pending Sync Operations', value: stats.sync.pendingOperations, icon: Clock, color: '#B45309', bg: '#FEF3C7' },
              { label: 'Successfully Synchronized', value: stats.sync.successfulOperations, icon: CheckCircle, color: '#15803D', bg: '#DCFCE7' },
              { label: 'Failed Sync Operations', value: stats.sync.failedOperations, icon: XCircle, color: '#B91C1C', bg: '#FEE2E2' },
              { label: 'Conflict Operations', value: stats.sync.conflictOperations, icon: AlertTriangle, color: '#9A3412', bg: '#FFEDD5' }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: item.bg, borderRadius: borderRadius.sm }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: typography.medium, color: item.color }}>
                    <Icon size={15} />
                    {item.label}
                  </span>
                  <span style={{ fontSize: '16px', fontWeight: typography.bold, color: item.color }}>{item.value}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pending Registrations & Recent Users */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: spacing.lg, marginBottom: '24px' }}>
        {/* Pending Registration Requests */}
        <div style={components.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark }}>
              Pending Registration Requests
            </h2>
            <Link to="/admin/registrations" style={{ fontSize: '12px', color: colors.primaryGreen, textDecoration: 'none', fontWeight: typography.semiBold }}>
              View all
            </Link>
          </div>
          {pendingRegistrations.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: colors.mutedSecondary, fontSize: '13px' }}>
              No pending registration requests.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {pendingRegistrations.map((reqUser) => (
                <div key={reqUser.id} style={{ padding: '12px', background: colors.metadataSurface, borderRadius: borderRadius.sm, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: typography.semiBold, color: colors.mainDark }}>
                      {reqUser.fullName}
                    </div>
                    <div style={{ fontSize: '11px', color: colors.mutedSecondary }}>
                      {reqUser.email} • {new Date(reqUser.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      disabled={busyId === reqUser.id}
                      onClick={() => handleQuickApprove(reqUser.id)}
                      style={{ padding: '6px 12px', background: colors.primaryGreen, color: colors.white, border: 'none', borderRadius: '8px', fontSize: '11px', fontWeight: typography.semiBold, cursor: 'pointer' }}
                    >
                      Approve
                    </button>
                    <button
                      disabled={busyId === reqUser.id}
                      onClick={() => handleQuickReject(reqUser.id)}
                      style={{ padding: '6px 12px', background: '#FEE2E2', color: '#B91C1C', border: 'none', borderRadius: '8px', fontSize: '11px', fontWeight: typography.semiBold, cursor: 'pointer' }}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Registered Users */}
        <div style={components.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark }}>
              Recent Registered Users
            </h2>
            <Link to="/admin/users" style={{ fontSize: '12px', color: colors.primaryGreen, textDecoration: 'none', fontWeight: typography.semiBold }}>
              Manage users
            </Link>
          </div>
          {recentUsers.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: colors.mutedSecondary, fontSize: '13px' }}>
              No users registered yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recentUsers.map((u) => (
                <Link key={u.id} to={`/admin/users/${u.id}`} style={{ padding: '10px 12px', background: colors.metadataSurface, borderRadius: borderRadius.sm, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: typography.semiBold, color: colors.mainDark }}>{u.fullName}</div>
                    <div style={{ fontSize: '11px', color: colors.mutedSecondary }}>{u.email}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <RoleBadge role={u.role} />
                    <AccountStatusBadge status={u.accountStatus} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Created Reports & Recent Administrative Activities */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: spacing.lg }}>
        {/* Recent Reports */}
        <div style={components.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark }}>
              Recently Created Reports
            </h2>
            <Link to="/admin/reports" style={{ fontSize: '12px', color: colors.primaryGreen, textDecoration: 'none', fontWeight: typography.semiBold }}>
              View all reports
            </Link>
          </div>
          {recentReports.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: colors.mutedSecondary, fontSize: '13px' }}>
              No field reports created yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recentReports.map((rep) => (
                <Link key={rep.id} to={`/reports/${rep.id}`} style={{ padding: '10px 12px', background: colors.metadataSurface, borderRadius: borderRadius.sm, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: typography.semiBold, color: colors.mainDark }}>{rep.title}</div>
                    <div style={{ fontSize: '11px', color: colors.mutedSecondary }}>
                      {rep.creator?.fullName || rep.creator?.email || 'Field Worker'} • {new Date(rep.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <span style={{ padding: '4px 10px', borderRadius: borderRadius.pill, fontSize: '11px', fontWeight: typography.semiBold, background: getStatusBackgroundColor(rep.status), color: getStatusColor(rep.status) }}>
                    {formatStatusForDisplay(rep.status)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Administrative Activities */}
        <div style={components.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark }}>
              Recent Administrative Activities
            </h2>
            <Link to="/admin/activity" style={{ fontSize: '12px', color: colors.primaryGreen, textDecoration: 'none', fontWeight: typography.semiBold }}>
              Full log
            </Link>
          </div>
          {recentActivity.adminLogs?.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: colors.mutedSecondary, fontSize: '13px' }}>
              No administrative activity logged yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recentActivity.adminLogs.slice(0, 6).map((log) => (
                <div key={log.id} style={{ padding: '10px 12px', background: colors.metadataSurface, borderRadius: borderRadius.sm, display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <Shield size={16} color={colors.primaryGreen} style={{ marginTop: '2px', flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', fontWeight: typography.semiBold, color: colors.mainDark, textTransform: 'capitalize' }}>
                      {log.actionType.replace(/_/g, ' ')}
                      {log.targetUser?.email ? ` — ${log.targetUser.email}` : ''}
                    </div>
                    <div style={{ fontSize: '11px', color: colors.mutedSecondary }}>
                      By {log.actor?.fullName || log.actor?.email || 'System'} • {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
