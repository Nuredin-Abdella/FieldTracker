import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit3, AlertCircle, CheckCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { AdminLayout } from '../components/admin/AdminLayout';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';
import { ActivityTimeline } from '../components/ActivityTimeline';
import { useAuth } from '../hooks/useAuth';
import OfflineContext from '../context/OfflineContext';
import { reportAPI, authAPI } from '../services/api';
import FrontendSyncService from '../services/FrontendSyncService';
import {
  formatStatusForDisplay,
  getStatusColor,
  getStatusBackgroundColor,
  getAllowedTransitions,
  requiresTransitionReason
} from '../utils/statusHelpers';
import { formatCategoryForDisplay } from '../utils/categoryHelpers';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';

export default function ReportDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const offlineContext = useContext(OfflineContext);
  const persistenceLayer = offlineContext?.persistenceLayer;
  const isOnline = offlineContext?.isOnline !== false;

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [error, setError] = useState(null);

  const [selectedNextStatus, setSelectedNextStatus] = useState('');
  const [statusNotes, setStatusNotes] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [coordinators, setCoordinators] = useState([]);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [statusSuccess, setStatusSuccess] = useState('');

  const isAdmin = user?.role === 'admin';
  const isCoordinator = user?.role === 'coordinator' || user?.role === 'admin';
  const PageShell = isAdmin ? AdminLayout : Layout;

  useEffect(() => {
    loadReport();
    loadActivities();
    if (isCoordinator && isOnline) {
      loadAssignableUsers();
    }
  }, [id, isCoordinator, isOnline]);

  const loadAssignableUsers = async () => {
    try {
      const response = await authAPI.getUsers();
      const users = response.data?.data || [];
      setCoordinators(users.filter((u) => u.role === 'field_worker' || u.role === 'coordinator'));
    } catch {
      // Non-fatal if user list cannot load
    }
  };

  const loadReport = async () => {
    try {
      setLoading(true);
      setError(null);

      let localReport = null;
      if (persistenceLayer?.reports) {
        localReport = await persistenceLayer.reports.readReport(id);
      }

      try {
        const response = await reportAPI.getReport(id);
        const serverReport = response.data?.data || response.data?.report;
        if (serverReport) {
          const syncStatus =
            localReport && ['queued', 'synchronizing', 'pending_retry', 'failed', 'conflict'].includes(localReport.syncStatus)
              ? localReport.syncStatus
              : 'synchronized';
          const merged = {
            ...serverReport,
            syncStatus,
            conflictDetails: localReport?.conflictDetails || null
          };
          setReport(merged);
          const transitions = getAllowedTransitions(merged.status, user?.role);
          setSelectedNextStatus(transitions[0] || '');
          return;
        }
      } catch (apiErr) {
        if (!localReport && isOnline) {
          throw apiErr;
        }
      }

      if (localReport) {
        setReport(localReport);
        const transitions = getAllowedTransitions(localReport.status, user?.role);
        setSelectedNextStatus(transitions[0] || '');
      } else {
        setError('Report not found');
      }
    } catch (err) {
      console.error('Error loading report:', err);
      setError(err.response?.data?.error?.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const loadActivities = async () => {
    setActivitiesLoading(true);
    try {
      const response = await reportAPI.getReportActivity(id, { limit: 50 });
      setActivities(response.data?.data || []);
    } catch (err) {
      if (isOnline) {
        console.error('Error loading activities:', err);
      }
      setActivities([]);
    } finally {
      setActivitiesLoading(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedNextStatus) return;

    setStatusError('');
    setStatusSuccess('');

    if (requiresTransitionReason(report.status, selectedNextStatus) && !statusNotes.trim()) {
      setStatusError('Please provide a reason for this status change.');
      return;
    }

    setStatusUpdating(true);
    try {
      const payload = {
        status: selectedNextStatus,
        notes: statusNotes.trim() || undefined,
        assignedTo: selectedNextStatus === 'assigned' && assignedTo ? assignedTo : undefined
      };
      if (!isOnline && offlineContext?.updateReport && !isAdmin) {
        await offlineContext.updateReport(report.id, payload);
        setReport((prev) => ({ ...prev, ...payload, syncStatus: 'queued' }));
        setStatusNotes('');
        setAssignedTo('');
        setStatusSuccess(
          `Status updated to ${formatStatusForDisplay(selectedNextStatus)} (queued for sync)`
        );
        const nextAllowed = getAllowedTransitions(selectedNextStatus, user?.role);
        setSelectedNextStatus(nextAllowed[0] || '');
        return;
      }

      const response = await reportAPI.updateReportStatus(report.id, payload);
      const updated = response.data?.data;
      setReport((prev) => ({ ...prev, ...updated, syncStatus: 'synchronized' }));
      setStatusNotes('');
      setAssignedTo('');
      setStatusSuccess(`Status updated to ${formatStatusForDisplay(updated.status)}`);
      const nextAllowed = getAllowedTransitions(updated.status, user?.role);
      setSelectedNextStatus(nextAllowed[0] || '');
      await loadActivities();
    } catch (err) {
      setStatusError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          'Failed to update status'
      );
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleResolveConflict = async (strategy) => {
    try {
      setStatusUpdating(true);
      const resolved = await FrontendSyncService.resolveConflict(
        report.id,
        strategy,
        report.conflictDetails?.clientData
      );
      setReport({ ...resolved, syncStatus: 'synchronized', conflictDetails: null });
      await loadActivities();
    } catch (err) {
      setStatusError(err.response?.data?.error?.message || 'Failed to resolve conflict');
    } finally {
      setStatusUpdating(false);
    }
  };

  if (loading) {
    return (
      <PageShell>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading report details...
        </div>
      </PageShell>
    );
  }

  if (error || !report) {
    return (
      <PageShell>
        <div style={{ ...components.card, padding: '48px', textAlign: 'center', color: colors.priorityText }}>
          {error || 'Report not found'}
        </div>
      </PageShell>
    );
  }

  const allowedTransitions = getAllowedTransitions(report.status, user?.role);
  const canEdit = isCoordinator || (report.creatorId === user?.id && report.status === 'draft');
  const canSubmitOrTransition =
    (isOnline || (!isAdmin && Boolean(offlineContext?.updateReport))) &&
    allowedTransitions.length > 0 &&
    (isCoordinator || report.creatorId === user?.id);

  return (
    <PageShell>
      <div style={{ marginBottom: '16px' }}>
        <Link
          to={isAdmin ? '/admin/reports' : isCoordinator ? '/reports/all' : '/reports/my'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: colors.primaryGreen,
            textDecoration: 'none',
            fontSize: typography.metadata,
            fontWeight: typography.medium
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Reports</span>
        </Link>
      </div>

      {/* Issue Title and Actions */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px'
        }}
      >
        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
          <h1 className="responsive-page-title" style={{ margin: '0 0 6px 0' }}>
            {report.title}
          </h1>
          <div style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
            FT-{report.id?.slice(0, 8)} • Reported {new Date(report.createdAt).toLocaleString()}
          </div>

          <div style={{ display: 'flex', gap: spacing.md, marginTop: spacing.md, flexWrap: 'wrap' }}>
            {report.category && <CategoryBadge category={report.category} />}
            <SyncStatusBadge syncStatus={report.syncStatus || 'synchronized'} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {report.priority && (
            <div
              style={{
                padding: '6px 12px',
                background: ['high', 'critical'].includes(report.priority)
                  ? colors.priorityBackground
                  : colors.metadataSurface,
                color: ['high', 'critical'].includes(report.priority)
                  ? colors.priorityText
                  : colors.mainDark,
                borderRadius: borderRadius.pill,
                fontSize: typography.label,
                fontWeight: typography.semiBold,
                textTransform: 'capitalize'
              }}
            >
              {report.priority} priority
            </div>
          )}

          {canEdit && (
            <Link
              to={`/reports/${report.id}/edit`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                background: colors.white,
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
                color: colors.mainDark,
                textDecoration: 'none',
                fontSize: typography.metadata,
                fontWeight: typography.semiBold
              }}
            >
              <Edit3 size={14} />
              <span>Edit</span>
            </Link>
          )}
        </div>
      </div>

      {/* Conflict Resolution Banner */}
      {report.syncStatus === 'conflict' && report.conflictDetails && (
        <div
          style={{
            ...components.card,
            background: '#FEF3C7',
            border: `1px solid ${colors.activityAmber}`,
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#92400E', fontWeight: typography.bold }}>
            <AlertCircle size={18} />
            <span>Synchronization Conflict Detected</span>
          </div>
          <p style={{ fontSize: typography.metadata, color: '#92400E', marginBottom: '12px' }}>
            Server version ({report.conflictDetails.serverVersion}) is newer than your local version ({report.conflictDetails.clientVersion}). Choose which version to keep:
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => handleResolveConflict('local_wins')}
              disabled={statusUpdating}
              style={{
                padding: '8px 14px',
                background: colors.primaryGreen,
                color: colors.white,
                border: 'none',
                borderRadius: borderRadius.sm,
                cursor: 'pointer',
                fontWeight: typography.semiBold
              }}
            >
              Keep My Local Changes
            </button>
            <button
              onClick={() => handleResolveConflict('server_wins')}
              disabled={statusUpdating}
              style={{
                padding: '8px 14px',
                background: colors.white,
                color: colors.mainDark,
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
                cursor: 'pointer',
                fontWeight: typography.semiBold
              }}
            >
              Use Server Version
            </button>
          </div>
        </div>
      )}

      {/* Main Content Row */}
      <div className="details-grid">
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Issue Overview Card */}
          <div style={components.card}>
            {report.status && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div
                  style={{
                    padding: '6px 14px',
                    background: getStatusBackgroundColor(report.status),
                    color: getStatusColor(report.status),
                    borderRadius: borderRadius.pill,
                    fontSize: typography.label,
                    fontWeight: typography.semiBold
                  }}
                >
                  {formatStatusForDisplay(report.status)}
                </div>
              </div>
            )}

            <p style={{ fontSize: typography.bodyText, color: colors.mainDark, lineHeight: '1.6', marginBottom: '16px' }}>
              {report.description || 'No description provided.'}
            </p>

            {report.resolutionNotes && (
              <div
                style={{
                  padding: spacing.md,
                  background: colors.metadataSurface,
                  borderRadius: borderRadius.sm,
                  marginBottom: '16px',
                  fontSize: typography.metadata,
                  color: colors.mainDark,
                  whiteSpace: 'pre-line'
                }}
              >
                <strong>Resolution / Workflow Notes:</strong>
                <div style={{ marginTop: '4px' }}>{report.resolutionNotes}</div>
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
                gap: spacing.md
              }}
            >
              <div style={components.metadataTile}>
                <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '6px' }}>
                  LOCATION
                </div>
                <div style={{ fontSize: typography.label, fontWeight: typography.medium, color: colors.mainDark }}>
                  {report.location?.address ||
                    (report.location?.lat != null && report.location?.lng != null
                      ? `${report.location.lat}, ${report.location.lng}`
                      : 'Not specified')}
                </div>
              </div>

              <div style={components.metadataTile}>
                <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '6px' }}>
                  REPORTED BY
                </div>
                <div style={{ fontSize: typography.label, fontWeight: typography.medium, color: colors.mainDark }}>
                  {report.creator?.fullName || report.creator?.email || 'Field Worker'}
                </div>
              </div>

              {report.assignedUser && (
                <div style={components.metadataTile}>
                  <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '6px' }}>
                    ASSIGNED TO
                  </div>
                  <div style={{ fontSize: typography.label, fontWeight: typography.medium, color: colors.mainDark }}>
                    {report.assignedUser.fullName}
                  </div>
                </div>
              )}

              {report.category && (
                <div style={components.metadataTile}>
                  <div style={{ fontSize: typography.tiny, fontWeight: typography.semiBold, color: colors.mutedSecondary, marginBottom: '6px' }}>
                    CATEGORY
                  </div>
                  <div style={{ fontSize: typography.label, fontWeight: typography.medium, color: colors.mainDark }}>
                    {formatCategoryForDisplay(report.category)}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Workflow Status Controls */}
          {canSubmitOrTransition && (
            <div style={components.card}>
              <h3 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '12px' }}>
                {isCoordinator ? 'Workflow & Status Management' : 'Submit Draft Report'}
              </h3>

              {statusError && (
                <div style={{ padding: '10px 12px', background: colors.priorityBackground, color: colors.priorityText, borderRadius: borderRadius.sm, marginBottom: '12px', fontSize: typography.metadata }}>
                  {statusError}
                </div>
              )}

              {statusSuccess && (
                <div style={{ padding: '10px 12px', background: '#D1FAE5', color: colors.primaryGreen, borderRadius: borderRadius.sm, marginBottom: '12px', fontSize: typography.metadata, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={16} />
                  <span>{statusSuccess}</span>
                </div>
              )}

              <form onSubmit={handleStatusUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: typography.metadata, fontWeight: typography.semiBold, marginBottom: '6px' }}>
                    Next Status
                  </label>
                  <select
                    value={selectedNextStatus}
                    onChange={(e) => setSelectedNextStatus(e.target.value)}
                    style={{
                      width: '100%',
                      height: '40px',
                      padding: '0 12px',
                      border: `1px solid ${colors.subtleBorder}`,
                      borderRadius: borderRadius.sm,
                      background: colors.white
                    }}
                  >
                    {allowedTransitions.map((st) => (
                      <option key={st} value={st}>
                        {formatStatusForDisplay(st)}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedNextStatus === 'assigned' && coordinators.length > 0 && (
                  <div>
                    <label style={{ display: 'block', fontSize: typography.metadata, fontWeight: typography.semiBold, marginBottom: '6px' }}>
                      Assign to Field Worker / Coordinator (Optional)
                    </label>
                    <select
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                      style={{
                        width: '100%',
                        height: '40px',
                        padding: '0 12px',
                        border: `1px solid ${colors.subtleBorder}`,
                        borderRadius: borderRadius.sm,
                        background: colors.white
                      }}
                    >
                      <option value="">Assign to self</option>
                      {coordinators.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.fullName} ({c.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: typography.metadata, fontWeight: typography.semiBold, marginBottom: '6px' }}>
                    Notes / Reason {requiresTransitionReason(report.status, selectedNextStatus) ? '*' : '(Optional)'}
                  </label>
                  <textarea
                    rows={3}
                    value={statusNotes}
                    onChange={(e) => setStatusNotes(e.target.value)}
                    placeholder={
                      requiresTransitionReason(report.status, selectedNextStatus)
                        ? 'Reason is required for rejection or reopening...'
                        : 'Add optional workflow or resolution notes...'
                    }
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: `1px solid ${colors.subtleBorder}`,
                      borderRadius: borderRadius.sm,
                      fontFamily: typography.fontFamily
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={statusUpdating}
                  style={{
                    alignSelf: 'flex-start',
                    padding: '10px 20px',
                    background: statusUpdating ? colors.mutedSecondary : colors.primaryGreen,
                    color: colors.white,
                    border: 'none',
                    borderRadius: borderRadius.sm,
                    fontWeight: typography.semiBold,
                    cursor: statusUpdating ? 'not-allowed' : 'pointer'
                  }}
                >
                  {statusUpdating
                    ? 'Updating...'
                    : `Change Status to ${formatStatusForDisplay(selectedNextStatus)}`}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Activity Timeline Section */}
        <div
          className="details-timeline-card"
          style={{
            ...components.card,
            minHeight: '300px',
            padding: '0'
          }}
        >
          <div style={{ padding: spacing.lg, borderBottom: `1px solid ${colors.subtleBorder}` }}>
            <h3 style={{ fontSize: typography.cardHeading, fontWeight: typography.semiBold, color: colors.mainDark }}>
              Activity History
            </h3>
          </div>

          <ActivityTimeline
            activities={activities}
            loading={activitiesLoading}
            onLoadMore={() => loadActivities()}
          />
        </div>
      </div>
    </PageShell>
  );
}
