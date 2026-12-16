import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Settings as SettingsIcon, ShieldCheck, CheckCircle, AlertCircle } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [settings, setSettings] = useState({
    registration_policy: {
      publicRegistrationEnabled: true,
      requireAdminApproval: true,
      allowedPublicRole: 'field_worker'
    },
    security_policy: {
      minPasswordLength: 8,
      requireTemporaryPasswordChange: true
    },
    sync_policy: {
      maxBatchSize: 1000,
      autoSyncEnabled: true
    }
  });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        const res = await adminAPI.getSettings();
        const data = res.data?.data || {};
        setSettings((prev) => ({
          registration_policy: data.registration_policy?.value || prev.registration_policy,
          security_policy: data.security_policy?.value || prev.security_policy,
          sync_policy: data.sync_policy?.value || prev.sync_policy
        }));
      } catch (err) {
        setError(err.response?.data?.error?.message || 'Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setNotice('');
      await adminAPI.updateSettings(settings);
      setNotice('Administrative settings saved to PostgreSQL.');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div style={{ maxWidth: '780px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <SettingsIcon size={26} color={colors.primaryGreen} style={{ flexShrink: 0 }} />
          <div>
            <h1 className="responsive-page-title">
              Administrative Settings
            </h1>
            <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
              Configure registration policies, password security, and offline synchronization defaults
            </p>
          </div>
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

        {loading ? (
          <div style={{ ...components.card, padding: '40px', textAlign: 'center', color: colors.mutedSecondary }}>
            Loading settings...
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={components.card}>
              <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color={colors.primaryGreen} /> Registration & Access Control Policy
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={settings.registration_policy.publicRegistrationEnabled}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        registration_policy: { ...s.registration_policy, publicRegistrationEnabled: e.target.checked }
                      }))
                    }
                  />
                  <span>Enable public Field Worker registration</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={settings.registration_policy.requireAdminApproval}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        registration_policy: { ...s.registration_policy, requireAdminApproval: e.target.checked }
                      }))
                    }
                  />
                  <span>Require Administrator approval before new Field Workers can sign in</span>
                </label>
                <div style={{ padding: '10px 12px', background: colors.metadataSurface, borderRadius: borderRadius.sm, fontSize: '12px', color: colors.mutedSecondary }}>
                  Public registration role is strictly locked to <strong>Field Worker</strong> on the server. Coordinator accounts can only be created by an Administrator.
                </div>
              </div>
            </div>

            <div style={components.card}>
              <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '14px' }}>
                Security & Password Policy
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>
                    Minimum Password Length
                  </label>
                  <input
                    type="number"
                    min={8}
                    max={64}
                    value={settings.security_policy.minPasswordLength}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        security_policy: { ...s.security_policy, minPasswordLength: parseInt(e.target.value, 10) || 8 }
                      }))
                    }
                    style={{ width: '100%', maxWidth: '160px', height: '38px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={settings.security_policy.requireTemporaryPasswordChange}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        security_policy: { ...s.security_policy, requireTemporaryPasswordChange: e.target.checked }
                      }))
                    }
                  />
                  <span>Require password change on first login for accounts created with temporary passwords</span>
                </label>
              </div>
            </div>

            <div style={components.card}>
              <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '14px' }}>
                Offline Synchronization Policy
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: typography.semiBold, marginBottom: '6px' }}>
                    Max Sync Batch Size
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    value={settings.sync_policy.maxBatchSize}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        sync_policy: { ...s.sync_policy, maxBatchSize: parseInt(e.target.value, 10) || 1000 }
                      }))
                    }
                    style={{ width: '100%', maxWidth: '160px', height: '38px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={settings.sync_policy.autoSyncEnabled}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        sync_policy: { ...s.sync_policy, autoSyncEnabled: e.target.checked }
                      }))
                    }
                  />
                  <span>Enable automatic background synchronization when connectivity returns</span>
                </label>
              </div>
            </div>

            <div className="responsive-form-actions" style={{ marginTop: 0 }}>
              <button
                type="submit"
                disabled={saving}
                style={{ padding: '11px 22px', background: colors.primaryGreen, color: colors.white, border: 'none', borderRadius: borderRadius.sm, fontSize: '13px', fontWeight: typography.semiBold, cursor: saving ? 'not-allowed' : 'pointer' }}
              >
                {saving ? 'Saving Settings...' : 'Save Administrative Settings'}
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminLayout>
  );
}
