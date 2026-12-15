import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import OfflineContext from '../context/OfflineContext';
import { useAuth } from '../hooks/useAuth';
import { reportAPI } from '../services/api';
import { FileText } from 'lucide-react';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';
import { getStatusColor, getStatusBackgroundColor, formatStatusForDisplay } from '../utils/statusHelpers';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';

export default function MyReportsPage() {
  const { user } = useAuth();
  const context = useContext(OfflineContext);
  const isOnline = context?.isOnline !== false;
  const persistenceLayer = context?.persistenceLayer;
  const syncNow = context?.syncNow;
  const onOfflineEvent = context?.on;
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadReports();
  }, [user?.id, persistenceLayer]);

  useEffect(() => {
    if (!onOfflineEvent) return;
    const unsub1 = onOfflineEvent('sync-completed', () => loadReports());
    const unsub2 = onOfflineEvent('report-created', () => loadReports());
    const unsub3 = onOfflineEvent('report-updated', () => loadReports());
    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [onOfflineEvent]);

  const loadReports = async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      setError('');

      let localReports = [];
      if (persistenceLayer?.reports) {
        localReports = await persistenceLayer.reports.getReportsByUserId(user.id);
      }

      const mergedMap = new Map();
      (localReports || []).forEach((r) => {
        if (!r.isDeleted) {
          mergedMap.set(r.id, { ...r, syncStatus: r.syncStatus || 'queued' });
        }
      });

      if (isOnline) {
        try {
          const response = await reportAPI.getReports({ limit: 100 });
          const serverReports = response.data?.data?.reports || response.data?.reports || [];
          serverReports
            .filter((r) => !user.role || user.role !== 'field_worker' ? r.creatorId === user.id : true)
            .forEach((srv) => {
              const local = mergedMap.get(srv.id);
              if (local && ['queued', 'synchronizing', 'pending_retry', 'failed', 'conflict', 'pending_initial_sync', 'pending_sync'].includes(local.syncStatus)) {
                mergedMap.set(srv.id, { ...srv, ...local });
              } else {
                mergedMap.set(srv.id, { ...srv, syncStatus: 'synchronized' });
              }
            });
        } catch (apiErr) {
          console.warn('[MyReports] Server fetch failed, showing local cache:', apiErr.message);
        }
      }

      const combined = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setReports(combined);
    } catch (err) {
      console.error('Failed to load reports:', err);
      setError(err.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <div>
          <h1
            style={{
              fontSize: typography.pageTitle,
              fontWeight: typography.bold,
              color: colors.mainDark,
              marginBottom: '6px'
            }}
          >
            My Reports
          </h1>
          <p style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
            View pending offline reports and synchronized submissions
          </p>
        </div>

        <Link
          to="/reports/create"
          style={{
            padding: '10px 18px',
            background: colors.primaryGreen,
            color: colors.white,
            borderRadius: borderRadius.sm,
            textDecoration: 'none',
            fontSize: typography.bodyText,
            fontWeight: typography.semiBold
          }}
        >
          + New Report
        </Link>
      </div>

      {error && (
        <div
          style={{
            padding: spacing.lg,
            background: colors.priorityBackground,
            color: colors.priorityText,
            borderRadius: borderRadius.sm,
            marginBottom: '20px'
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading reports...
        </div>
      ) : reports.length === 0 ? (
        <div style={{ ...components.card, textAlign: 'center', padding: '48px' }}>
          <FileText size={48} color={colors.mutedSecondary} style={{ margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: typography.cardHeading, color: colors.mainDark, marginBottom: '8px' }}>
            No reports yet
          </h3>
          <p style={{ fontSize: typography.metadata, color: colors.mutedSecondary, marginBottom: '20px' }}>
            Create your first infrastructure report. Works both online and offline.
          </p>
          <Link
            to="/reports/create"
            style={{
              padding: '10px 20px',
              background: colors.primaryGreen,
              color: colors.white,
              borderRadius: borderRadius.sm,
              textDecoration: 'none',
              fontWeight: typography.semiBold
            }}
          >
            Report an Issue
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {reports.map((report) => (
            <Link
              key={report.id}
              to={`/reports/${report.id}`}
              style={{
                ...components.card,
                textDecoration: 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px'
              }}
            >
              <div style={{ flex: 1, minWidth: '240px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
                  <span style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark }}>
                    {report.title}
                  </span>
                  {report.category && <CategoryBadge category={report.category} />}
                </div>
                <p style={{ fontSize: typography.metadata, color: colors.mutedSecondary, marginBottom: '8px' }}>
                  {report.description?.slice(0, 140)}
                  {report.description?.length > 140 ? '...' : ''}
                </p>
                <div style={{ fontSize: typography.supporting, color: colors.mutedSecondary }}>
                  Reported {new Date(report.createdAt).toLocaleString()}
                  {report.location?.address ? ` • ${report.location.address}` : ''}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: borderRadius.pill,
                    fontSize: typography.supporting,
                    fontWeight: typography.semiBold,
                    textTransform: 'capitalize',
                    background: ['high', 'critical'].includes(report.priority)
                      ? colors.priorityBackground
                      : colors.metadataSurface,
                    color: ['high', 'critical'].includes(report.priority)
                      ? colors.priorityText
                      : colors.mainDark
                  }}
                >
                  {report.priority || 'medium'}
                </span>

                <span
                  style={{
                    padding: '4px 12px',
                    borderRadius: borderRadius.pill,
                    fontSize: typography.supporting,
                    fontWeight: typography.semiBold,
                    background: getStatusBackgroundColor(report.status),
                    color: getStatusColor(report.status)
                  }}
                >
                  {formatStatusForDisplay(report.status)}
                </span>

                <SyncStatusBadge
                  syncStatus={report.syncStatus || 'synchronized'}
                  showRetryButton={report.syncStatus === 'failed'}
                  onRetry={() => syncNow?.({ force: true })}
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
