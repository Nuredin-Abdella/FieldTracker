import React, { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { 
  FileText, Users, TrendingUp, AlertTriangle, 
  CheckCircle, Clock, XCircle, ArrowUp, ArrowDown 
} from 'lucide-react';
import api from '../../services/api';
import { colors, typography, components, spacing, borderRadius } from '../../theme/designSystem';
import { getStatusColor, formatStatusForDisplay } from '../../utils/statusHelpers';

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalIssues: 0,
    openIssues: 0,
    inProgress: 0,
    resolved: 0,
    totalUsers: 0,
    activeToday: 0,
    draft: 0,
    submitted: 0,
    assigned: 0,
    rejected: 0,
    highPriority: 0,
    mediumPriority: 0,
    lowPriority: 0,
  });
  const [recentIssues, setRecentIssues] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const reportsResponse = await api.get('/reports');
      const allReports = reportsResponse.data.reports || [];

      setStats({
        totalIssues: allReports.length,
        openIssues: allReports.filter(r => ['submitted', 'assigned'].includes(r.status)).length,
        inProgress: allReports.filter(r => r.status === 'in_progress').length,
        resolved: allReports.filter(r => r.status === 'resolved').length,
        draft: allReports.filter(r => r.status === 'draft').length,
        submitted: allReports.filter(r => r.status === 'submitted').length,
        assigned: allReports.filter(r => r.status === 'assigned').length,
        rejected: allReports.filter(r => r.status === 'rejected').length,
        highPriority: allReports.filter(r => r.priority === 'high').length,
        mediumPriority: allReports.filter(r => r.priority === 'medium').length,
        lowPriority: allReports.filter(r => r.priority === 'low').length,
        totalUsers: 0, // Would come from users API
        activeToday: 0,
      });

      const sortedReports = [...allReports].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      );
      setRecentIssues(sortedReports.slice(0, 8));
    } catch (err) {
      console.error('[AdminDashboard] Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading dashboard...
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {/* Page Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: typography.bold,
          color: colors.mainDark,
          marginBottom: '8px',
        }}>
          Admin Dashboard
        </h1>
        <p style={{
          fontSize: typography.bodyText,
          color: colors.mutedSecondary,
        }}>
          System overview and management center
        </p>
      </div>

      {/* Key Metrics Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: spacing.xl,
        marginBottom: '32px',
      }}>
        {/* Total Issues */}
        <div style={{
          ...components.card,
          padding: '24px',
          background: `linear-gradient(135deg, ${colors.primaryGreen} 0%, ${colors.primaryGreen}DD 100%)`,
          color: colors.white,
          border: 'none',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <FileText size={28} strokeWidth={1.5} />
            <div style={{
              padding: '4px 10px',
              background: 'rgba(255,255,255,0.2)',
              borderRadius: borderRadius.pill,
              fontSize: typography.supporting,
              fontWeight: typography.semiBold,
            }}>
              <ArrowUp size={12} style={{ display: 'inline', marginRight: '4px' }} />
              12%
            </div>
          </div>
          <div style={{
            fontSize: '36px',
            fontWeight: typography.bold,
            marginBottom: '4px',
          }}>
            {stats.totalIssues}
          </div>
          <div style={{
            fontSize: typography.metadata,
            opacity: 0.9,
          }}>
            Total Issues
          </div>
        </div>

        {/* Open Issues */}
        <div style={{
          ...components.card,
          padding: '24px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <AlertTriangle size={28} strokeWidth={1.5} color={colors.activityAmber} />
          </div>
          <div style={{
            fontSize: '36px',
            fontWeight: typography.bold,
            color: colors.mainDark,
            marginBottom: '4px',
          }}>
            {stats.openIssues}
          </div>
          <div style={{
            fontSize: typography.metadata,
            color: colors.mutedSecondary,
          }}>
            Open Issues
          </div>
        </div>

        {/* In Progress */}
        <div style={{
          ...components.card,
          padding: '24px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <Clock size={28} strokeWidth={1.5} color={colors.activityBlue} />
          </div>
          <div style={{
            fontSize: '36px',
            fontWeight: typography.bold,
            color: colors.mainDark,
            marginBottom: '4px',
          }}>
            {stats.inProgress}
          </div>
          <div style={{
            fontSize: typography.metadata,
            color: colors.mutedSecondary,
          }}>
            In Progress
          </div>
        </div>

        {/* Resolved */}
        <div style={{
          ...components.card,
          padding: '24px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <CheckCircle size={28} strokeWidth={1.5} color={colors.primaryGreen} />
          </div>
          <div style={{
            fontSize: '36px',
            fontWeight: typography.bold,
            color: colors.mainDark,
            marginBottom: '4px',
          }}>
            {stats.resolved}
          </div>
          <div style={{
            fontSize: typography.metadata,
            color: colors.mutedSecondary,
          }}>
            Resolved
          </div>
        </div>
      </div>

      {/* Two Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: spacing.xl, marginBottom: '32px' }}>
        {/* Status Breakdown */}
        <div style={components.card}>
          <h2 style={{
            fontSize: typography.cardHeading,
            fontWeight: typography.semiBold,
            color: colors.mainDark,
            marginBottom: '20px',
          }}>
            Status Breakdown
          </h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: spacing.lg }}>
            {[
              { label: 'Draft', value: stats.draft, color: colors.mutedSecondary },
              { label: 'Submitted', value: stats.submitted, color: colors.activityBlue },
              { label: 'Assigned', value: stats.assigned, color: '#8b5cf6' },
              { label: 'In Progress', value: stats.inProgress, color: colors.activityAmber },
              { label: 'Resolved', value: stats.resolved, color: colors.primaryGreen },
              { label: 'Rejected', value: stats.rejected, color: colors.priorityText },
            ].map((item) => (
              <div key={item.label} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: spacing.lg,
                background: colors.metadataSurface,
                borderRadius: borderRadius.sm,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
                  <div style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '3px',
                    background: item.color,
                  }} />
                  <span style={{
                    fontSize: typography.bodyText,
                    fontWeight: typography.medium,
                    color: colors.mainDark,
                  }}>
                    {item.label}
                  </span>
                </div>
                <span style={{
                  fontSize: '20px',
                  fontWeight: typography.bold,
                  color: colors.mainDark,
                }}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Breakdown */}
        <div style={components.card}>
          <h2 style={{
            fontSize: typography.cardHeading,
            fontWeight: typography.semiBold,
            color: colors.mainDark,
            marginBottom: '20px',
          }}>
            Priority Distribution
          </h2>

          {[
            { label: 'High', value: stats.highPriority, color: colors.priorityText, bg: colors.priorityBackground },
            { label: 'Medium', value: stats.mediumPriority, color: '#D97706', bg: '#FEF3C7' },
            { label: 'Low', value: stats.lowPriority, color: colors.primaryGreen, bg: '#D1FAE5' },
          ].map((item) => (
            <div key={item.label} style={{ marginBottom: spacing.lg }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{
                  fontSize: typography.bodyText,
                  fontWeight: typography.medium,
                  color: colors.mainDark,
                }}>
                  {item.label}
                </span>
                <span style={{
                  fontSize: typography.bodyText,
                  fontWeight: typography.semiBold,
                  color: item.color,
                }}>
                  {item.value}
                </span>
              </div>
              <div style={{
                height: '8px',
                background: colors.metadataSurface,
                borderRadius: '4px',
                overflow: 'hidden',
              }}>
                <div style={{
                  width: `${stats.totalIssues ? (item.value / stats.totalIssues * 100) : 0}%`,
                  height: '100%',
                  background: item.color,
                  borderRadius: '4px',
                }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Issues */}
      <div style={components.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{
            fontSize: typography.cardHeading,
            fontWeight: typography.semiBold,
            color: colors.mainDark,
          }}>
            Recent Issues
          </h2>
          <a 
            href="/admin/issues"
            style={{
              fontSize: typography.bodyText,
              color: colors.primaryGreen,
              textDecoration: 'none',
              fontWeight: typography.medium,
            }}
          >
            View all ?
          </a>
        </div>

        {recentIssues.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px', color: colors.mutedSecondary }}>
            No issues yet
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: `2px solid ${colors.subtleBorder}` }}>
                  <th style={{ padding: spacing.md, textAlign: 'left', fontSize: typography.label, fontWeight: typography.semiBold, color: colors.mutedSecondary, textTransform: 'uppercase' }}>ID</th>
                  <th style={{ padding: spacing.md, textAlign: 'left', fontSize: typography.label, fontWeight: typography.semiBold, color: colors.mutedSecondary, textTransform: 'uppercase' }}>Title</th>
                  <th style={{ padding: spacing.md, textAlign: 'left', fontSize: typography.label, fontWeight: typography.semiBold, color: colors.mutedSecondary, textTransform: 'uppercase' }}>Reporter</th>
                  <th style={{ padding: spacing.md, textAlign: 'left', fontSize: typography.label, fontWeight: typography.semiBold, color: colors.mutedSecondary, textTransform: 'uppercase' }}>Priority</th>
                  <th style={{ padding: spacing.md, textAlign: 'left', fontSize: typography.label, fontWeight: typography.semiBold, color: colors.mutedSecondary, textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: spacing.md, textAlign: 'left', fontSize: typography.label, fontWeight: typography.semiBold, color: colors.mutedSecondary, textTransform: 'uppercase' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentIssues.map((issue) => (
                  <tr key={issue.id} style={{ borderBottom: `1px solid ${colors.subtleBorder}` }}>
                    <td style={{ padding: spacing.md }}>
                      <span style={{ fontSize: typography.metadata, fontWeight: typography.medium, color: colors.mutedSecondary }}>
                        FT-{issue.id}
                      </span>
                    </td>
                    <td style={{ padding: spacing.md }}>
                      <a href={`/reports/${issue.id}`} style={{
                        fontSize: typography.bodyText,
                        fontWeight: typography.medium,
                        color: colors.primaryGreen,
                        textDecoration: 'none',
                      }}>
                        {issue.title}
                      </a>
                    </td>
                    <td style={{ padding: spacing.md }}>
                      <span style={{ fontSize: typography.bodyText, color: colors.mainDark }}>
                        {issue.creator?.fullName || issue.creator?.email || 'Unknown'}
                      </span>
                    </td>
                    <td style={{ padding: spacing.md }}>
                      {issue.priority === 'high' ? (
                        <span style={{
                          padding: '4px 10px',
                          background: colors.priorityBackground,
                          color: colors.priorityText,
                          borderRadius: borderRadius.pill,
                          fontSize: typography.supporting,
                          fontWeight: typography.semiBold,
                        }}>
                          High
                        </span>
                      ) : (
                        <span style={{ fontSize: typography.bodyText, color: colors.mutedSecondary, textTransform: 'capitalize' }}>
                          {issue.priority}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: spacing.md }}>
                      <span style={{
                        padding: '4px 10px',
                        background: `${getStatusColor(issue.status)}15`,
                        color: getStatusColor(issue.status),
                        borderRadius: borderRadius.pill,
                        fontSize: typography.supporting,
                        fontWeight: typography.semiBold,
                      }}>
                        {formatStatusForDisplay(issue.status)}
                      </span>
                    </td>
                    <td style={{ padding: spacing.md }}>
                      <span style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
                        {new Date(issue.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
