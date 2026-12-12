import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useOfflineContext } from '../context/OfflineContext';
import { Clock, AlertCircle, CheckCircle, FileText } from 'lucide-react';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';
import { getStatusColor, formatStatusForDisplay } from '../utils/statusHelpers';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';

export default function MyReportsPage() {
  const { isOnline, persistenceLayer } = useOfflineContext();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      setLoading(true);
      const user = JSON.parse(localStorage.getItem('user'));
      
      if (!persistenceLayer || !persistenceLayer.reports) {
        setError('Offline storage not initialized yet');
        return;
      }
      
      const localReports = await persistenceLayer.reports.getReportsByUserId(user.id);
      setReports(localReports || []);
    } catch (err) {
      console.error('Failed to load reports:', err);
      setError(err.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityBadge = (priority) => {
    if (priority !== 'high') return null;
    
    return (
      <div style={{
        padding: '6px 12px',
        background: colors.priorityBackground,
        color: colors.priorityText,
        borderRadius: borderRadius.pill,
        fontSize: typography.label,
        fontWeight: typography.semiBold,
      }}>
        High priority
      </div>
    );
  };

  const getSyncBadge = (syncStatus) => {
    const configs = {
      pending_initial_sync: {
        icon: Clock,
        text: 'Pending sync',
        bgColor: '#FEF3C7',
        textColor: '#92400E',
      },
      pending_sync: {
        icon: Clock,
        text: 'Changes pending',
        bgColor: '#FEF3C7',
        textColor: '#92400E',
      },
      synced: {
        icon: CheckCircle,
        text: 'Synced',
        bgColor: '#D1FAE5',
        textColor: '#065F46',
      },
      in_sync: {
        icon: CheckCircle,
        text: 'Synced',
        bgColor: '#D1FAE5',
        textColor: '#065F46',
      },
      conflicted: {
        icon: AlertCircle,
        text: 'Conflict',
        bgColor: '#FEE2E2',
        textColor: '#991B1B',
      },
    };

    const config = configs[syncStatus];
    if (!config) return null;

    const Icon = config.icon;
    
    return (
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        background: config.bgColor,
        color: config.textColor,
        borderRadius: borderRadius.pill,
        fontSize: typography.label,
        fontWeight: typography.semiBold,
      }}>
        <Icon size={14} />
        <span>{config.text}</span>
      </div>
    );
  };

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading your reports...
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Page Title */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{
          fontSize: typography.pageTitle,
          fontWeight: typography.bold,
          color: colors.mainDark,
          marginBottom: '8px',
        }}>
          My issues
        </h1>
        <p style={{
          fontSize: typography.metadata,
          color: colors.mutedSecondary,
        }}>
          Issues you've reported
        </p>
      </div>

      {/* Offline Warning */}
      {!isOnline && (
        <div style={{
          padding: spacing.lg,
          background: '#FEF3C7',
          border: `1px solid ${colors.activityAmber}',
          borderRadius: borderRadius.sm,
          marginBottom: '24px',
          fontSize: typography.metadata,
          color: '#92400E',
        }}>
          You're offline. Showing locally stored reports. Some data may not be up to date.
        </div>
      )}

      {error && (
        <div style={{
          padding: spacing.lg,
          background: colors.priorityBackground,
          border: `1px solid ${colors.activityAmber}',
          borderRadius: borderRadius.sm,
          marginBottom: '24px',
          fontSize: typography.metadata,
          color: colors.priorityText,
        }}>
          {error}
        </div>
      )}

      {reports.length === 0 ? (
        <div style={{
          ...components.card,
          textAlign: 'center',
          padding: '64px 32px',
        }}>
          <FileText size={48} strokeWidth={1.5} style={{ margin: '0 auto 16px', color: colors.subtleBorder }} />
          <h2 style={{
            fontSize: typography.cardHeading,
            fontWeight: typography.semiBold,
            color: colors.mainDark,
            marginBottom: '8px',
          }}>
            No issues yet
          </h2>
          <p style={{
            fontSize: typography.metadata,
            color: colors.mutedSecondary,
            marginBottom: '20px',
          }}>
            Start by reporting your first field issue
          </p>
          <Link 
            to="/reports/create"
            style={{
              display: 'inline-block',
              padding: `12px ${spacing.xl}`,
              background: colors.primaryGreen,
              color: colors.white,
              borderRadius: borderRadius.sm,
              fontSize: typography.bodyText,
              fontWeight: typography.semiBold,
              textDecoration: 'none',
            }}
          >
            Report issue
          </Link>
        </div>
      ) : (
        <div style={components.card}>
          {reports.map((report, index) => (
            <Link
              key={report.id}
              to={`/reports/${report.id}`}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 0',
                borderTop: index > 0 ? `1px solid ${colors.subtleBorder}` : 'none',
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: typography.bodyText,
                  fontWeight: typography.semiBold,
                  color: colors.mainDark,
                  marginBottom: '6px',
                }}>
                  {report.title}
                </div>
                <div style={{
                  fontSize: typography.metadata,
                  color: colors.mutedSecondary,
                }}>
                  FT-{report.id} � Created {new Date(report.createdAt).toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
                {/* Priority Badge */}
                {getPriorityBadge(report.priority)}

                {/* Status Badge */}
                <div style={{
                  padding: '6px 12px',
                  background: `${getStatusColor(report.status)}15`,
                  color: getStatusColor(report.status),
                  borderRadius: borderRadius.pill,
                  fontSize: typography.label,
                  fontWeight: typography.semiBold,
                  minWidth: '90px',
                  textAlign: 'center',
                }}>
                  {formatStatusForDisplay(report.status)}
                </div>

                {/* Sync Status Badge */}
                {getSyncBadge(report.syncStatus)}
              </div>
            </Link>
          ))}

          {/* Results Count */}
          <div style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid ${colors.activityAmber}',
            fontSize: typography.metadata,
            color: colors.mutedSecondary,
            textAlign: 'center',
          }}>
            {reports.length} issue{reports.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </Layout>
  );
}
