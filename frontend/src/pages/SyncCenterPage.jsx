import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, CheckCircle, AlertCircle, Clock, Play } from 'lucide-react';
import { Layout } from '../components/Layout';
import OfflineContext from '../context/OfflineContext';
import FrontendSyncService from '../services/FrontendSyncService';
import { SyncStatusBadge } from '../components/SyncStatusBadge';
import { colors, typography, components, borderRadius } from '../theme/designSystem';

export default function SyncCenterPage() {
  const context = useContext(OfflineContext);
  const isOnline = context?.isOnline !== false;
  const isSyncing = context?.isSyncing || false;
  const lastSyncTime = context?.lastSyncTime;
  const lastSyncError = context?.lastSyncError;
  const pendingOperations = context?.pendingOperations || 0;
  const getOperations = context?.getOperations;
  const syncNow = context?.syncNow;
  const refreshOfflineState = context?.refreshOfflineState;

  const [operations, setOperations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncMessage, setSyncMessage] = useState('');

  useEffect(() => {
    loadOperations();
  }, [pendingOperations, isSyncing]);

  const loadOperations = async () => {
    try {
      setLoading(true);
      if (getOperations) {
        const ops = await getOperations();
        setOperations(ops || []);
      }
    } catch (err) {
      console.error('[SyncCenter] Error loading operations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSyncAll = async () => {
    setSyncMessage('');
    if (!isOnline) {
      setSyncMessage('Cannot synchronize while offline. Operations remain safely queued.');
      return;
    }
    const result = syncNow
      ? await syncNow({ force: true })
      : await FrontendSyncService.processPendingQueue({ force: true });

    if (result?.success) {
      const { successCount = 0, conflictCount = 0, failureCount = 0 } = result.data || {};
      setSyncMessage(
        `Sync finished: ${successCount} synchronized, ${conflictCount} conflict(s), ${failureCount} failed.`
      );
    } else if (result?.error) {
      setSyncMessage(`Sync failed: ${result.error}`);
    }
    if (refreshOfflineState) {
      await refreshOfflineState();
    }
    await loadOperations();
  };

  const handleRetryOp = async (opId) => {
    setSyncMessage('');
    await FrontendSyncService.retryOperation(opId);
    await loadOperations();
  };

  const mapQueueStatusToSyncBadge = (status) => {
    if (status === 'pending') return 'queued';
    if (status === 'syncing') return 'synchronizing';
    if (status === 'retrying') return 'pending_retry';
    if (status === 'failed') return 'failed';
    if (status === 'completed') return 'synchronized';
    return 'queued';
  };

  return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <RefreshCw size={24} color={colors.primaryGreen} />
          <div>
            <h1 style={{ margin: 0, fontSize: typography.pageTitle, fontWeight: typography.bold, color: colors.mainDark }}>
              Sync Center
            </h1>
            <p style={{ margin: 0, fontSize: typography.metadata, color: colors.mutedSecondary }}>
              Monitor queued offline operations, retries, and synchronization status
            </p>
          </div>
        </div>

        <button
          onClick={handleSyncAll}
          disabled={!isOnline || isSyncing}
          style={{
            padding: '10px 18px',
            background: !isOnline || isSyncing ? colors.mutedSecondary : colors.primaryGreen,
            color: colors.white,
            border: 'none',
            borderRadius: borderRadius.sm,
            cursor: !isOnline || isSyncing ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: typography.semiBold
          }}
        >
          <Play size={16} />
          <span>{isSyncing ? 'Synchronizing...' : 'Sync Now'}</span>
        </button>
      </div>

      {syncMessage && (
        <div
          style={{
            padding: '12px 16px',
            background: colors.metadataSurface,
            border: `1px solid ${colors.subtleBorder}`,
            borderRadius: borderRadius.sm,
            marginBottom: '20px',
            fontSize: typography.metadata,
            color: colors.mainDark
          }}
        >
          {syncMessage}
        </div>
      )}

      {lastSyncError && (
        <div
          style={{
            padding: '12px 16px',
            background: colors.priorityBackground,
            color: colors.priorityText,
            borderRadius: borderRadius.sm,
            marginBottom: '20px',
            fontSize: typography.metadata
          }}
        >
          Last sync error: {lastSyncError}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={components.card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            {isOnline ? <CheckCircle size={20} color={colors.primaryGreen} /> : <AlertCircle size={20} color={colors.priorityText} />}
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: typography.semiBold, color: colors.mutedSecondary }}>
              Connectivity
            </h3>
          </div>
          <p style={{ margin: 0, fontSize: '24px', fontWeight: typography.bold, color: isOnline ? colors.primaryGreen : colors.priorityText }}>
            {isOnline ? 'Online' : 'Offline'}
          </p>
        </div>

        <div style={components.card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <Clock size={20} color={colors.activityAmber} />
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: typography.semiBold, color: colors.mutedSecondary }}>
              Queued / Pending
            </h3>
          </div>
          <p style={{ margin: 0, fontSize: '24px', fontWeight: typography.bold, color: colors.mainDark }}>
            {pendingOperations}
          </p>
        </div>

        <div style={components.card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <RefreshCw size={20} color={colors.activityBlue} />
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: typography.semiBold, color: colors.mutedSecondary }}>
              Last Sync
            </h3>
          </div>
          <p style={{ margin: 0, fontSize: '14px', fontWeight: typography.semiBold, color: colors.mainDark }}>
            {lastSyncTime ? new Date(lastSyncTime).toLocaleString() : 'Not synced in this session'}
          </p>
        </div>
      </div>

      <div style={components.card}>
        <h2 style={{ margin: '0 0 16px', fontSize: '18px', fontWeight: typography.semiBold, color: colors.mainDark }}>
          Synchronization Queue
        </h2>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '48px', color: colors.mutedSecondary }}>
            Loading operations...
          </div>
        ) : operations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px', color: colors.mutedSecondary }}>
            <CheckCircle size={48} style={{ margin: '0 auto 16px', color: colors.primaryGreen }} />
            <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: typography.semiBold, color: colors.mainDark }}>
              All Synchronized
            </h3>
            <p style={{ margin: 0 }}>No queued or failed operations. All local changes are synced with the server.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {operations.map((op) => (
              <div
                key={op.id}
                style={{
                  padding: '16px',
                  border: `1px solid ${colors.subtleBorder}`,
                  borderRadius: borderRadius.sm,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div>
                  <div style={{ fontSize: '14px', fontWeight: typography.semiBold, marginBottom: '4px', color: colors.mainDark }}>
                    <span style={{ textTransform: 'capitalize' }}>{op.operationType}</span>:{' '}
                    <Link to={`/reports/${op.reportId}`} style={{ color: colors.primaryGreen, textDecoration: 'none' }}>
                      {op.reportData?.title || `Report ${op.reportId?.slice(0, 8)}`}
                    </Link>
                  </div>
                  <div style={{ fontSize: '12px', color: colors.mutedSecondary }}>
                    Queued {new Date(op.createdAt || op.timestamp).toLocaleString()} • Retries: {op.retryCount || 0}
                  </div>
                  {op.error && (
                    <div style={{ fontSize: '12px', color: colors.priorityText, marginTop: '4px' }}>
                      Error: {op.error}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <SyncStatusBadge
                    syncStatus={mapQueueStatusToSyncBadge(op.status)}
                    showRetryButton={op.status === 'failed'}
                    onRetry={() => handleRetryOp(op.id)}
                  />
                  {['failed', 'retrying'].includes(op.status) && isOnline && (
                    <button
                      onClick={() => handleRetryOp(op.id)}
                      style={{
                        padding: '6px 12px',
                        background: colors.white,
                        border: `1px solid ${colors.subtleBorder}`,
                        borderRadius: borderRadius.sm,
                        fontSize: '12px',
                        fontWeight: typography.semiBold,
                        cursor: 'pointer'
                      }}
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
