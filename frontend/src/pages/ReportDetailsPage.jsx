import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';
import { ActivityTimeline } from '../components/ActivityTimeline';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';
import api from '../services/api';

export default function ReportDetailsPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadReport();
    loadActivities();
  }, [id]);

  const loadReport = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/reports/${id}`);
      setReport(response.data.data || response.data.report);
    } catch (err) {
      console.error('Error loading report:', err);
      setError('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const loadActivities = async () => {
    setActivitiesLoading(true);
    try {
      const response = await api.get(`/reports/${id}/activity?limit=50`);
      setActivities(response.data.data || []);
    } catch (err) {
      console.error('Error loading activities:', err);
      setActivities([]);
    } finally {
      setActivitiesLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading report details...
        </div>
      </Layout>
    );
  }

  if (error || !report) {
    return (
      <Layout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.priorityText }}>
          {error || 'Report not found'}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Issue Title and Actions */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '16px',
      }}>
        {/* Left: Title and ID */}
        <div>
          <h1 style={{
            fontSize: typography.pageTitle,
            fontWeight: typography.bold,
            color: colors.mainDark,
            margin: 0,
            marginBottom: '6px',
          }}>
            {report.title}
          </h1>
          <div style={{
            fontSize: typography.metadata,
            color: colors.mutedSecondary,
          }}>
            FT-{report.id} • Reported {new Date(report.createdAt).toLocaleDateString('en-US', { 
              month: 'long', 
              day: 'numeric' 
            })} at {new Date(report.createdAt).toLocaleTimeString('en-US', { 
              hour: 'numeric', 
              minute: '2-digit' 
            })}
          </div>
          
          {/* Category and Sync Status Badges */}
          <div style={{ display: 'flex', gap: spacing.md, marginTop: spacing.md }}>
            {report.category && <CategoryBadge category={report.category} />}
            <SyncStatusBadge syncStatus={report.syncStatus || 'synced'} />
          </div>
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {/* Priority Badge */}
          {report.priority && (
            <div style={{
              padding: '6px 12px',
              background: report.priority === 'high' ? colors.priorityBackground : colors.metadataSurface,
              color: report.priority === 'high' ? colors.priorityText : colors.mainDark,
              borderRadius: borderRadius.pill,
              fontSize: typography.label,
              fontWeight: typography.semiBold,
            }}>
              {report.priority === 'high' ? 'High priority' : 
               report.priority === 'medium' ? 'Medium priority' : 'Low priority'}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Row */}
      <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
        {/* Issue Overview Card */}
        <div style={{
          ...components.card,
          flex: 1,
          minHeight: '230px',
        }}>
          {/* Status Summary */}
          {report.status && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{
                padding: '6px 12px',
                background: colors.priorityBackground,
                color: colors.priorityText,
                borderRadius: borderRadius.pill,
                fontSize: typography.label,
                fontWeight: typography.semiBold,
              }}>
                {report.status === 'draft' ? 'Draft' :
                 report.status === 'submitted' ? 'Open' :
                 report.status === 'assigned' ? 'Assigned' :
                 report.status === 'in_progress' ? 'In Progress' : 'Resolved'}
              </div>
            </div>
          )}

          {/* Issue Summary */}
          <p style={{
            fontSize: typography.bodyText,
            color: colors.mainDark,
            lineHeight: '1.6',
            marginBottom: '16px',
          }}>
            {report.description || 'No description provided.'}
          </p>

          {/* Metadata Tiles */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
            gap: spacing.md,
            marginBottom: '20px',
          }}>
            <div style={components.metadataTile}>
              <div style={{
                fontSize: typography.tiny,
                fontWeight: typography.semiBold,
                color: colors.mutedSecondary,
                marginBottom: '6px',
                letterSpacing: '0.5px',
              }}>
                LOCATION
              </div>
              <div style={{
                fontSize: typography.label,
                fontWeight: typography.medium,
                color: colors.mainDark,
              }}>
                {report.location ? 
                  (typeof report.location === 'object' 
                    ? `${report.location.lat || report.location.latitude}, ${report.location.lng || report.location.longitude}`
                    : report.location)
                  : 'Not specified'}
              </div>
            </div>

            <div style={components.metadataTile}>
              <div style={{
                fontSize: typography.tiny,
                fontWeight: typography.semiBold,
                color: colors.mutedSecondary,
                marginBottom: '6px',
                letterSpacing: '0.5px',
              }}>
                REPORTED BY
              </div>
              <div style={{
                fontSize: typography.label,
                fontWeight: typography.medium,
                color: colors.mainDark,
              }}>
                {report.creator?.fullName || report.creator?.email || 'Unknown'}
              </div>
            </div>

            {report.category && (
              <div style={components.metadataTile}>
                <div style={{
                  fontSize: typography.tiny,
                  fontWeight: typography.semiBold,
                  color: colors.mutedSecondary,
                  marginBottom: '6px',
                  letterSpacing: '0.5px',
                }}>
                  CATEGORY
                </div>
                <div style={{
                  fontSize: typography.label,
                  fontWeight: typography.medium,
                  color: colors.mainDark,
                }}>
                  {report.category}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Activity Timeline Section */}
        <div style={{
          ...components.card,
          width: '350px',
          minHeight: '346px',
          padding: '0',
        }}>
          <div style={{ padding: spacing.lg }}>
            <h3 style={{
              fontSize: typography.cardHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: spacing.md,
            }}>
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
    </Layout>
  );
}
