import React from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Users as UsersIcon } from 'lucide-react';
import { colors, typography } from '../../theme/designSystem';

export default function AdminUsersPage() {
  return (
    <AdminLayout>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: typography.bold,
          color: colors.mainDark,
          marginBottom: '8px',
        }}>
          User Management
        </h1>
        <p style={{
          fontSize: typography.bodyText,
          color: colors.mutedSecondary,
        }}>
          Manage field workers and coordinators
        </p>
      </div>

      <div style={{
        textAlign: 'center',
        padding: '64px 32px',
        background: colors.white,
        borderRadius: '16px',
        border: '1px solid ${colors.activityAmber}',
      }}>
        <UsersIcon size={64} strokeWidth={1.5} style={{ margin: '0 auto 24px', color: colors.mutedSecondary }} />
        <h2 style={{ fontSize: '20px', fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '8px' }}>
          User Management Coming Soon
        </h2>
        <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
          This feature is under development
        </p>
      </div>
    </AdminLayout>
  );
}
