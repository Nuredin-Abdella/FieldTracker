import React, { useEffect, useState } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { reportAPI } from '../services/api';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';
import { FileText, TrendingUp, Clock, CheckCircle } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    submitted: 0,
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
  });
  const [recentReports, setRecentReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await reportAPI.getReports({ limit: 1000 });
        const reports = response.data.data.reports || [];
        
        setStats({
          total: reports.length,
          draft: reports.filter((r) => r.status === 'draft').length,
          submitted: reports.filter((r) => r.status === 'submitted').length,
          assigned: reports.filter((r) => r.status === 'assigned').length,
          inProgress: reports.filter((r) => r.status === 'in_progress').length,
          resolved: reports.filter((r) => r.status === 'resolved').length,
          rejected: reports.filter((r) => r.status === 'rejected').length,
        });

        // Get recent reports
        const sortedReports = [...reports].sort((a, b) => 
          new Date(b.createdAt) - new Date(a.createdAt)
        );
        setRecentReports(sortedReports.slice(0, 5));
      } catch (err) {
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading...
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Page Title */}
      <h1 style={{
        fontSize: typography.pageTitle,
        fontWeight: typography.bold,
        color: colors.mainDark,
        marginBottom: '24px',
      }}>
        Overview
      </h1>

      {error && (
        <div style={{
          padding: spacing.lg,
          background: colors.priorityBackground,
          color: colors.priorityText,
          borderRadius: borderRadius.sm,
          marginBottom: '24px',
          fontSize: typography.bodyText,
        }}>
          {error}
        </div>
      )}

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: spacing.lg,
        marginBottom: '32px',
      }}>
        {/* Total Issues */}
        <div style={{
          ...components.card,
          padding: '20px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{
              fontSize: typography.metadata,
              color: colors.mutedSecondary,
              fontWeight: typography.medium,
            }}>
              Total issues
            </span>
            <FileText size={18} strokeWidth={1.5} color={colors.primaryGreen} />
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: typography.bold,
            color: colors.mainDark,
          }}>
            {stats.total}
          </div>
          <div style={{
            fontSize: typography.supporting,
            color: colors.mutedSecondary,
            marginTop: '4px',
          }}>
            All time
          </div>
        </div>

        {/* Open Issues */}
        <div style={{
          ...components.card,
          padding: '20px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{
              fontSize: typography.metadata,
              color: colors.mutedSecondary,
              fontWeight: typography.medium,
            }}>
              Open issues
            </span>
            <TrendingUp size={18} strokeWidth={1.5} color={colors.activityAmber} />
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: typography.bold,
            color: colors.mainDark,
          }}>
            {stats.submitted + stats.assigned}
          </div>
          <div style={{
            fontSize: typography.supporting,
            color: colors.mutedSecondary,
            marginTop: '4px',
          }}>
            Need attention
          </div>
        </div>

        {/* In Progress */}
        <div style={{
          ...components.card,
          padding: '20px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{
              fontSize: typography.metadata,
              color: colors.mutedSecondary,
              fontWeight: typography.medium,
            }}>
              In progress
            </span>
            <Clock size={18} strokeWidth={1.5} color={colors.activityBlue} />
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: typography.bold,
            color: colors.mainDark,
          }}>
            {stats.inProgress}
          </div>
          <div style={{
            fontSize: typography.supporting,
            color: colors.mutedSecondary,
            marginTop: '4px',
          }}>
            Being worked on
          </div>
        </div>

        {/* Resolved */}
        <div style={{
          ...components.card,
          padding: '20px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{
              fontSize: typography.metadata,
              color: colors.mutedSecondary,
              fontWeight: typography.medium,
            }}>
              Resolved
            </span>
            <CheckCircle size={18} strokeWidth={1.5} color={colors.primaryGreen} />
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: typography.bold,
            color: colors.mainDark,
          }}>
            {stats.resolved}
          </div>
          <div style={{
            fontSize: typography.supporting,
            color: colors.mutedSecondary,
            marginTop: '4px',
          }}>
            Completed
          </div>
        </div>
      </div>

      {/* Recent Issues */}
      <div style={components.card}>
        <h2 style={{
          fontSize: typography.cardHeading,
          fontWeight: typography.semiBold,
          color: colors.mainDark,
          marginBottom: '16px',
        }}>
          Recent issues
        </h2>

        {recentReports.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '48px',
            color: colors.mutedSecondary,
            fontSize: typography.bodyText,
          }}>
            No issues yet
          </div>
        ) : (
          <div>
            {recentReports.map((report, index) => (
              <a
                key={report.id}
                href={`/reports/${report.id}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 0',
                  borderTop: index > 0 ? `1px solid ${colors.subtleBorder}` : 'none',
                  textDecoration: 'none',
                  color: 'inherit',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: typography.bodyText,
                    fontWeight: typography.medium,
                    color: colors.mainDark,
                    marginBottom: '4px',
                  }}>
                    {report.title}
                  </div>
                  <div style={{
                    fontSize: typography.metadata,
                    color: colors.mutedSecondary,
                  }}>
                    FT-{report.id} � {report.creator?.fullName || report.creator?.email || 'Unknown'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
                  {/* Priority Badge */}
                  {report.priority === 'high' && (
                    <div style={{
                      padding: '4px 10px',
                      background: colors.priorityBackground,
                      color: colors.priorityText,
                      borderRadius: borderRadius.pill,
                      fontSize: typography.supporting,
                      fontWeight: typography.semiBold,
                    }}>
                      High
                    </div>
                  )}

                  {/* Status Badge */}
                  <div style={{
                    padding: '4px 10px',
                    background: colors.metadataSurface,
                    color: colors.mutedSecondary,
                    borderRadius: borderRadius.pill,
                    fontSize: typography.supporting,
                    fontWeight: typography.medium,
                  }}>
                    {report.status === 'draft' ? 'Draft' :
                     report.status === 'submitted' ? 'Open' :
                     report.status === 'in_progress' ? 'In Progress' :
                     report.status === 'resolved' ? 'Resolved' : report.status}
                  </div>

                  {/* Timestamp */}
                  <div style={{
                    fontSize: typography.supporting,
                    color: colors.mutedSecondary,
                    minWidth: '80px',
                    textAlign: 'right',
                  }}>
                    {new Date(report.createdAt).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
