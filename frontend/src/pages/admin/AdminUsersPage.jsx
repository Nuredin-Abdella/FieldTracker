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
  CheckCircle,
  AlertCircle,
  X
} from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { RoleBadge, AccountStatusBadge } from '../../components/RoleAndStatusBadges';
import { colors, typography, components, spacing, borderRadius } from '../../theme/designSystem';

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

  // Confirmation Modal state (Suspend / Activate / Reject)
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
      }
      setConfirmAction(null);
      setActionReason('');
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Action failed');
    } finally {
      setSubmittingAction(false);
    }
  };

  return (
    <AdminLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark, marginBottom: '6px' }}>
            User Management
          </h1>
          <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
            Manage Field Workers, Coordinators, Administrators, and account statuses
          </p>
        </div>

        <Link
          to="/admin/users/create"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            background: colors.primaryGreen,
            color: colors.white,
            borderRadius: borderRadius.sm,
            textDecoration: 'none',
            fontSize: typography.bodyText,
            fontWeight: typography.semiBold
          }}
        >
          <PlusCircle size={17} />
          <span>Create User</span>
        </Link>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: colors.priorityBackground, color: colors.priorityText, borderRadius: borderRadius.sm, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: typography.bodyText }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div style={{ padding: '12px 16px', background: '#DCFCE7', color: '#15803D', borderRadius: borderRadius.sm, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: typography.bodyText }}>
          <CheckCircle size={16} />
          <span>{notice}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div style={{ ...components.card, marginBottom: '20px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: colors.mutedSecondary }} />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{ width: '100%', height: '40px', padding: '0 12px 0 38px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: typography.bodyText }}
          />
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          style={{ height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: colors.white, fontSize: '12px' }}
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
          style={{ height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: colors.white, fontSize: '12px' }}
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
          style={{ height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: colors.white, fontSize: '12px' }}
        >
          <option value="created_at:desc">Newest Registered</option>
          <option value="created_at:asc">Oldest Registered</option>
          <option value="name:asc">Name (A-Z)</option>
          <option value="role:asc">Role</option>
          <option value="account_status:asc">Status</option>
          <option value="last_login_at:desc">Recent Login</option>
        </select>
      </div>

      {/* Users Table */}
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
        <div style={{ background: colors.white, borderRadius: '16px', border: `1px solid ${colors.subtleBorder}`, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '880px' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${colors.subtleBorder}`, background: colors.metadataSurface }}>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>User</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Phone</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Role</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Status</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Registered</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Last Login</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} style={{ borderBottom: `1px solid ${colors.subtleBorder}` }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: typography.semiBold, color: colors.mainDark, fontSize: '13px' }}>
                        {u.fullName} {isSelf && <span style={{ fontSize: '11px', color: colors.primaryGreen }}>(You)</span>}
                      </div>
                      <div style={{ fontSize: '12px', color: colors.mutedSecondary }}>{u.email}</div>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '12px', color: colors.mutedSecondary }}>
                      {u.phoneNumber || '—'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <RoleBadge role={u.role} />
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <AccountStatusBadge status={u.accountStatus} />
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '12px', color: colors.mutedSecondary }}>
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '12px', color: colors.mutedSecondary }}>
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <Link
                          to={`/admin/users/${u.id}`}
                          title="View Details"
                          style={{ padding: '6px 10px', border: `1px solid ${colors.subtleBorder}`, borderRadius: '8px', fontSize: '11px', fontWeight: typography.semiBold, color: colors.mainDark, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Eye size={13} /> Details
                        </Link>
                        <button
                          onClick={() => openEditModal(u)}
                          style={{ padding: '6px 10px', border: `1px solid ${colors.subtleBorder}`, background: colors.white, borderRadius: '8px', fontSize: '11px', fontWeight: typography.semiBold, color: colors.mainDark, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        {u.accountStatus === 'pending' && (
                          <>
                            <button
                              onClick={() => setConfirmAction({ type: 'approve', targetUser: u })}
                              style={{ padding: '6px 10px', border: 'none', background: colors.primaryGreen, color: colors.white, borderRadius: '8px', fontSize: '11px', fontWeight: typography.semiBold, cursor: 'pointer' }}
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => setConfirmAction({ type: 'reject', targetUser: u })}
                              style={{ padding: '6px 10px', border: 'none', background: '#FEE2E2', color: '#B91C1C', borderRadius: '8px', fontSize: '11px', fontWeight: typography.semiBold, cursor: 'pointer' }}
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {u.accountStatus === 'active' && !isSelf && (
                          <button
                            onClick={() => setConfirmAction({ type: 'suspend', targetUser: u })}
                            style={{ padding: '6px 10px', border: 'none', background: '#F3F4F6', color: '#4B5563', borderRadius: '8px', fontSize: '11px', fontWeight: typography.semiBold, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <UserX size={13} /> Suspend
                          </button>
                        )}
                        {u.accountStatus === 'suspended' && (
                          <button
                            onClick={() => setConfirmAction({ type: 'activate', targetUser: u })}
                            style={{ padding: '6px 10px', border: 'none', background: '#DCFCE7', color: '#15803D', borderRadius: '8px', fontSize: '11px', fontWeight: typography.semiBold, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <UserCheck size={13} /> Activate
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderTop: `1px solid ${colors.subtleBorder}`, fontSize: '12px', color: colors.mutedSecondary }}>
            <span>
              Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} users total)
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{ padding: '6px 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: '8px', background: colors.white, cursor: pagination.page <= 1 ? 'not-allowed' : 'pointer' }}
              >
                Previous
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                style={{ padding: '6px 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: '8px', background: colors.white, cursor: pagination.page >= pagination.totalPages ? 'not-allowed' : 'pointer' }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14,37,34,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '16px' }}>
          <div style={{ width: '100%', maxWidth: '460px', background: colors.white, borderRadius: '16px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: typography.bold, color: colors.mainDark }}>Edit User</h2>
              <button onClick={() => setEditingUser(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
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
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setEditingUser(null)} style={{ padding: '10px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} style={{ padding: '10px 18px', background: colors.primaryGreen, color: colors.white, border: 'none', borderRadius: borderRadius.sm, fontWeight: typography.semiBold, cursor: 'pointer' }}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14,37,34,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '16px' }}>
          <div style={{ width: '100%', maxWidth: '440px', background: colors.white, borderRadius: '16px', padding: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: typography.bold, color: colors.mainDark, marginBottom: '8px', textTransform: 'capitalize' }}>
              Confirm {confirmAction.type} Account
            </h2>
            <p style={{ fontSize: '13px', color: colors.mutedSecondary, marginBottom: '14px', lineHeight: 1.5 }}>
              {confirmAction.type === 'suspend'
                ? `Suspending ${confirmAction.targetUser.email} will block sign-in while preserving all historical reports, activity logs, and sync records.`
                : confirmAction.type === 'activate'
                ? `Activating ${confirmAction.targetUser.email} will restore login access.`
                : confirmAction.type === 'approve'
                ? `Approve Field Worker registration for ${confirmAction.targetUser.email}?`
                : `Reject registration request for ${confirmAction.targetUser.email}?`}
            </p>
            <form onSubmit={handleConfirmAction}>
              {['suspend', 'reject', 'activate'].includes(confirmAction.type) && (
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>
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
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAction(null);
                    setActionReason('');
                  }}
                  style={{ padding: '10px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  style={{
                    padding: '10px 18px',
                    background: ['suspend', 'reject'].includes(confirmAction.type) ? '#B91C1C' : colors.primaryGreen,
                    color: colors.white,
                    border: 'none',
                    borderRadius: borderRadius.sm,
                    fontWeight: typography.semiBold,
                    cursor: 'pointer'
                  }}
                >
                  {submittingAction ? 'Processing...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
