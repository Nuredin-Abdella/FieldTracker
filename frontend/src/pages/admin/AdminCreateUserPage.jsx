import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ArrowLeft, UserPlus, AlertCircle, CheckCircle, Key } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';

function generateTemporaryPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
  const nums = '23456789';
  let pwd = '';
  for (let i = 0; i < 8; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
  for (let i = 0; i < 4; i++) pwd += nums[Math.floor(Math.random() * nums.length)];
  return pwd;
}

export default function AdminCreateUserPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = ['coordinator', 'field_worker'].includes(searchParams.get('role'))
    ? searchParams.get('role')
    : 'coordinator';

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    role: initialRole,
    password: '',
    mustChangePassword: initialRole === 'coordinator',
    confirmAdminCreation: false
  });
  const [error, setError] = useState('');
  const [createdUser, setCreatedUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRoleChange = (newRole) => {
    setFormData((prev) => ({
      ...prev,
      role: newRole,
      mustChangePassword: newRole === 'coordinator' ? true : prev.mustChangePassword,
      confirmAdminCreation: newRole === 'admin' ? prev.confirmAdminCreation : false
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    if (
      formData.password.length < 8 ||
      !/[A-Za-z]/.test(formData.password) ||
      !/\d/.test(formData.password)
    ) {
      setError('Temporary password must be at least 8 characters and include letters and numbers.');
      return;
    }

    if (formData.role === 'admin' && !formData.confirmAdminCreation) {
      setError('Please explicitly authorize creating an Administrator account.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminAPI.createUser({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim() || undefined,
        role: formData.role,
        password: formData.password,
        mustChangePassword: formData.mustChangePassword,
        confirmAdminCreation: formData.role === 'admin' ? formData.confirmAdminCreation : undefined
      });
      setCreatedUser(res.data?.data);
    } catch (err) {
      setError(
        err.response?.data?.error?.details?.[0]?.message ||
          err.response?.data?.error?.message ||
          'Failed to create user'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div style={{ marginBottom: '20px' }}>
        <Link
          to="/admin/users"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: colors.primaryGreen, textDecoration: 'none', fontSize: '13px', fontWeight: typography.medium }}
        >
          <ArrowLeft size={16} /> Back to User Management
        </Link>
      </div>

      <div style={{ maxWidth: '640px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark, marginBottom: '8px' }}>
          Create User Account
        </h1>
        <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary, marginBottom: '24px' }}>
          Create Coordinator or Field Worker accounts directly with active status and optional temporary password enforcement.
        </p>

        {error && (
          <div style={{ padding: '12px 16px', background: colors.priorityBackground, color: colors.priorityText, borderRadius: borderRadius.sm, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: typography.bodyText }}>
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        {createdUser ? (
          <div style={{ ...components.card, border: '1px solid #A7F3D0', background: '#ECFDF5' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', color: colors.primaryGreen }}>
              <CheckCircle size={24} />
              <h2 style={{ fontSize: '18px', fontWeight: typography.bold }}>User Account Created</h2>
            </div>
            <p style={{ fontSize: '13px', color: colors.mainDark, lineHeight: 1.6, marginBottom: '16px' }}>
              Created active <strong>{createdUser.role.replace('_', ' ')}</strong> account for{' '}
              <strong>{createdUser.fullName}</strong> ({createdUser.email}).
              {createdUser.mustChangePassword &&
                ' They will be required to set a new password upon their first sign-in.'}
            </p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                onClick={() => navigate(`/admin/users/${createdUser.id}`)}
                style={{ padding: '10px 18px', background: colors.primaryGreen, color: colors.white, border: 'none', borderRadius: borderRadius.sm, fontWeight: typography.semiBold, cursor: 'pointer' }}
              >
                View User Details
              </button>
              <button
                onClick={() => {
                  setCreatedUser(null);
                  setFormData({
                    fullName: '',
                    email: '',
                    phoneNumber: '',
                    role: 'coordinator',
                    password: '',
                    mustChangePassword: true,
                    confirmAdminCreation: false
                  });
                }}
                style={{ padding: '10px 18px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontWeight: typography.semiBold, cursor: 'pointer' }}
              >
                Create Another User
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={components.card}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>
                  Account Role *
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  style={{ width: '100%', height: '42px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: colors.white }}
                >
                  <option value="coordinator">Coordinator (Created by Admin only)</option>
                  <option value="field_worker">Field Worker (Immediate Active)</option>
                  <option value="admin">Administrator (Requires explicit authorization)</option>
                </select>
              </div>

              {formData.role === 'admin' && (
                <div style={{ padding: '12px 14px', background: '#F3E8FF', border: '1px solid #DDD6FE', borderRadius: borderRadius.sm }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer', fontSize: '12px', color: '#5B21B6' }}>
                    <input
                      type="checkbox"
                      checked={formData.confirmAdminCreation}
                      onChange={(e) => setFormData((p) => ({ ...p, confirmAdminCreation: e.target.checked }))}
                      style={{ marginTop: '2px' }}
                    />
                    <span>
                      I explicitly authorize creating a privileged <strong>Administrator</strong> account with full user-management and system permissions.
                    </span>
                  </label>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="Bob Johnson"
                  required
                  style={{ width: '100%', height: '42px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>
                  Email Address *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                  placeholder="coordinator@fieldtracks.org"
                  required
                  style={{ width: '100%', height: '42px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData((p) => ({ ...p, phoneNumber: e.target.value }))}
                  placeholder="+1 555 0140"
                  style={{ width: '100%', height: '42px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: typography.semiBold }}>
                    Temporary / Initial Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, password: generateTemporaryPassword() }))}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: colors.primaryGreen, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}
                  >
                    <Key size={13} /> Generate Secure Password
                  </button>
                </div>
                <input
                  type="text"
                  value={formData.password}
                  onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Min. 8 chars (letters & numbers)"
                  required
                  style={{ width: '100%', height: '42px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontFamily: 'monospace' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: colors.mainDark, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={formData.mustChangePassword}
                  onChange={(e) => setFormData((p) => ({ ...p, mustChangePassword: e.target.checked }))}
                />
                <span>Require user to set a new password on first login (recommended for temporary passwords)</span>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <Link to="/admin/users" style={{ padding: '10px 18px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, color: colors.mainDark, textDecoration: 'none', fontSize: '13px', fontWeight: typography.semiBold }}>
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: colors.primaryGreen, color: colors.white, border: 'none', borderRadius: borderRadius.sm, fontSize: '13px', fontWeight: typography.semiBold, cursor: submitting ? 'not-allowed' : 'pointer' }}
                >
                  <UserPlus size={16} />
                  <span>{submitting ? 'Creating User...' : 'Create User'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </AdminLayout>
  );
}
