import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Shield, FileText } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';

export default function AdminActivityPage() {
  const [data, setData] = useState({ adminLogs: [], reportLogs: [] });
  const [tab, setTab] = useState('admin');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadActivity = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminAPI.getActivity({ limit: 60 });
      setData(res.data?.data || { adminLogs: [], reportLogs: [] });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivity();
  }, []);

  return (
    <AdminLayout>
      <div className="responsive-page-header">
        <div>
          <h1 className="responsive-page-title" style={{ marginBottom: '6px' }}>
            Activity Logs
          </h1>
          <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
            Audit trail of administrative actions, registration approvals, and report workflow events
          </p>
        </div>
        <button onClick={loadActivity} style={{ padding: '9px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}>
          Refresh
        </button>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button
          onClick={() => setTab('admin')}
          style={{
            padding: '8px 16px',
            borderRadius: borderRadius.pill,
            border: `1px solid ${tab === 'admin' ? colors.primaryGreen : colors.subtleBorder}`,
            background: tab === 'admin' ? colors.primaryGreen : colors.white,
            color: tab === 'admin' ? colors.white : colors.mainDark,
            fontSize: '12px',
            fontWeight: typography.semiBold,
            cursor: 'pointer'
          }}
        >
          Administrative Actions ({data.adminLogs?.length || 0})
        </button>
        <button
          onClick={() => setTab('reports')}
          style={{
            padding: '8px 16px',
            borderRadius: borderRadius.pill,
            border: `1px solid ${tab === 'reports' ? colors.primaryGreen : colors.subtleBorder}`,
            background: tab === 'reports' ? colors.primaryGreen : colors.white,
            color: tab === 'reports' ? colors.white : colors.mainDark,
            fontSize: '12px',
            fontWeight: typography.semiBold,
            cursor: 'pointer'
          }}
        >
          Report & Sync Events ({data.reportLogs?.length || 0})
        </button>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: colors.priorityBackground, color: colors.priorityText, borderRadius: borderRadius.sm, marginBottom: '16px', fontSize: '13px' }}>
          {error}
        </div>
      )}

      <div style={components.card}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: colors.mutedSecondary }}>Loading activity logs...</div>
        ) : tab === 'admin' ? (
          data.adminLogs.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: colors.mutedSecondary }}>No administrative activity recorded yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {data.adminLogs.map((log) => (
                <div key={log.id} style={{ padding: '12px', background: colors.metadataSurface, borderRadius: borderRadius.sm, display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <Shield size={17} color={colors.primaryGreen} style={{ marginTop: '2px', flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: typography.semiBold, color: colors.mainDark, textTransform: 'capitalize' }}>
                      {log.actionType.replace(/_/g, ' ')}
                      {log.targetUser ? (
                        <>
                          {' — '}
                          <Link to={`/admin/users/${log.targetUser.id}`} style={{ color: colors.primaryGreen, textDecoration: 'none' }}>
                            {log.targetUser.fullName} ({log.targetUser.email})
                          </Link>
                        </>
                      ) : log.details?.email ? (
                        <>
                          {' — '}
                          <span style={{ color: colors.mutedSecondary }}>
                            {log.details.fullName || log.details.email} ({log.details.email})
                          </span>
                        </>
                      ) : null}
                    </div>
                    <div style={{ fontSize: '11px', color: colors.mutedSecondary, marginTop: '4px' }}>
                      Actor: {log.actor?.fullName || log.actor?.email || 'System'} • {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : data.reportLogs.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: colors.mutedSecondary }}>No report activity recorded yet.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {data.reportLogs.map((log) => (
              <div key={log.id} style={{ padding: '12px', background: colors.metadataSurface, borderRadius: borderRadius.sm, display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <FileText size={17} color={colors.activityBlue} style={{ marginTop: '2px', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: typography.semiBold, color: colors.mainDark }}>
                    {log.description}
                    {log.reportTitle && (
                      <>
                        {' — '}
                        <Link to={`/reports/${log.reportId}`} style={{ color: colors.primaryGreen, textDecoration: 'none' }}>
                          {log.reportTitle}
                        </Link>
                      </>
                    )}
                  </div>
                  <div style={{ fontSize: '11px', color: colors.mutedSecondary, marginTop: '4px' }}>
                    {log.user?.fullName || log.user?.email || 'System'} • {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
