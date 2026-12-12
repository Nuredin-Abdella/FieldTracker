import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { Users, FileText, Activity, TrendingUp, AlertTriangle, CheckCircle, Clock, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';
import { getStatusColor, formatStatusForDisplay } from '../utils/statusHelpers';

export default function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalReports: 0,
    draft: 0,
    submitted: 0,
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
    highPriority: 0,
    mediumPriority: 0,
    lowPriority: 0
  });
  const [recentReports, setRecentReports] = useState([]);

  useEffect(() => {
    if (user?.role !== 'coordinator') {
      navigate('/dashboard');
      return;
    }

    loadAdminData();
  }, [user, navigate]);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      const reportsResponse = await api.get('/reports');
      const allReports = reportsResponse.data.reports || [];

      const stats = {
        totalReports: allReports.length,
        draft: allReports.filter(r => r.status === 'draft').length,
        submitted: allReports.filter(r => r.status === 'submitted').length,
        assigned: allReports.filter(r => r.status === 'assigned').length,
        inProgress: allReports.filter(r => r.status === 'in_progress').length,
        resolved: allReports.filter(r => r.status === 'resolved').length,
        rejected: allReports.filter(r => r.status === 'rejected').length,
        highPriority: allReports.filter(r => r.priority === 'high').length,
        mediumPriority: allReports.filter(r => r.priority === 'medium').length,
        lowPriority: allReports.filter(r => r.priority === 'low').length,
      };

      setStats(stats);

      const sortedReports = [...allReports].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      );
      setRecentReports(sortedReports.slice(0, 10));

    } catch (err) {
      console.error('[Admin] Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'coordinator') {
    return null;
  }

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading admin dashboard...
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Page Title */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{
          fontSize: typography.pageTitle,
          fontWeight: typography.bold,
          color: colors.mainDark,
          marginBottom: '8px',
        }}>
          Admin Dashboard
        </h1>
        <p style={{
          fontSize: typography.metadata,
          color: colors.mutedSecondary,
        }}>
          System overview and management
        </p>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: spacing.lg,
        marginBottom: '32px',
      }}>
        <div style={{ ...components.card, padding: '18px' }}>
          <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '8px', letterSpacing: '0.5px' }}>TOTAL</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark }}>{stats.totalReports}</div>
        </div>
        
        <div style={{ ...components.card, padding: '18px' }}>
          <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '8px', letterSpacing: '0.5px' }}>DRAFT</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark }}>{stats.draft}</div>
        </div>

        <div style={{ ...components.card, padding: '18px' }}>
          <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '8px', letterSpacing: '0.5px' }}>OPEN</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.activityBlue }}>{stats.submitted}</div>
        </div>

        <div style={{ ...components.card, padding: '18px' }}>
          <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '8px', letterSpacing: '0.5px' }}>ASSIGNED</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark }}>{stats.assigned}</div>
        </div>

        <div style={{ ...components.card, padding: '18px' }}>
          <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '8px', letterSpacing: '0.5px' }}>IN PROGRESS</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.activityAmber }}>{stats.inProgress}</div>
        </div>

        <div style={{ ...components.card, padding: '18px' }}>
          <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '8px', letterSpacing: '0.5px' }}>RESOLVED</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.primaryGreen }}>{stats.resolved}</div>
        </div>

        <div style={{ ...components.card, padding: '18px' }}>
          <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '8px', letterSpacing: '0.5px' }}>REJECTED</div>
          <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.priorityText }}>{stats.rejected}</div>
        </div>
      </div>

      {/* Priority Breakdown */}
      <div style={{ ...components.card, marginBottom: '32px' }}>
        <h2 style={{
          fontSize: typography.cardHeading,
          fontWeight: typography.semiBold,
          color: colors.mainDark,
          marginBottom: '20px',
        }}>
          Priority breakdown
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: spacing.lg }}>
          <div style={{
            padding: spacing.lg,
            background: colors.priorityBackground,
            borderRadius: borderRadius.sm,
            border: '1px solid ${colors.priorityText}30',
          }}>
            <div style={{ fontSize: typography.metadata, color: colors.priorityText, fontWeight: typography.semiBold, marginBottom: '8px' }}>High Priority</div>
            <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.priorityText }}>{stats.highPriority}</div>
          </div>
          <div style={{
            padding: spacing.lg,
            background: '#FEF3C7',
            borderRadius: borderRadius.sm,
            border: '1px solid #FDE68A',
          }}>
            <div style={{ fontSize: typography.metadata, color: '#92400E', fontWeight: typography.semiBold, marginBottom: '8px' }}>Medium Priority</div>
            <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.activityAmber }}>{stats.mediumPriority}</div>
          </div>
          <div style={{
            padding: spacing.lg,
            background: '#D1FAE5',
            borderRadius: borderRadius.sm,
            border: '1px solid #A7F3D0',
          }}>
            <div style={{ fontSize: typography.metadata, color: '#065F46', fontWeight: typography.semiBold, marginBottom: '8px' }}>Low Priority</div>
            <div style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.primaryGreen }}>{stats.lowPriority}</div>
          </div>
        </div>
      </div>

      {/* Recent Reports */}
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
          <div style={{ textAlign: 'center', padding: '48px', color: colors.mutedSecondary }}>
            <FileText size={48} strokeWidth={1.5} style={{ margin: '0 auto 16px', color: colors.subtleBorder }} />
            <p>No reports yet</p>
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
                    {report.creator?.fullName || report.creator?.email || 'Unknown'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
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

                  <div style={{
                    padding: '4px 10px',
                    background: `${getStatusColor(report.status)}15`,
                    color: getStatusColor(report.status),
                    borderRadius: borderRadius.pill,
                    fontSize: typography.supporting,
                    fontWeight: typography.semiBold,
                  }}>
                    {formatStatusForDisplay(report.status)}
                  </div>

                  <div style={{
                    fontSize: typography.supporting,
                    color: colors.mutedSecondary,
                  }}>
                    {new Date(report.createdAt).toLocaleDateString()}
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
