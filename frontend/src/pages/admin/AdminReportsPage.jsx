import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Search, FileText } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useTranslation } from '../../hooks/useTranslation';
import { CategoryBadge } from '../../components/CategoryBadge';
import { getCategoryOptions } from '../../utils/categoryHelpers';
import { getStatusColor, getStatusBackgroundColor, formatStatusForDisplay } from '../../utils/statusHelpers';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';
import './AdminUsersPage.css';

export default function AdminReportsPage() {
  const { t, language } = useTranslation();
  const [reports, setReports] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, limit: 20, offset: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [priority, setPriority] = useState('all');
  const [offset, setOffset] = useState(0);

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminAPI.getReports({
        search: search.trim() || undefined,
        status,
        category,
        priority,
        limit: 20,
        offset
      });
      setReports(res.data?.data?.reports || []);
      setPagination(res.data?.data?.pagination || { total: 0, limit: 20, offset: 0 });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [search, status, category, priority, offset]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const categoryOptions = getCategoryOptions(language);

  return (
    <AdminLayout>
      <div className="responsive-page-header">
        <div>
          <h1 className="responsive-page-title" style={{ marginBottom: '6px' }}>
            {t('reports.allTitle')}
          </h1>
          <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
            {t('reports.allSubtitle')}
          </p>
        </div>
        <button onClick={loadReports} style={{ padding: '9px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}>
          {t('common.refresh')}
        </button>
      </div>

      <div className="responsive-filter-bar">
        <div className="responsive-filter-search">
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: colors.mutedSecondary }} />
          <input
            type="text"
            placeholder="Search reports by title, description, or address..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOffset(0);
            }}
            style={{ width: '100%', height: '40px', padding: '0 12px 0 38px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: '13px' }}
          />
        </div>

        <div className="responsive-filter-controls">
          <select value={status} onChange={(e) => { setStatus(e.target.value); setOffset(0); }} className="responsive-filter-control">
            <option value="all">{t('reports.allStatuses')}</option>
            <option value="draft">{t('status.draft')}</option>
            <option value="submitted">{t('status.submitted')}</option>
            <option value="assigned">{t('status.assigned')}</option>
            <option value="in_progress">{t('status.in_progress')}</option>
            <option value="resolved">{t('status.resolved')}</option>
            <option value="rejected">{t('status.rejected')}</option>
          </select>

          <select value={category} onChange={(e) => { setCategory(e.target.value); setOffset(0); }} className="responsive-filter-control">
            <option value="all">{t('reports.allCategories')}</option>
            {categoryOptions.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>

          <select value={priority} onChange={(e) => { setPriority(e.target.value); setOffset(0); }} className="responsive-filter-control">
            <option value="all">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: colors.priorityBackground, color: colors.priorityText, borderRadius: borderRadius.sm, marginBottom: '16px', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ ...components.card, padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>Loading reports...</div>
      ) : reports.length === 0 ? (
        <div style={{ ...components.card, padding: '48px', textAlign: 'center' }}>
          <FileText size={44} color={colors.mutedSecondary} style={{ margin: '0 auto 12px' }} />
          <p style={{ color: colors.mutedSecondary }}>No reports found for the selected filters.</p>
        </div>
      ) : (
        <div className="responsive-table-surface">
          <table className="responsive-data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Reporter</th>
                <th>Assigned To</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="table-card-primary">
                    <Link to={`/reports/${r.id}`} style={{ fontWeight: typography.semiBold, color: colors.primaryGreen, textDecoration: 'none', fontSize: '13px' }}>
                      {r.title}
                    </Link>
                    {r.location?.address && (
                      <div style={{ fontSize: '11px', color: colors.mutedSecondary, marginTop: '2px' }}>{r.location.address}</div>
                    )}
                  </td>
                  <td data-label="Category">
                    {r.category && <CategoryBadge category={r.category} />}
                  </td>
                  <td data-label="Reporter" style={{ fontSize: '12px', color: colors.mainDark }}>
                    {r.creator?.fullName || r.creator?.email || 'Unknown'}
                  </td>
                  <td data-label="Assigned To" style={{ fontSize: '12px', color: colors.mutedSecondary }}>
                    {r.assignedUser?.fullName || r.assignedUser?.email || 'Unassigned'}
                  </td>
                  <td data-label="Priority" style={{ fontSize: '12px', textTransform: 'capitalize' }}>
                    {r.priority}
                  </td>
                  <td data-label="Status">
                    <span style={{ padding: '4px 10px', borderRadius: borderRadius.pill, fontSize: '11px', fontWeight: typography.semiBold, background: getStatusBackgroundColor(r.status), color: getStatusColor(r.status) }}>
                      {formatStatusForDisplay(r.status)}
                    </span>
                  </td>
                  <td data-label="Created" style={{ fontSize: '12px', color: colors.mutedSecondary }}>
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="users-pagination" style={{ marginTop: '12px' }}>
            <span>Showing {reports.length} of {pagination.total} report(s)</span>
            <div className="users-pagination-controls">
              <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 20))} className="users-page-btn">
                Previous
              </button>
              <button disabled={!pagination.hasMore} onClick={() => setOffset(offset + 20)} className="users-page-btn">
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
