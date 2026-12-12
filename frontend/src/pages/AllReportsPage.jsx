import React, { useState, useEffect } from 'react';
import { FileText, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';
import { getStatusColor, formatStatusForDisplay } from '../utils/statusHelpers';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';

export default function AllReportsPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/reports');
      setReports(response.data.reports || []);
    } catch (err) {
      console.error('[AllReports] Error loading reports:', err);
      setError('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const filteredReports = reports.filter(report => {
    const matchesSearch = report.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || report.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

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
          Issues
        </h1>
        <p style={{
          fontSize: typography.metadata,
          color: colors.mutedSecondary,
        }}>
          Track and manage field issues
        </p>
      </div>

      {/* Filters and Search */}
      <div style={{
        display: 'flex',
        gap: spacing.md,
        marginBottom: '24px',
      }}>
        {/* Search Input */}
        <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
          <Search 
            size={16} 
            strokeWidth={2}
            style={{ 
              position: 'absolute', 
              left: '14px', 
              top: '50%', 
              transform: 'translateY(-50%)', 
              color: colors.mutedSecondary 
            }} 
          />
          <input
            type="text"
            placeholder="Search issues..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              height: '42px',
              padding: '0 14px 0 42px',
              border: `1px solid ${colors.activityAmber}`,
              borderRadius: borderRadius.sm,
              fontSize: typography.bodyText,
              fontFamily: typography.fontFamily,
              background: colors.white,
              color: colors.mainDark,
            }}
          />
        </div>

        {/* Status Filter */}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{
            height: '42px',
            padding: '0 14px',
            border: `1px solid ${colors.activityAmber}`,
            borderRadius: borderRadius.sm,
            fontSize: typography.bodyText,
            fontFamily: typography.fontFamily,
            background: colors.white,
            color: colors.mainDark,
            cursor: 'pointer',
          }}
        >
          <option value="all">All statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Open</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading && (
        <div style={{
          ...components.card,
          textAlign: 'center',
          padding: '48px',
          color: colors.mutedSecondary,
        }}>
          Loading issues...
        </div>
      )}

      {error && (
        <div style={{
          ...components.card,
          textAlign: 'center',
          padding: '48px',
          color: colors.priorityText,
        }}>
          {error}
        </div>
      )}

      {!loading && !error && filteredReports.length === 0 && (
        <div style={{
          ...components.card,
          textAlign: 'center',
          padding: '48px',
        }}>
          <FileText size={48} strokeWidth={1.5} style={{ margin: '0 auto 16px', color: colors.subtleBorder }} />
          <h2 style={{
            fontSize: typography.cardHeading,
            fontWeight: typography.semiBold,
            color: colors.mainDark,
            marginBottom: '8px',
          }}>
            {searchTerm ? 'No matching issues' : 'No issues yet'}
          </h2>
          <p style={{
            fontSize: typography.metadata,
            color: colors.mutedSecondary,
          }}>
            {searchTerm ? 'Try a different search term' : 'Issues from all users will appear here'}
          </p>
        </div>
      )}

      {!loading && !error && filteredReports.length > 0 && (
        <div style={components.card}>
          {/* Issues Table/List */}
          <div>
            {filteredReports.map((report, index) => (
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
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = colors.metadataSurface}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
                    <div style={{
                      fontSize: typography.bodyText,
                      fontWeight: typography.semiBold,
                      color: colors.mainDark,
                    }}>
                      {report.title}
                    </div>
                    {report.category && <CategoryBadge category={report.category} size="small" />}
                  </div>
                  <div style={{
                    fontSize: typography.metadata,
                    color: colors.mutedSecondary,
                  }}>
                    FT-{report.id} � {report.creator?.fullName || report.creator?.email || 'Unknown'} � 
                    {' '}{new Date(report.createdAt).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
                  {/* Priority Badge */}
                  {report.priority === 'high' && (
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
                  )}

                  {/* Status Badge */}
                  <div style={{
                    padding: '6px 12px',
                    background: `${getStatusColor(report.status)}15`,
                    color: getStatusColor(report.status),
                    borderRadius: borderRadius.pill,
                    fontSize: typography.label,
                    fontWeight: typography.semiBold,
                    minWidth: '80px',
                    textAlign: 'center',
                  }}>
                    {formatStatusForDisplay(report.status)}
                  </div>

                  {/* Sync Status Badge */}
                  <SyncStatusBadge 
                    syncStatus={report.syncStatus || 'synced'} 
                    showRetryButton={report.syncStatus === 'failed'}
                  />
                </div>
              </Link>
            ))}
          </div>

          {/* Results Count */}
          <div style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: `1px solid ${colors.activityAmber}`,
            fontSize: typography.metadata,
            color: colors.mutedSecondary,
            textAlign: 'center',
          }}>
            Showing {filteredReports.length} of {reports.length} issues
          </div>
        </div>
      )}
    </Layout>
  );
}
