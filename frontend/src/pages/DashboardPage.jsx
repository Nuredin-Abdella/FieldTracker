import React, { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import OfflineContext from '../context/OfflineContext';
import { reportAPI } from '../services/api';
import { formatStatusForDisplay, getStatusColor, getStatusBackgroundColor } from '../utils/statusHelpers';
import { SyncStatusBadge } from '../components/SyncStatusBadge';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';
import { FileText, TrendingUp, Clock, CheckCircle } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const { t, language } = useTranslation();
  const offlineContext = useContext(OfflineContext);
  const isOnline = offlineContext?.isOnline !== false;
  const persistenceLayer = offlineContext?.persistenceLayer;

  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    submitted: 0,
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0
  });
  const [recentReports, setRecentReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');

        const mergedMap = new Map();
        if (persistenceLayer?.reports && user?.id) {
          const localReports = await persistenceLayer.reports.getReportsByUserId(user.id);
          (localReports || []).forEach((r) => {
            if (!r.isDeleted) {
              mergedMap.set(r.id, { ...r, syncStatus: r.syncStatus || 'queued' });
            }
          });
        }

        try {
          const response = await reportAPI.getReports({ limit: 100 });
          const serverReports = response.data?.data?.reports || response.data?.reports || [];
          serverReports.forEach((srv) => {
            const local = mergedMap.get(srv.id);
            if (local && ['queued', 'synchronizing', 'pending_retry', 'failed', 'conflict'].includes(local.syncStatus)) {
              mergedMap.set(srv.id, { ...srv, ...local });
            } else {
              mergedMap.set(srv.id, { ...srv, syncStatus: 'synchronized' });
            }
          });
        } catch (apiErr) {
          if (isOnline && mergedMap.size === 0) {
            setError('Failed to load dashboard data from server');
          }
        }

        const reports = Array.from(mergedMap.values());
        setStats({
          total: reports.length,
          draft: reports.filter((r) => r.status === 'draft').length,
          submitted: reports.filter((r) => r.status === 'submitted').length,
          assigned: reports.filter((r) => r.status === 'assigned').length,
          inProgress: reports.filter((r) => r.status === 'in_progress').length,
          resolved: reports.filter((r) => r.status === 'resolved').length,
          rejected: reports.filter((r) => r.status === 'rejected').length
        });

        const sortedReports = [...reports].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
        setRecentReports(sortedReports.slice(0, 5));
      } catch (err) {
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user?.id, isOnline, persistenceLayer]);

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          {t('common.loading')}
        </div>
      </Layout>
    );
  }

  const isCoordinator = user?.role === 'coordinator';

  return (
    <Layout>
      <div className="responsive-page-header">
        <div>
          <h1 className="responsive-page-title" style={{ marginBottom: '4px' }}>
            {isCoordinator ? t('dashboard.coordinatorTitle') : t('dashboard.workerTitle')}
          </h1>
          <p style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
            {isCoordinator
              ? t('dashboard.coordinatorSubtitle')
              : t('dashboard.workerSubtitle')}
          </p>
        </div>
        {isCoordinator ? (
          <Link
            to="/reports/all"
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
            {t('dashboard.reviewAllReports')}
          </Link>
        ) : (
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
            {t('dashboard.reportIssueBtn')}
          </Link>
        )}
      </div>

      {error && (
        <div
          style={{
            padding: spacing.lg,
            background: colors.priorityBackground,
            color: colors.priorityText,
            borderRadius: borderRadius.sm,
            marginBottom: '24px',
            fontSize: typography.bodyText
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
          gap: spacing.lg,
          marginBottom: '32px'
        }}
      >
        <div style={{ ...components.card, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: typography.metadata, color: colors.mutedSecondary, fontWeight: typography.medium }}>
              {t('dashboard.totalIssues')}
            </span>
            <FileText size={18} strokeWidth={1.5} color={colors.primaryGreen} />
          </div>
          <div style={{ fontSize: '32px', fontWeight: typography.bold, color: colors.mainDark }}>
            {stats.total}
          </div>
          <div style={{ fontSize: typography.supporting, color: colors.mutedSecondary, marginTop: '4px' }}>
            {t('dashboard.draftCount', { count: stats.draft })}
          </div>
        </div>

        <div style={{ ...components.card, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: typography.metadata, color: colors.mutedSecondary, fontWeight: typography.medium }}>
              {t('dashboard.submittedAssigned')}
            </span>
            <TrendingUp size={18} strokeWidth={1.5} color={colors.activityAmber} />
          </div>
          <div style={{ fontSize: '32px', fontWeight: typography.bold, color: colors.mainDark }}>
            {stats.submitted + stats.assigned}
          </div>
          <div style={{ fontSize: typography.supporting, color: colors.mutedSecondary, marginTop: '4px' }}>
            {t('dashboard.needAttention')}
          </div>
        </div>

        <div style={{ ...components.card, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: typography.metadata, color: colors.mutedSecondary, fontWeight: typography.medium }}>
              {t('dashboard.inProgress')}
            </span>
            <Clock size={18} strokeWidth={1.5} color={colors.activityBlue} />
          </div>
          <div style={{ fontSize: '32px', fontWeight: typography.bold, color: colors.mainDark }}>
            {stats.inProgress}
          </div>
          <div style={{ fontSize: typography.supporting, color: colors.mutedSecondary, marginTop: '4px' }}>
            {t('status.in_progress')}
          </div>
        </div>

        <div style={{ ...components.card, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: typography.metadata, color: colors.mutedSecondary, fontWeight: typography.medium }}>
              {t('dashboard.resolved')}
            </span>
            <CheckCircle size={18} strokeWidth={1.5} color={colors.primaryGreen} />
          </div>
          <div style={{ fontSize: '32px', fontWeight: typography.bold, color: colors.mainDark }}>
            {stats.resolved}
          </div>
          <div style={{ fontSize: typography.supporting, color: colors.mutedSecondary, marginTop: '4px' }}>
            {stats.rejected} {t('status.rejected')}
          </div>
        </div>
      </div>

      <div style={components.card}>
        <h2 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '16px' }}>
          {t('dashboard.recentReports')}
        </h2>

        {recentReports.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px', color: colors.mutedSecondary, fontSize: typography.bodyText }}>
            {t('dashboard.noReportsYet')}
          </div>
        ) : (
          <div>
            {recentReports.map((report, index) => (
              <Link
                key={report.id}
                to={`/reports/${report.id}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  padding: '14px 0',
                  borderTop: index > 0 ? `1px solid ${colors.subtleBorder}` : 'none',
                  textDecoration: 'none',
                  color: 'inherit'
                }}
              >
                <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                  <div style={{ fontSize: typography.bodyText, fontWeight: typography.medium, color: colors.mainDark, marginBottom: '4px' }}>
                    {report.title}
                  </div>
                  <div style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
                    FT-{report.id?.slice(0, 8)} • {report.creator?.fullName || report.creator?.email || user?.fullName || 'Field Worker'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' }}>
                  {['high', 'critical'].includes(report.priority) && (
                    <div
                      style={{
                        padding: '4px 10px',
                        background: colors.priorityBackground,
                        color: colors.priorityText,
                        borderRadius: borderRadius.pill,
                        fontSize: typography.supporting,
                        fontWeight: typography.semiBold,
                        textTransform: 'capitalize'
                      }}
                    >
                      {t(`priority.${report.priority}`)}
                    </div>
                  )}

                  <div
                    style={{
                      padding: '4px 10px',
                      background: getStatusBackgroundColor(report.status),
                      color: getStatusColor(report.status),
                      borderRadius: borderRadius.pill,
                      fontSize: typography.supporting,
                      fontWeight: typography.semiBold
                    }}
                  >
                    {formatStatusForDisplay(report.status, language)}
                  </div>

                  <SyncStatusBadge syncStatus={report.syncStatus || 'synchronized'} />

                  <div style={{ fontSize: typography.supporting, color: colors.mutedSecondary, minWidth: '70px', textAlign: 'right' }}>
                    {new Date(report.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
