import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  Clock,
  Key,
  UserCheck,
  UserX,
  AlertCircle,
  CheckCircle,
  History
} from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { RoleBadge, AccountStatusBadge } from '../../components/RoleAndStatusBadges';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';

export default function AdminUserDetailsPage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Reset password modal
  const [showResetModal, setShowResetModal] = useState(false);
  const [tempPassword, setTempPassword] = useState('');
  const [mustChange, setMustChange] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminAPI.getUserDetails(id);
      setDetails(res.data?.data);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load user details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  const handleStatusChange = async (newStatus) => {
    const label = newStatus === 'suspended' ? 'suspend' : 'activate';
    const reason =
      newStatus === 'suspended'
        ? window.prompt('Enter suspension reason (optional):', 'Disabled by administrator')
        : window.prompt('Enter activation note (optional):', 'Re-activated by administrator');
    if (reason === null) return;

    try {
      setBusy(true);
      setError('');
      setNotice('');
      await adminAPI.updateUserStatus(id, { status: newStatus, reason });
      setNotice(`Account ${label}d successfully.`);
      await loadDetails();
    } catch (err) {
      setError(err.response?.data?.error?.message || `Failed to ${label} user`);
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async () => {
    try {
      setBusy(true);
      setError('');
      await adminAPI.approveRegistration(id);
      setNotice('Registration approved.');
      await loadDetails();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to approve registration');
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    const reason = window.prompt('Enter rejection reason:', 'Registration rejected by administrator');
    if (reason === null) return;
    try {
      setBusy(true);
      setError('');
      await adminAPI.rejectRegistration(id, { reason });
      setNotice('Registration rejected.');
      await loadDetails();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to reject registration');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      setError('');
      await adminAPI.resetUserPassword(id, {
        temporaryPassword: tempPassword,
        mustChangePassword: mustChange
      });
      setShowResetModal(false);
      setTempPassword('');
      setNotice('Temporary password set successfully.');
      await loadDetails();
    } catch (err) {
      setError(
        err.response?.data?.error?.details?.[0]?.message ||
          err.response?.data?.error?.message ||
          'Failed to reset password'
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading user details...
        </div>
      </AdminLayout>
    );
  }

  if (!details?.user) {
    return (
      <AdminLayout>
        <div style={{ ...components.card, padding: '48px', textAlign: 'center', color: colors.priorityText }}>
          {error || 'User not found'}
        </div>
      </AdminLayout>
    );
  }

  const { user: targetUser, reportStats, statusHistory, recentActivity } = details;
  const isSelf = targetUser.id === currentUser?.id;

  return (
    <AdminLayout>
      <div style={{ marginBottom: '20px' }}>
        <Link to="/admin/users" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: colors.primaryGreen, textDecoration: 'none', fontSize: '13px', fontWeight: typography.medium }}>
          <ArrowLeft size={16} /> Back to User Management
        </Link>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: colors.priorityBackground, color: colors.priorityText, borderRadius: borderRadius.sm, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div style={{ padding: '12px 16px', background: '#DCFCE7', color: '#15803D', borderRadius: borderRadius.sm, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
          <CheckCircle size={16} />
          <span>{notice}</span>
        </div>
      )}

      {/* User Header Card */}
      <div style={{ ...components.card, marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: typography.bold, color: colors.mainDark }}>
              {targetUser.fullName}
            </h1>
            <RoleBadge role={targetUser.role} />
            <AccountStatusBadge status={targetUser.accountStatus} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '13px', color: colors.mutedSecondary }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Mail size={14} /> {targetUser.email}</span>
            {targetUser.phoneNumber && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Phone size={14} /> {targetUser.phoneNumber}</span>
            )}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Calendar size={14} /> Registered {new Date(targetUser.createdAt).toLocaleDateString()}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Clock size={14} /> Last login: {targetUser.lastLoginAt ? new Date(targetUser.lastLoginAt).toLocaleString() : 'Never'}</span>
          </div>
          {targetUser.rejectionReason && (
            <div style={{ marginTop: '10px', fontSize: '12px', color: '#B91C1C' }}>
              Rejection reason: {targetUser.rejectionReason}
            </div>
          )}
          {targetUser.suspensionReason && (
            <div style={{ marginTop: '10px', fontSize: '12px', color: '#4B5563' }}>
              Suspension reason: {targetUser.suspensionReason}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowResetModal(true)}
            disabled={busy}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 14px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}
          >
            <Key size={14} /> Reset Password
          </button>
          {targetUser.accountStatus === 'pending' && (
            <>
              <button onClick={handleApprove} disabled={busy} style={{ padding: '9px 14px', background: colors.primaryGreen, color: colors.white, border: 'none', borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}>
                Approve Registration
              </button>
              <button onClick={handleReject} disabled={busy} style={{ padding: '9px 14px', background: '#FEE2E2', color: '#B91C1C', border: 'none', borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}>
                Reject
              </button>
            </>
          )}
          {targetUser.accountStatus === 'active' && !isSelf && (
            <button onClick={() => handleStatusChange('suspended')} disabled={busy} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 14px', background: '#FEE2E2', color: '#B91C1C', border: 'none', borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}>
              <UserX size={14} /> Suspend Account
            </button>
          )}
          {targetUser.accountStatus === 'suspended' && (
            <button onClick={() => handleStatusChange('active')} disabled={busy} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 14px', background: '#DCFCE7', color: '#15803D', border: 'none', borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}>
              <UserCheck size={14} /> Activate Account
            </button>
          )}
        </div>
      </div>

      {/* Report Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={components.card}>
          <div style={{ fontSize: '12px', color: colors.mutedSecondary, marginBottom: '6px' }}>Reports Created</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark }}>{reportStats?.createdCount || 0}</div>
        </div>
        <div style={components.card}>
          <div style={{ fontSize: '12px', color: colors.mutedSecondary, marginBottom: '6px' }}>Reports Assigned</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark }}>{reportStats?.assignedCount || 0}</div>
        </div>
        <div style={components.card}>
          <div style={{ fontSize: '12px', color: colors.mutedSecondary, marginBottom: '6px' }}>Resolved Reports</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.primaryGreen }}>{reportStats?.resolvedCount || 0}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        {/* Account Status History */}
        <div style={components.card}>
          <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <History size={16} color={colors.primaryGreen} /> Account Status History
          </h2>
          {statusHistory?.length === 0 ? (
            <p style={{ color: colors.mutedSecondary, fontSize: '13px' }}>No status changes recorded.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {statusHistory.map((h) => (
                <div key={h.id} style={{ padding: '10px 12px', background: colors.metadataSurface, borderRadius: borderRadius.sm }}>
                  <div style={{ fontSize: '12px', fontWeight: typography.semiBold, color: colors.mainDark }}>
                    {h.previousStatus ? `${h.previousStatus} → ${h.newStatus}` : `Initial status: ${h.newStatus}`}
                  </div>
                  {h.reason && <div style={{ fontSize: '12px', color: colors.mutedSecondary, marginTop: '2px' }}>{h.reason}</div>}
                  <div style={{ fontSize: '11px', color: colors.mutedSecondary, marginTop: '4px' }}>
                    {h.changedBy?.fullName || h.changedBy?.email || 'System'} • {new Date(h.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Admin Actions */}
        <div style={components.card}>
          <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '14px' }}>
            Administrative Audit Trail
          </h2>
          {recentActivity?.length === 0 ? (
            <p style={{ color: colors.mutedSecondary, fontSize: '13px' }}>No administrative audit events for this user.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recentActivity.map((log) => (
                <div key={log.id} style={{ padding: '10px 12px', background: colors.metadataSurface, borderRadius: borderRadius.sm }}>
                  <div style={{ fontSize: '12px', fontWeight: typography.semiBold, color: colors.mainDark, textTransform: 'capitalize' }}>
                    {log.actionType.replace(/_/g, ' ')}
                  </div>
                  <div style={{ fontSize: '11px', color: colors.mutedSecondary, marginTop: '2px' }}>
                    By {log.actor?.fullName || log.actor?.email || 'System'} • {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reset Password Modal */}
      {showResetModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14,37,34,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '16px' }}>
          <div style={{ width: '100%', maxWidth: '420px', background: colors.white, borderRadius: '16px', padding: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: typography.bold, marginBottom: '8px' }}>Reset User Password</h2>
            <p style={{ fontSize: '12px', color: colors.mutedSecondary, marginBottom: '16px' }}>
              Set a new temporary password for <strong>{targetUser.email}</strong>.
            </p>
            <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="text"
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                placeholder="Min. 8 chars (letters & numbers)"
                required
                style={{ width: '100%', height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                <input type="checkbox" checked={mustChange} onChange={(e) => setMustChange(e.target.checked)} />
                Require password change on next sign-in
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowResetModal(false)} style={{ padding: '8px 14px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: colors.white, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={busy} style={{ padding: '8px 16px', border: 'none', borderRadius: borderRadius.sm, background: colors.primaryGreen, color: colors.white, fontWeight: typography.semiBold, cursor: 'pointer' }}>
                  Set Temporary Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
