import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Search, FileText } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { CategoryBadge } from '../../components/CategoryBadge';
import { getCategoryOptions } from '../../utils/categoryHelpers';
import { getStatusColor, getStatusBackgroundColor, formatStatusForDisplay } from '../../utils/statusHelpers';
import { colors, typography, components, borderRadius } from '../../theme/designSystem';

export default function AdminReportsPage() {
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

  const categoryOptions = getCategoryOptions();

  return (
    <AdminLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: typography.bold, color: colors.mainDark, marginBottom: '6px' }}>
            All Field Reports
          </h1>
          <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
            System-wide visibility across all submitted, assigned, in-progress, and resolved field reports
          </p>
        </div>
        <button onClick={loadReports} style={{ padding: '9px 16px', background: colors.white, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, fontSize: '12px', fontWeight: typography.semiBold, cursor: 'pointer' }}>
          Refresh
        </button>
      </div>

      <div style={{ ...components.card, marginBottom: '20px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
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

        <select value={status} onChange={(e) => { setStatus(e.target.value); setOffset(0); }} style={{ height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: colors.white, fontSize: '12px' }}>
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>

        <select value={category} onChange={(e) => { setCategory(e.target.value); setOffset(0); }} style={{ height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: colors.white, fontSize: '12px' }}>
          <option value="all">All Categories</option>
          {categoryOptions.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>

        <select value={priority} onChange={(e) => { setPriority(e.target.value); setOffset(0); }} style={{ height: '40px', padding: '0 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm, background: colors.white, fontSize: '12px' }}>
          <option value="all">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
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
        <div style={{ background: colors.white, borderRadius: '16px', border: `1px solid ${colors.subtleBorder}`, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '860px' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${colors.subtleBorder}`, background: colors.metadataSurface }}>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Title</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Category</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Reporter</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Assigned To</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Priority</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Status</th>
                <th style={{ padding: '14px 16px', fontSize: '11px', textTransform: 'uppercase', color: colors.mutedSecondary }}>Created</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id} style={{ borderBottom: `1px solid ${colors.subtleBorder}` }}>
                  <td style={{ padding: '14px 16px' }}>
                    <Link to={`/reports/${r.id}`} style={{ fontWeight: typography.semiBold, color: colors.primaryGreen, textDecoration: 'none', fontSize: '13px' }}>
                      {r.title}
                    </Link>
                    {r.location?.address && (
                      <div style={{ fontSize: '11px', color: colors.mutedSecondary }}>{r.location.address}</div>
                    )}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    {r.category && <CategoryBadge category={r.category} />}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', color: colors.mainDark }}>
                    {r.creator?.fullName || r.creator?.email || 'Unknown'}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', color: colors.mutedSecondary }}>
                    {r.assignedUser?.fullName || r.assignedUser?.email || 'Unassigned'}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', textTransform: 'capitalize' }}>
                    {r.priority}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ padding: '4px 10px', borderRadius: borderRadius.pill, fontSize: '11px', fontWeight: typography.semiBold, background: getStatusBackgroundColor(r.status), color: getStatusColor(r.status) }}>
                      {formatStatusForDisplay(r.status)}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', color: colors.mutedSecondary }}>
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderTop: `1px solid ${colors.subtleBorder}`, fontSize: '12px', color: colors.mutedSecondary }}>
            <span>Showing {reports.length} of {pagination.total} report(s)</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 20))} style={{ padding: '6px 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: '8px', background: colors.white, cursor: offset === 0 ? 'not-allowed' : 'pointer' }}>
                Previous
              </button>
              <button disabled={!pagination.hasMore} onClick={() => setOffset(offset + 20)} style={{ padding: '6px 12px', border: `1px solid ${colors.subtleBorder}`, borderRadius: '8px', background: colors.white, cursor: !pagination.hasMore ? 'not-allowed' : 'pointer' }}>
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
