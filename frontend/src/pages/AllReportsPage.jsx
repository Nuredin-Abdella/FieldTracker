import React, { useState, useEffect } from 'react';
import { FileText, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { reportAPI } from '../services/api';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';
import { getStatusColor, getStatusBackgroundColor, formatStatusForDisplay } from '../utils/statusHelpers';
import { getCategoryOptions } from '../utils/categoryHelpers';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';

export default function AllReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await reportAPI.getReports({ limit: 100 });
      const fetched = response.data?.data?.reports || response.data?.reports || [];
      setReports(fetched);
    } catch (err) {
      console.error('[AllReports] Error loading reports:', err);
      setError(err.response?.data?.error?.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const filteredReports = reports.filter((report) => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      report.title?.toLowerCase().includes(searchLower) ||
      report.description?.toLowerCase().includes(searchLower) ||
      report.location?.address?.toLowerCase().includes(searchLower);
    const locationLower = filterLocation.trim().toLowerCase();
    const matchesLocation =
      !locationLower ||
      (report.location?.address || '').toLowerCase().includes(locationLower);
    const matchesStatus = filterStatus === 'all' || report.status === filterStatus;
    const matchesCategory = filterCategory === 'all' || report.category === filterCategory;
    const matchesPriority = filterPriority === 'all' || report.priority === filterPriority;
    return matchesSearch && matchesLocation && matchesStatus && matchesCategory && matchesPriority;
  });

  const categoryOptions = getCategoryOptions();

  return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <div>
          <h1
            style={{
              fontSize: typography.pageTitle,
              fontWeight: typography.bold,
              color: colors.mainDark,
              marginBottom: '8px'
            }}
          >
            All Field Reports
          </h1>
          <p style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
            Review, filter, and manage submitted infrastructure reports
          </p>
        </div>
        <button
          onClick={loadReports}
          style={{
            padding: '8px 16px',
            background: colors.white,
            border: `1px solid ${colors.subtleBorder}`,
            borderRadius: borderRadius.sm,
            fontSize: typography.metadata,
            fontWeight: typography.semiBold,
            cursor: 'pointer'
          }}
        >
          Refresh
        </button>
      </div>

      {/* Filters and Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.md, marginBottom: '24px' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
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
            placeholder="Search by title, description, or address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              height: '42px',
              padding: '0 14px 0 42px',
              border: `1px solid ${colors.subtleBorder}`,
              borderRadius: borderRadius.sm,
              fontSize: typography.bodyText,
              fontFamily: typography.fontFamily,
              background: colors.white,
              color: colors.mainDark
            }}
          />
        </div>

        <input
          type="text"
          placeholder="Filter by location..."
          aria-label="Filter by location"
          value={filterLocation}
          onChange={(e) => setFilterLocation(e.target.value)}
          style={{
            height: '42px',
            padding: '0 12px',
            border: `1px solid ${colors.subtleBorder}`,
            borderRadius: borderRadius.sm,
            background: colors.white,
            fontSize: typography.metadata,
            minWidth: '160px'
          }}
        />

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          aria-label="Filter by status"
          style={{
            height: '42px',
            padding: '0 12px',
            border: `1px solid ${colors.subtleBorder}`,
            borderRadius: borderRadius.sm,
            background: colors.white,
            fontSize: typography.metadata
          }}
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          aria-label="Filter by category"
          style={{
            height: '42px',
            padding: '0 12px',
            border: `1px solid ${colors.subtleBorder}`,
            borderRadius: borderRadius.sm,
            background: colors.white,
            fontSize: typography.metadata
          }}
        >
          <option value="all">All Categories</option>
          {categoryOptions.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>

        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          aria-label="Filter by priority"
          style={{
            height: '42px',
            padding: '0 12px',
            border: `1px solid ${colors.subtleBorder}`,
            borderRadius: borderRadius.sm,
            background: colors.white,
            fontSize: typography.metadata
          }}
        >
          <option value="all">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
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
      ) : filteredReports.length === 0 ? (
        <div style={{ ...components.card, textAlign: 'center', padding: '48px' }}>
          <FileText size={48} color={colors.mutedSecondary} style={{ margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: typography.cardHeading, color: colors.mainDark, marginBottom: '8px' }}>
            No matching reports
          </h3>
          <p style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
            Try adjusting your search or filter criteria.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredReports.map((report) => (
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
                  By {report.creator?.fullName || report.creator?.email || 'Field Worker'} •{' '}
                  {new Date(report.createdAt).toLocaleString()}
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

                <SyncStatusBadge syncStatus={report.pendingSync ? 'queued' : 'synchronized'} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
