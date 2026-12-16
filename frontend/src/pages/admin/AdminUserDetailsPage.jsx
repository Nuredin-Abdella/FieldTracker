import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  Clock,
  Key,
  Edit3,
  UserCheck,
  UserX,
  Trash2,
  AlertCircle,
  CheckCircle,
  XCircle,
  History,
  X
} from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { RoleBadge, AccountStatusBadge } from '../../components/RoleAndStatusBadges';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';
import './AdminUsersPage.css';

export default function AdminUserDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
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

  // Edit user modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ fullName: '', email: '', phoneNumber: '', role: 'field_worker' });

  // Confirmation modal (suspend / activate / reject / delete)
  const [confirmType, setConfirmType] = useState(null);
  const [actionReason, setActionReason] = useState('');

  const loadDetails = useCallback(async () => {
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
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const openEditModal = () => {
    if (!details?.user) return;
    const u = details.user;
    setEditForm({
      fullName: u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim(),
      email: u.email || '',
      phoneNumber: u.phoneNumber || '',
      role: u.role || 'field_worker'
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      setError('');
      setNotice('');
      await adminAPI.updateUser(id, editForm);
      setShowEditModal(false);
      setNotice('User profile updated successfully.');
      await loadDetails();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to update user');
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async () => {
    try {
      setBusy(true);
      setError('');
      setNotice('');
      await adminAPI.approveRegistration(id);
      setNotice('Registration approved.');
      await loadDetails();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to approve registration');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!confirmType) return;
    try {
      setBusy(true);
      setError('');
      setNotice('');
      const reason = actionReason.trim() || undefined;

      if (confirmType === 'suspend') {
        await adminAPI.updateUserStatus(id, { status: 'suspended', reason });
        setNotice('Account suspended successfully.');
      } else if (confirmType === 'activate') {
        await adminAPI.updateUserStatus(id, { status: 'active', reason });
        setNotice('Account activated successfully.');
      } else if (confirmType === 'reject') {
        await adminAPI.rejectRegistration(id, { reason });
        setNotice('Registration rejected.');
      } else if (confirmType === 'delete') {
        await adminAPI.deleteUser(id, { reason });
        navigate('/admin/users', { replace: true });
        return;
      }

      setConfirmType(null);
      setActionReason('');
      await loadDetails();
    } catch (err) {
      setConfirmType(null);
      setActionReason('');
      setError(err.response?.data?.error?.message || `Failed to ${confirmType} user`);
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
        <div className="users-alert users-alert--error" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="users-alert users-alert--success" role="status">
          <CheckCircle size={16} style={{ flexShrink: 0 }} />
          <span>{notice}</span>
        </div>
      )}

      {/* User Header Card */}
      <div style={{ ...components.card, marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
            <h1 className="responsive-page-title">
              {targetUser.fullName}
            </h1>
            <RoleBadge role={targetUser.role} />
            <AccountStatusBadge status={targetUser.accountStatus} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '13px', color: colors.mutedSecondary }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', wordBreak: 'break-word' }}><Mail size={14} /> {targetUser.email}</span>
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

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={openEditModal}
            disabled={busy}
            className="user-action-btn user-action-btn--edit"
          >
            <Edit3 size={14} />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            disabled={busy}
            className="user-action-btn user-action-btn--reset"
          >
            <Key size={14} />
            <span>Reset Password</span>
          </button>
          {targetUser.accountStatus === 'pending' && (
            <>
              <button type="button" onClick={handleApprove} disabled={busy} className="user-action-btn user-action-btn--approve">
                <CheckCircle size={14} />
                <span>Approve Registration</span>
              </button>
              <button type="button" onClick={() => setConfirmType('reject')} disabled={busy} className="user-action-btn user-action-btn--reject">
                <XCircle size={14} />
                <span>Reject</span>
              </button>
            </>
          )}
          {targetUser.accountStatus === 'active' && !isSelf && (
            <button type="button" onClick={() => setConfirmType('suspend')} disabled={busy} className="user-action-btn user-action-btn--suspend">
              <UserX size={14} />
              <span>Suspend</span>
            </button>
          )}
          {targetUser.accountStatus === 'suspended' && (
            <button type="button" onClick={() => setConfirmType('activate')} disabled={busy} className="user-action-btn user-action-btn--activate">
              <UserCheck size={14} />
              <span>Activate</span>
            </button>
          )}
          {!isSelf && (
            <button type="button" onClick={() => setConfirmType('delete')} disabled={busy} className="user-action-btn user-action-btn--delete">
              <Trash2 size={14} />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Report Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '16px', marginBottom: '24px' }}>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '16px' }}>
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

      {/* Edit User Modal */}
      {showEditModal && (
        <div className="users-modal-backdrop" role="dialog" aria-modal="true">
          <div className="users-modal-card">
            <div className="users-modal-header">
              <div className="users-modal-title-wrap">
                <div className="users-modal-icon users-modal-icon--edit">
                  <Edit3 size={18} />
                </div>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: typography.bold, color: colors.mainDark }}>Edit User</h2>
                  <p style={{ fontSize: '12px', color: colors.mutedSecondary }}>{targetUser.email}</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowEditModal(false)} className="users-modal-close" aria-label="Close modal">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>Full Name</label>
                <input
                  type="text"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
                  required
                  style={{ width: '100%', height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>Email Address</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                  required
                  style={{ width: '100%', height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>Phone Number</label>
                <input
                  type="tel"
                  value={editForm.phoneNumber}
                  onChange={(e) => setEditForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                  style={{ width: '100%', height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>Role</label>
                <select
                  value={editForm.role}
                  disabled={isSelf}
                  onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
                  style={{ width: '100%', height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: isSelf ? colors.metadataSurface : colors.white }}
                >
                  <option value="field_worker">Field Worker</option>
                  <option value="coordinator">Coordinator</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="users-modal-actions">
                <button type="button" onClick={() => setShowEditModal(false)} style={{ padding: '10px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, cursor: 'pointer', fontWeight: typography.semiBold, fontSize: '13px' }}>
                  Cancel
                </button>
                <button type="submit" disabled={busy} style={{ padding: '10px 18px', background: colors.primaryGreen, color: colors.white, border: 'none', borderRadius: borderRadius.sm, fontWeight: typography.semiBold, fontSize: '13px', cursor: 'pointer' }}>
                  {busy ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal (Suspend / Activate / Reject / Delete) */}
      {confirmType && (
        <div className="users-modal-backdrop" role="dialog" aria-modal="true">
          <div className="users-modal-card">
            <div className="users-modal-header">
              <div className="users-modal-title-wrap">
                <div className={`users-modal-icon users-modal-icon--${confirmType}`}>
                  {confirmType === 'delete' ? <Trash2 size={18} /> : confirmType === 'suspend' ? <UserX size={18} /> : confirmType === 'activate' ? <UserCheck size={18} /> : <XCircle size={18} />}
                </div>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: typography.bold, color: colors.mainDark }}>
                    {confirmType === 'delete'
                      ? 'Delete User Account'
                      : confirmType === 'suspend'
                      ? 'Confirm Suspend Account'
                      : confirmType === 'activate'
                      ? 'Confirm Activate Account'
                      : 'Confirm Reject Registration'}
                  </h2>
                  <p style={{ fontSize: '12px', color: colors.mutedSecondary }}>
                    {targetUser.fullName} ({targetUser.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmType(null);
                  setActionReason('');
                }}
                className="users-modal-close"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '13px', color: colors.mutedSecondary, marginBottom: '14px', lineHeight: 1.55 }}>
              {confirmType === 'delete'
                ? `Permanently delete ${targetUser.email}? This action cannot be undone. Accounts that have created reports or audit records cannot be deleted and should be suspended instead.`
                : confirmType === 'suspend'
                ? `Suspending ${targetUser.email} will block sign-in while preserving all historical reports and audit logs.`
                : confirmType === 'activate'
                ? `Activating ${targetUser.email} will restore login access.`
                : `Reject registration request for ${targetUser.email}?`}
            </p>
            <form onSubmit={handleConfirmAction}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>
                  Reason {confirmType === 'reject' ? '(Recommended)' : '(Optional)'}
                </label>
                <textarea
                  rows={3}
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="Enter reason for audit log..."
                  style={{ width: '100%', padding: '10px 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontFamily: typography.fontFamily }}
                />
              </div>
              <div className="users-modal-actions">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmType(null);
                    setActionReason('');
                  }}
                  style={{ padding: '10px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, cursor: 'pointer', fontWeight: typography.semiBold, fontSize: '13px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  style={{
                    padding: '10px 18px',
                    background: ['suspend', 'reject', 'delete'].includes(confirmType)
                      ? confirmType === 'suspend'
                        ? '#D97706'
                        : '#DC2626'
                      : colors.primaryGreen,
                    color: colors.white,
                    border: 'none',
                    borderRadius: borderRadius.sm,
                    fontWeight: typography.semiBold,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  {busy ? 'Processing...' : confirmType === 'delete' ? 'Delete User' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showResetModal && (
        <div className="users-modal-backdrop" role="dialog" aria-modal="true">
          <div className="users-modal-card" style={{ maxWidth: '420px' }}>
            <div className="users-modal-header">
              <h2 style={{ fontSize: '18px', fontWeight: typography.bold }}>Reset User Password</h2>
              <button type="button" onClick={() => setShowResetModal(false)} className="users-modal-close" aria-label="Close modal">
                <X size={16} />
              </button>
            </div>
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
              <div className="users-modal-actions">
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
