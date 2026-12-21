import React from 'react';
import { Link } from 'react-router-dom';
import { User as UserIcon, Mail, Calendar, Shield, Phone, Key } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { formatRoleLabel } from '../utils/roleHelpers';
import { RoleBadge, AccountStatusBadge } from '../components/RoleAndStatusBadges';
import { colors, borderRadius, typography } from '../theme/designSystem';

export default function ProfilePage() {
  const { user } = useAuth();
  const { t } = useTranslation();

  if (!user) {
    return (
      <Layout>
        <div style={{ padding: '24px', textAlign: 'center' }}>
          <p>{t('common.loading')}</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="profile-container">
        <div className="responsive-page-header" style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <UserIcon size={28} color={colors.primaryGreen} />
            <h1 className="responsive-page-title" style={{ margin: 0 }}>{t('profile.title')}</h1>
          </div>
          <Link
            to="/change-password"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '9px 14px',
              background: colors.white,
              border: `1px solid ${colors.subtleBorder}`,
              borderRadius: borderRadius.sm,
              fontSize: typography.metadata,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              textDecoration: 'none'
            }}
          >
            <Key size={14} /> Change Password
          </Link>
        </div>

        <div style={{ background: 'white', border: `1px solid ${colors.subtleBorder}`, borderRadius: '16px', padding: '24px' }}>
          <div style={{ marginBottom: '24px', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '80px', borderRadius: '50%', background: colors.primaryGreen, color: 'white', fontSize: '32px', fontWeight: '600', margin: '0 auto 16px' }}>
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
            </div>
            <h2 style={{ textAlign: 'center', margin: '0 0 10px', fontSize: '20px', color: colors.mainDark }}>
              {user.fullName || 'User'}
            </h2>
            <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              <RoleBadge role={user.role} />
              <AccountStatusBadge status={user.accountStatus || 'active'} />
            </div>
          </div>

          <div style={{ borderTop: `1px solid ${colors.subtleBorder}`, paddingTop: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px', color: colors.mainDark }}>Account Information</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Mail size={18} style={{ color: '#6b7280', flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Email</div>
                  <div style={{ fontSize: '14px', fontWeight: '500', wordBreak: 'break-word' }}>{user.email}</div>
                </div>
              </div>

              {user.phoneNumber && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Phone size={18} style={{ color: '#6b7280', flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Phone Number</div>
                    <div style={{ fontSize: '14px', fontWeight: '500' }}>{user.phoneNumber}</div>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Shield size={18} style={{ color: '#6b7280', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Role</div>
                  <div style={{ fontSize: '14px', fontWeight: '500' }}>
                    {formatRoleLabel(user.role)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <UserIcon size={18} style={{ color: '#6b7280', flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>User ID</div>
                  <div style={{ fontSize: '13px', fontWeight: '500', fontFamily: 'monospace', wordBreak: 'break-all' }}>{user.id}</div>
                </div>
              </div>

              {user.createdAt && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Calendar size={18} style={{ color: '#6b7280' }} />
                  <div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Member Since</div>
                    <div style={{ fontSize: '14px', fontWeight: '500' }}>
                      {new Date(user.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
