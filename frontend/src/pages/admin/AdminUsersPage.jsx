import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  Users as UsersIcon,
  Search,
  PlusCircle,
  Eye,
  Edit3,
  UserCheck,
  UserX,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  X
} from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { RoleBadge, AccountStatusBadge } from '../../components/RoleAndStatusBadges';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';
import './AdminUsersPage.css';

function getInitials(name) {
  const cleaned = String(name || '').trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Query state
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  // Edit Modal state
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', email: '', phoneNumber: '', role: 'field_worker' });
  const [savingEdit, setSavingEdit] = useState(false);

  // Confirmation Modal state (Suspend / Activate / Approve / Reject / Delete)
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionReason, setActionReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminAPI.getUsers({
        search: search.trim() || undefined,
        role: roleFilter,
        accountStatus: statusFilter,
        sortBy,
        sortOrder,
        page,
        limit: 15
      });
      setUsers(res.data?.data?.users || []);
      setPagination(res.data?.data?.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openEditModal = (u) => {
    setEditingUser(u);
    setEditForm({
      fullName: u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim(),
      email: u.email || '',
      phoneNumber: u.phoneNumber || '',
      role: u.role || 'field_worker'
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    setError('');
    setNotice('');
    try {
      await adminAPI.updateUser(editingUser.id, editForm);
      setNotice(`Updated user ${editForm.email}.`);
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to update user');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!confirmAction) return;
    setSubmittingAction(true);
    setError('');
    setNotice('');

    try {
      const { type, targetUser } = confirmAction;
      if (type === 'suspend') {
        await adminAPI.updateUserStatus(targetUser.id, { status: 'suspended', reason: actionReason.trim() || undefined });
        setNotice(`Account for ${targetUser.email} has been suspended. Historical reports and logs were preserved.`);
      } else if (type === 'activate') {
        await adminAPI.updateUserStatus(targetUser.id, { status: 'active', reason: actionReason.trim() || undefined });
        setNotice(`Account for ${targetUser.email} has been activated.`);
      } else if (type === 'approve') {
        await adminAPI.approveRegistration(targetUser.id);
        setNotice(`Approved Field Worker registration for ${targetUser.email}.`);
      } else if (type === 'reject') {
        await adminAPI.rejectRegistration(targetUser.id, { reason: actionReason.trim() || undefined });
        setNotice(`Rejected registration for ${targetUser.email}.`);
      } else if (type === 'delete') {
        await adminAPI.deleteUser(targetUser.id, { reason: actionReason.trim() || undefined });
        setNotice(`User ${targetUser.email} has been permanently deleted.`);
      }
      setConfirmAction(null);
      setActionReason('');
      await loadUsers();
    } catch (err) {
      setConfirmAction(null);
      setActionReason('');
      setError(err.response?.data?.error?.message || 'Action failed');
    } finally {
      setSubmittingAction(false);
    }
  };

  const getModalIcon = (type) => {
    if (type === 'delete') return <Trash2 size={18} />;
    if (type === 'suspend') return <UserX size={18} />;
    if (type === 'activate') return <UserCheck size={18} />;
    if (type === 'approve') return <CheckCircle size={18} />;
    return <XCircle size={18} />;
  };

  const getModalTitle = (type) => {
    if (type === 'delete') return 'Delete User Account';
    if (type === 'suspend') return 'Confirm Suspend Account';
    if (type === 'activate') return 'Confirm Activate Account';
    if (type === 'approve') return 'Confirm Approve Account';
    return 'Confirm Reject Account';
  };

  return (
    <AdminLayout>
      <div className="users-page-header">
        <div>
          <h1 className="users-page-title">User Management</h1>
          <p className="users-page-subtitle">
            Manage Field Workers, Coordinators, Administrators, and account statuses
          </p>
        </div>

        <Link to="/admin/users/create" className="users-create-btn">
          <PlusCircle size={17} />
          <span>Create User</span>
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

      {/* Search & Filters */}
      <div className="users-filters-card">
        <div className="users-search-wrap">
          <Search size={16} className="users-search-icon" />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="users-search-input"
          />
        </div>

        <div className="users-filter-selects">
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="users-filter-select"
          >
            <option value="all">All Roles</option>
            <option value="admin">Administrator</option>
            <option value="coordinator">Coordinator</option>
            <option value="field_worker">Field Worker</option>
          </select>

          <select
            aria-label="Filter by account status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="users-filter-select"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            aria-label="Sort users"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [col, ord] = e.target.value.split(':');
              setSortBy(col);
              setSortOrder(ord);
              setPage(1);
            }}
            className="users-filter-select"
          >
            <option value="created_at:desc">Newest Registered</option>
            <option value="created_at:asc">Oldest Registered</option>
            <option value="name:asc">Name (A-Z)</option>
            <option value="role:asc">Role</option>
            <option value="account_status:asc">Status</option>
            <option value="last_login_at:desc">Recent Login</option>
          </select>
        </div>
      </div>

      {/* Users Table (Desktop) / Responsive Cards (Tablet & Phone) */}
      {loading ? (
        <div style={{ ...components.card, padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading users...
        </div>
      ) : users.length === 0 ? (
        <div style={{ ...components.card, textAlign: 'center', padding: '48px' }}>
          <UsersIcon size={48} style={{ margin: '0 auto 14px', color: colors.mutedSecondary }} />
          <h3 style={{ fontSize: '16px', fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '6px' }}>
            No matching users found
          </h3>
          <p style={{ color: colors.mutedSecondary, fontSize: '13px' }}>
            Try adjusting your search or filter criteria.
          </p>
        </div>
      ) : (
        <div className="users-surface-card">
          <table className="users-table">
            <thead className="users-table-head">
              <tr>
                <th>User</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th>Registered</th>
                <th>Last Login</th>
                <th className="actions-heading">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="user-row">
                    <td className="user-cell user-cell--identity">
                      <div className="user-identity">
                        <div className={`user-avatar-badge user-avatar-badge--${u.role || 'field_worker'}`} aria-hidden="true">
                          {getInitials(u.fullName || u.email)}
                        </div>
                        <div className="user-identity-text">
                          <div className="user-name-line">
                            <span className="user-fullname">{u.fullName}</span>
                            {isSelf && <span className="user-self-pill">You</span>}
                          </div>
                          <div className="user-email">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="user-cell user-cell--phone" data-label="Phone">
                      <span className="user-cell-value">{u.phoneNumber || '—'}</span>
                    </td>
                    <td className="user-cell user-cell--role" data-label="Role">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="user-cell user-cell--status" data-label="Status">
                      <AccountStatusBadge status={u.accountStatus} />
                    </td>
                    <td className="user-cell user-cell--registered" data-label="Registered">
                      <span className="user-cell-value">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                      </span>
                    </td>
                    <td className="user-cell user-cell--login" data-label="Last Login">
                      <span className="user-cell-value">
                        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                      </span>
                    </td>
                    <td className="user-cell user-cell--actions">
                      <div className="user-actions-group">
                        <Link
                          to={`/admin/users/${u.id}`}
                          title="View Details"
                          className="user-action-btn user-action-btn--details"
                        >
                          <Eye size={14} />
                          <span>Details</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          title="Edit User"
                          className="user-action-btn user-action-btn--edit"
                        >
                          <Edit3 size={14} />
                          <span>Edit</span>
                        </button>
                        {u.accountStatus === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'approve', targetUser: u })}
                              className="user-action-btn user-action-btn--approve"
                            >
                              <CheckCircle size={14} />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'reject', targetUser: u })}
                              className="user-action-btn user-action-btn--reject"
                            >
                              <XCircle size={14} />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        {u.accountStatus === 'active' && !isSelf && (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'suspend', targetUser: u })}
                            title="Suspend Account"
                            className="user-action-btn user-action-btn--suspend"
                          >
                            <UserX size={14} />
                            <span>Suspend</span>
                          </button>
                        )}
                        {u.accountStatus === 'suspended' && (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'activate', targetUser: u })}
                            title="Activate Account"
                            className="user-action-btn user-action-btn--activate"
                          >
                            <UserCheck size={14} />
                            <span>Activate</span>
                          </button>
                        )}
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'delete', targetUser: u })}
                            title="Delete User"
                            className="user-action-btn user-action-btn--delete"
                          >
                            <Trash2 size={14} />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="users-pagination">
            <span>
              Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} users total)
            </span>
            <div className="users-pagination-controls">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="users-page-btn"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="users-page-btn"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="users-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-user-title">
          <div className="users-modal-card">
            <div className="users-modal-header">
              <div className="users-modal-title-wrap">
                <div className="users-modal-icon users-modal-icon--edit">
                  <Edit3 size={18} />
                </div>
                <div>
                  <h2 id="edit-user-title" style={{ fontSize: '18px', fontWeight: typography.bold, color: colors.mainDark }}>
                    Edit User
                  </h2>
                  <p style={{ fontSize: '12px', color: colors.mutedSecondary }}>
                    Update account profile and role permissions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="Close edit modal"
                className="users-modal-close"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px', color: colors.mainDark }}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
                  required
                  style={{ width: '100%', height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px', color: colors.mainDark }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                  required
                  style={{ width: '100%', height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px', color: colors.mainDark }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={editForm.phoneNumber}
                  onChange={(e) => setEditForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                  style={{ width: '100%', height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px', color: colors.mainDark }}>
                  Role
                </label>
                <select
                  value={editForm.role}
                  disabled={editingUser.id === currentUser?.id}
                  onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
                  style={{ width: '100%', height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: editingUser.id === currentUser?.id ? colors.metadataSurface : colors.white }}
                >
                  <option value="field_worker">Field Worker</option>
                  <option value="coordinator">Coordinator</option>
                  <option value="admin">Administrator</option>
                </select>
                {editingUser.id === currentUser?.id && (
                  <p style={{ fontSize: '11px', color: colors.mutedSecondary, marginTop: '4px' }}>
                    You cannot modify your own Administrator privileges.
                  </p>
                )}
              </div>
              <div className="users-modal-actions">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  style={{ padding: '10px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, cursor: 'pointer', fontWeight: typography.semiBold, fontSize: '13px', color: colors.mainDark }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  style={{ padding: '10px 18px', background: colors.primaryGreen, color: colors.white, border: 'none', borderRadius: borderRadius.sm, fontWeight: typography.semiBold, fontSize: '13px', cursor: 'pointer' }}
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog (Suspend / Activate / Approve / Reject / Delete) */}
      {confirmAction && (
        <div className="users-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-action-title">
          <div className="users-modal-card">
            <div className="users-modal-header">
              <div className="users-modal-title-wrap">
                <div className={`users-modal-icon users-modal-icon--${confirmAction.type}`}>
                  {getModalIcon(confirmAction.type)}
                </div>
                <div>
                  <h2 id="confirm-action-title" style={{ fontSize: '18px', fontWeight: typography.bold, color: colors.mainDark }}>
                    {getModalTitle(confirmAction.type)}
                  </h2>
                  <p style={{ fontSize: '12px', color: colors.mutedSecondary }}>
                    {confirmAction.targetUser.fullName} ({confirmAction.targetUser.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmAction(null);
                  setActionReason('');
                }}
                aria-label="Close confirmation modal"
                className="users-modal-close"
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: '13px', color: colors.mutedSecondary, marginBottom: '14px', lineHeight: 1.55 }}>
              {confirmAction.type === 'delete'
                ? `Permanently delete ${confirmAction.targetUser.email}? This action cannot be undone. Accounts that have created reports or audit records cannot be deleted and should be suspended instead.`
                : confirmAction.type === 'suspend'
                ? `Suspending ${confirmAction.targetUser.email} will block sign-in while preserving all historical reports, activity logs, and sync records.`
                : confirmAction.type === 'activate'
                ? `Activating ${confirmAction.targetUser.email} will restore login access.`
                : confirmAction.type === 'approve'
                ? `Approve Field Worker registration for ${confirmAction.targetUser.email}?`
                : `Reject registration request for ${confirmAction.targetUser.email}?`}
            </p>
            <form onSubmit={handleConfirmAction}>
              {['suspend', 'reject', 'activate', 'delete'].includes(confirmAction.type) && (
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px', color: colors.mainDark }}>
                    Reason {confirmAction.type === 'reject' ? '(Recommended)' : '(Optional)'}
                  </label>
                  <textarea
                    rows={3}
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder="Enter reason for audit log..."
                    style={{ width: '100%', padding: '10px 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontFamily: typography.fontFamily }}
                  />
                </div>
              )}
              <div className="users-modal-actions">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAction(null);
                    setActionReason('');
                  }}
                  style={{ padding: '10px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, cursor: 'pointer', fontWeight: typography.semiBold, fontSize: '13px', color: colors.mainDark }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  style={{
                    padding: '10px 18px',
                    background: ['suspend', 'reject', 'delete'].includes(confirmAction.type)
                      ? confirmAction.type === 'suspend'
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
                  {submittingAction
                    ? 'Processing...'
                    : confirmAction.type === 'delete'
                    ? 'Delete User'
                    : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
