import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { History, FileText, Edit3, CheckCircle, Zap, Trash2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import OfflineContext from '../context/OfflineContext';
import { reportAPI } from '../services/api';
import { colors, typography, components, borderRadius } from '../theme/designSystem';
import './ActivityHistoryPage.css';

export default function ActivityHistoryPage() {
  const offlineContext = useContext(OfflineContext);
  const isOnline = offlineContext?.isOnline !== false;
  const getOperations = offlineContext?.getOperations;

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadActivities();
  }, [filter, isOnline]);

  const loadActivities = async () => {
    try {
      setLoading(true);
      setError(null);

      let serverActivities = [];
      if (isOnline) {
        try {
          const response = await reportAPI.getAllActivity({
            actionType: filter === 'all' ? undefined : filter,
            limit: 50
          });
          serverActivities = response.data?.data || [];
        } catch (apiErr) {
          console.warn('[ActivityHistory] Server activity fetch failed:', apiErr.message);
          setError('Unable to reach server; showing local sync queue events only.');
        }
      }

      let localEvents = [];
      if (getOperations) {
        const ops = await getOperations();
        localEvents = (ops || [])
          .filter((op) => filter === 'all' || filter === 'sync' || op.operationType === filter)
          .map((op) => ({
            id: `local-${op.id}`,
            reportId: op.reportId,
            reportTitle: op.reportData?.title || `Report ${op.reportId?.slice(0, 8)}`,
            actionType: op.status === 'failed' ? 'sync' : op.operationType,
            description:
              op.status === 'failed'
                ? `Local sync error: ${op.error || 'Failed to sync'}`
                : `Queued offline (${op.operationType}) - ${op.status}`,
            timestamp: new Date(op.createdAt || Date.now()).toISOString(),
            user: { fullName: 'Local Device Queue' },
            isLocal: true
          }));
      }

      const combined = [...localEvents, ...serverActivities].sort(
        (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
      );
      setActivities(combined);
    } catch (err) {
      console.error('[ActivityHistory] Error loading activities:', err);
      setError('Failed to load activity history');
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'create':
        return <FileText size={16} />;
      case 'update':
        return <Edit3 size={16} />;
      case 'status_change':
        return <CheckCircle size={16} />;
      case 'sync':
        return <Zap size={16} />;
      case 'delete':
        return <Trash2 size={16} />;
      default:
        return <History size={16} />;
    }
  };

  return (
    <Layout>
      <div className="activity-history-page">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <History size={24} color={colors.primaryGreen} />
            <h1 style={{ margin: 0, fontSize: typography.pageTitle, fontWeight: typography.bold, color: colors.mainDark }}>
              Activity History
            </h1>
          </div>
          <button
            onClick={loadActivities}
            style={{
              padding: '8px 14px',
              background: colors.white,
              border: `1px solid ${colors.subtleBorder}`,
              borderRadius: borderRadius.sm,
              cursor: 'pointer',
              fontWeight: typography.semiBold
            }}
          >
            Refresh
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
          {[
            { key: 'all', label: 'All Activities' },
            { key: 'create', label: 'Created' },
            { key: 'status_change', label: 'Status Changes' },
            { key: 'sync', label: 'Synchronization' },
            { key: 'update', label: 'Updated' },
            { key: 'delete', label: 'Deleted' }
          ].map((btn) => (
            <button
              key={btn.key}
              onClick={() => setFilter(btn.key)}
              style={{
                padding: '8px 14px',
                borderRadius: borderRadius.pill,
                border: `1px solid ${filter === btn.key ? colors.primaryGreen : colors.subtleBorder}`,
                background: filter === btn.key ? colors.primaryGreen : colors.white,
                color: filter === btn.key ? colors.white : colors.mainDark,
                fontSize: typography.metadata,
                fontWeight: typography.medium,
                cursor: 'pointer'
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {error && (
          <div
            style={{
              padding: '12px 16px',
              background: '#FEF3C7',
              color: '#92400E',
              borderRadius: borderRadius.sm,
              marginBottom: '16px',
              fontSize: typography.metadata
            }}
          >
            {error}
          </div>
        )}

        <div style={components.card}>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: colors.mutedSecondary }}>
              Loading activity history...
            </div>
          ) : activities.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: colors.mutedSecondary }}>
              No activity recorded for this filter.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activities.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    padding: '12px',
                    borderRadius: borderRadius.sm,
                    background: colors.metadataSurface
                  }}
                >
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: colors.white,
                      border: `1px solid ${colors.subtleBorder}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: colors.primaryGreen,
                      flexShrink: 0
                    }}
                  >
                    {getActivityIcon(item.actionType)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: typography.bodyText, fontWeight: typography.semiBold, color: colors.mainDark }}>
                      {item.description}
                      {item.reportTitle && (
                        <>
                          {' — '}
                          <Link to={`/reports/${item.reportId}`} style={{ color: colors.primaryGreen, textDecoration: 'none' }}>
                            {item.reportTitle}
                          </Link>
                        </>
                      )}
                    </div>
                    <div style={{ fontSize: typography.supporting, color: colors.mutedSecondary, marginTop: '4px' }}>
                      {item.user?.fullName || item.user?.email || 'System'} •{' '}
                      {new Date(item.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
