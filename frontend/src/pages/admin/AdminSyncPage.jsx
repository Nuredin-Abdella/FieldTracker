import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { RefreshCw, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';

export default function AdminSyncPage() {
  const [syncData, setSyncData] = useState({
    stats: { pendingOperations: 0, successfulOperations: 0, failedOperations: 0, conflictOperations: 0 },
    operations: [],
    pendingMetadata: [],
    syncLogs: []
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSync = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminAPI.getSyncMonitoring({ status: statusFilter, limit: 50 });
      if (res.data?.data) setSyncData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load synchronization monitoring data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSync();
  }, [statusFilter]);

  return (
    <AdminLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark, marginBottom: '6px' }}>
            Synchronization Monitoring
          </h1>
          <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
            Monitor offline sync queues, idempotent operations, failures, and version conflicts
          </p>
        </div>
        <button onClick={loadSync} style={{ padding: '9px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}>
          Refresh
        </button>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: colors.priorityBackground, color: colors.priorityText, borderRadius: borderRadius.sm, marginBottom: '16px', fontSize: '13px' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        {[
          { label: 'Pending Syncs', value: syncData.stats.pendingOperations, icon: Clock, color: '#B45309' },
          { label: 'Successful Syncs', value: syncData.stats.successfulOperations, icon: CheckCircle, color: '#15803D' },
          { label: 'Failed Syncs', value: syncData.stats.failedOperations, icon: XCircle, color: '#B91C1C' },
          { label: 'Conflicts', value: syncData.stats.conflictOperations, icon: AlertTriangle, color: '#9A3412' }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} style={components.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '12px', color: colors.mutedSecondary }}>{card.label}</span>
                <Icon size={18} color={card.color} />
              </div>
              <div style={{ fontSize: '28px', fontWeight: typography.bold, color: card.color }}>{card.value}</div>
            </div>
          );
        })}
      </div>

      <div style={{ ...components.card, marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark }}>
            Processed Synchronization Operations
          </h2>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ height: '36px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: '12px' }}>
            <option value="all">All Result Statuses</option>
            <option value="success">Success</option>
            <option value="conflict">Conflict</option>
            <option value="failure">Failure</option>
          </select>
        </div>

        {loading ? (
          <div style={{ padding: '32px', textAlign: 'center', color: colors.mutedSecondary }}>Loading sync operations...</div>
        ) : syncData.operations.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: colors.mutedSecondary }}>
            <RefreshCw size={36} style={{ margin: '0 auto 10px', opacity: 0.6 }} />
            <p>No processed synchronization operations recorded yet.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '720px' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${colors.subtleBorder}` }}>
                  <th style={{ padding: '10px 12px', fontSize: '11px', color: colors.mutedSecondary, textTransform: 'uppercase' }}>Operation</th>
                  <th style={{ padding: '10px 12px', fontSize: '11px', color: colors.mutedSecondary, textTransform: 'uppercase' }}>Report</th>
                  <th style={{ padding: '10px 12px', fontSize: '11px', color: colors.mutedSecondary, textTransform: 'uppercase' }}>User</th>
                  <th style={{ padding: '10px 12px', fontSize: '11px', color: colors.mutedSecondary, textTransform: 'uppercase' }}>Result</th>
                  <th style={{ padding: '10px 12px', fontSize: '11px', color: colors.mutedSecondary, textTransform: 'uppercase' }}>Version</th>
                  <th style={{ padding: '10px 12px', fontSize: '11px', color: colors.mutedSecondary, textTransform: 'uppercase' }}>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {syncData.operations.map((op) => (
                  <tr key={op.id} style={{ borderBottom: `1px solid ${colors.subtleBorder}` }}>
                    <td style={{ padding: '10px 12px', fontSize: '12px', textTransform: 'capitalize', fontWeight: typography.medium }}>{op.operationType}</td>
                    <td style={{ padding: '10px 12px', fontSize: '12px' }}>
                      {op.reportId ? (
                        <Link to={`/reports/${op.reportId}`} style={{ color: colors.primaryGreen, textDecoration: 'none' }}>
                          {op.reportTitle || op.reportId.slice(0, 8)}
                        </Link>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '10px 12px', fontSize: '12px', color: colors.mutedSecondary }}>
                      {op.user?.fullName || op.user?.email || '—'}
                    </td>
                    <td style={{ padding: '10px 12px', fontSize: '12px', fontWeight: typography.semiBold, textTransform: 'capitalize', color: op.resultStatus === 'success' ? '#15803D' : op.resultStatus === 'conflict' ? '#B45309' : '#B91C1C' }}>
                      {op.resultStatus}
                    </td>
                    <td style={{ padding: '10px 12px', fontSize: '12px', color: colors.mutedSecondary }}>
                      {op.serverVersion ?? '—'}
                    </td>
                    <td style={{ padding: '10px 12px', fontSize: '12px', color: colors.mutedSecondary }}>
                      {new Date(op.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={components.card}>
        <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '14px' }}>
          Recent Sync Activity Events
        </h2>
        {syncData.syncLogs.length === 0 ? (
          <p style={{ color: colors.mutedSecondary, fontSize: '13px' }}>No sync events logged yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {syncData.syncLogs.map((log) => (
              <div key={log.id} style={{ padding: '10px 12px', background: colors.metadataSurface, borderRadius: borderRadius.sm, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: typography.semiBold, color: colors.mainDark }}>
                    {log.description} {log.reportTitle ? `(${log.reportTitle})` : ''}
                  </div>
                  <div style={{ fontSize: '11px', color: colors.mutedSecondary }}>
                    {log.user?.fullName || log.user?.email || 'User'} • {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
                <span style={{ fontSize: '11px', fontWeight: typography.semiBold, color: log.syncStatus === 'failed' ? '#B91C1C' : '#15803D', textTransform: 'capitalize' }}>
                  {log.syncStatus || 'synced'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
