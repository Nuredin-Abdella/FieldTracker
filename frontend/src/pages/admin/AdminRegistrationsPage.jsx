import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { UserCheck, Search, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { AccountStatusBadge } from '../../components/RoleAndStatusBadges';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';

export default function AdminRegistrationsPage() {
  const [registrations, setRegistrations] = useState([]);
  const [statusTab, setStatusTab] = useState('pending');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadRegistrations = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminAPI.getRegistrations({
        status: statusTab,
        search: search.trim() || undefined,
        limit: 50
      });
      setRegistrations(res.data?.data?.users || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load registration requests');
    } finally {
      setLoading(false);
    }
  }, [statusTab, search]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleApprove = async (reqUser) => {
    try {
      setBusyId(reqUser.id);
      setError('');
      setNotice('');
      await adminAPI.approveRegistration(reqUser.id);
      setNotice(`Approved Field Worker registration for ${reqUser.email}. They can now sign in.`);
      await loadRegistrations();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to approve registration');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      setBusyId(rejectTarget.id);
      setError('');
      setNotice('');
      await adminAPI.rejectRegistration(rejectTarget.id, {
        reason: rejectReason.trim() || 'Registration rejected by administrator'
      });
      setNotice(`Rejected registration for ${rejectTarget.email}.`);
      setRejectTarget(null);
      setRejectReason('');
      await loadRegistrations();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to reject registration');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark, marginBottom: '6px' }}>
          Field Worker Registration Requests
        </h1>
        <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
          Review public Field Worker registrations before granting login access
        </p>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: colors.priorityBackground, color: colors.priorityText, borderRadius: borderRadius.sm, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
          <AlertCircle size={16} /> <span>{error}</span>
        </div>
      )}

      {notice && (
        <div style={{ padding: '12px 16px', background: '#DCFCE7', color: '#15803D', borderRadius: borderRadius.sm, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
          <CheckCircle size={16} /> <span>{notice}</span>
        </div>
      )}

      <div style={{ ...components.card, marginBottom: '20px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { key: 'pending', label: 'Pending Approval' },
            { key: 'rejected', label: 'Rejected' },
            { key: 'active', label: 'Approved / Active' },
            { key: 'all', label: 'All Field Workers' }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusTab(tab.key)}
              style={{
                padding: '8px 14px',
                borderRadius: borderRadius.pill,
                border: `1px solid ${statusTab === tab.key ? colors.primaryGreen : colors.subtleBorder}`,
                background: statusTab === tab.key ? colors.primaryGreen : colors.white,
                color: statusTab === tab.key ? colors.white : colors.mainDark,
                fontSize: '12px',
                fontWeight: typography.semiBold,
                cursor: 'pointer'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: '240px', flex: '0 1 300px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: colors.mutedSecondary }} />
          <input
            type="text"
            placeholder="Search applicants..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', height: '38px', padding: '0 12px 0 36px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: '13px' }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ ...components.card, padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading registration requests...
        </div>
      ) : registrations.length === 0 ? (
        <div style={{ ...components.card, padding: '48px', textAlign: 'center' }}>
          <UserCheck size={44} color={colors.mutedSecondary} style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '16px', fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '6px' }}>
            No registrations in this view
          </h3>
          <p style={{ fontSize: '13px', color: colors.mutedSecondary }}>
            {statusTab === 'pending' ? 'All public Field Worker registration requests have been reviewed.' : 'Try selecting another status tab.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {registrations.map((reg) => (
            <div key={reg.id} style={{ ...components.card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px', flexWrap: 'wrap' }}>
                  <Link to={`/admin/users/${reg.id}`} style={{ fontSize: '15px', fontWeight: typography.bold, color: colors.mainDark, textDecoration: 'none' }}>
                    {reg.fullName}
                  </Link>
                  <AccountStatusBadge status={reg.accountStatus} />
                </div>
                <div style={{ fontSize: '13px', color: colors.mutedSecondary }}>
                  {reg.email} {reg.phoneNumber ? `• ${reg.phoneNumber}` : ''} • Submitted {new Date(reg.createdAt).toLocaleString()}
                </div>
                {reg.rejectionReason && (
                  <div style={{ fontSize: '12px', color: '#B91C1C', marginTop: '4px' }}>
                    Rejection reason: {reg.rejectionReason}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {reg.accountStatus === 'pending' && (
                  <>
                    <button
                      disabled={busyId === reg.id}
                      onClick={() => handleApprove(reg)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 16px', background: colors.primaryGreen, color: colors.white, border: 'none', borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}
                    >
                      <CheckCircle size={14} /> Approve
                    </button>
                    <button
                      disabled={busyId === reg.id}
                      onClick={() => {
                        setRejectTarget(reg);
                        setRejectReason('');
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 16px', background: '#FEE2E2', color: '#B91C1C', border: 'none', borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </>
                )}
                <Link to={`/admin/users/${reg.id}`} style={{ padding: '9px 14px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, color: colors.mainDark, textDecoration: 'none' }}>
                  View Profile
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {rejectTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14,37,34,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '16px' }}>
          <div style={{ width: '100%', maxWidth: '440px', background: colors.white, borderRadius: '16px', padding: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: typography.bold, marginBottom: '8px' }}>Reject Registration</h2>
            <p style={{ fontSize: '13px', color: colors.mutedSecondary, marginBottom: '14px' }}>
              Provide a reason for rejecting <strong>{rejectTarget.fullName}</strong> ({rejectTarget.email}).
            </p>
            <form onSubmit={handleRejectSubmit}>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection..."
                style={{ width: '100%', padding: '10px 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, marginBottom: '14px', fontFamily: typography.fontFamily }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setRejectTarget(null)} style={{ padding: '9px 16px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: colors.white, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={busyId === rejectTarget.id} style={{ padding: '9px 16px', border: 'none', borderRadius: borderRadius.sm, background: '#B91C1C', color: colors.white, fontWeight: typography.semiBold, cursor: 'pointer' }}>
                  Confirm Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
