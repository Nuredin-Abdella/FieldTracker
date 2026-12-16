import React, { useState, useEffect } from 'react';
import { FileText, Edit3, CheckCircle, Zap, AlertCircle, Trash2, RotateCcw, Clock } from 'lucide-react';
import { colors, typography, spacing, borderRadius } from '../theme/designSystem';

const ACTIVITY_ICONS = {
  create: FileText,
  update: Edit3,
  status_change: CheckCircle,
  sync: Zap,
  conflict_resolution: AlertCircle,
  delete: Trash2,
  restore: RotateCcw,
  default: Clock
};

const ACTIVITY_COLORS = {
  create: colors.primaryGreen,
  update: colors.activityBlue,
  status_change: colors.activityBlue,
  sync: colors.primaryGreen,
  conflict_resolution: colors.activityAmber,
  delete: colors.priorityText,
  restore: colors.primaryGreen,
  failed: colors.priorityText,
  rejected: colors.priorityText,
  assigned: colors.activityBlue,
  in_progress: colors.activityAmber,
  default: colors.mutedSecondary
};

const getActivityIcon = (actionType) => {
  return ACTIVITY_ICONS[actionType] || ACTIVITY_ICONS.default;
};

const getActivityColor = (actionType) => {
  return ACTIVITY_COLORS[actionType] || ACTIVITY_COLORS.default;
};

const getActivityDescription = (activity) => {
  const { actionType, details, fieldModified, oldValue, newValue } = activity;

  switch (actionType) {
    case 'create':
      return 'Report created';
    case 'update':
      return fieldModified ? `${fieldModified} updated: ${oldValue} → ${newValue}` : 'Report updated';
    case 'status_change':
      return `Status changed: ${oldValue} → ${newValue}`;
    case 'sync':
      return details?.action ? `Synced: ${details.action}` : 'Synchronized with server';
    case 'conflict_resolution':
      return 'Conflict resolved';
    case 'delete':
      return 'Report deleted';
    case 'restore':
      return 'Report restored';
    default:
      return actionType;
  }
};

const formatRelativeTime = (timestamp) => {
  const now = new Date();
  const date = new Date(timestamp);
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return date.toLocaleDateString();
};

export const ActivityTimeline = ({ activities = [], loading = false, onLoadMore }) => {
  const [displayedActivities, setDisplayedActivities] = useState(activities.slice(0, 20));

  useEffect(() => {
    setDisplayedActivities(activities.slice(0, 20));
  }, [activities]);

  const handleLoadMore = () => {
    setDisplayedActivities(activities.slice(0, displayedActivities.length + 10));
    onLoadMore?.();
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: spacing.xl, color: colors.mutedSecondary }}>
        Loading activity history...
      </div>
    );
  }

  if (displayedActivities.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: spacing.xl, color: colors.mutedSecondary }}>
        No activity yet
      </div>
    );
  }

  return (
    <div style={{ padding: spacing.lg }}>
      <div style={{ position: 'relative' }}>
        {/* Timeline line */}
        <div
          style={{
            position: 'absolute',
            left: '20px',
            top: 0,
            bottom: 0,
            width: '2px',
            background: colors.subtleBorder
          }}
        />

        {/* Activities */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
          {displayedActivities.map((activity, index) => {
            const Icon = getActivityIcon(activity.actionType);
            const color = getActivityColor(activity.actionType);
            const description = getActivityDescription(activity);

            return (
              <div key={activity.id || index} style={{ display: 'flex', gap: spacing.lg }}>
                {/* Icon */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: `${color}20`,
                    border: `2px solid ${color}`
                  }}
                >
                  <Icon size={18} color={color} strokeWidth={1.5} />
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0, paddingTop: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '4px 10px', marginBottom: '4px' }}>
                    <span style={{ fontSize: typography.bodyText, fontWeight: typography.medium, color: colors.mainDark }}>
                      {description}
                    </span>
                    <span style={{ fontSize: typography.supporting, color: colors.mutedSecondary, whiteSpace: 'nowrap' }}>
                      {formatRelativeTime(activity.timestamp)}
                    </span>
                  </div>

                  {/* User info */}
                  {activity.user && (
                    <div style={{ fontSize: typography.supporting, color: colors.mutedSecondary, marginBottom: '4px' }}>
                      by {activity.user.fullName || activity.user.email}
                    </div>
                  )}

                  {/* Field changes details */}
                  {activity.oldValue && activity.newValue && (
                    <div style={{ fontSize: typography.supporting, color: colors.mutedSecondary, fontStyle: 'italic' }}>
                      {activity.oldValue} ? {activity.newValue}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Load More */}
        {displayedActivities.length < activities.length && (
          <div style={{ marginTop: spacing.xl, textAlign: 'center' }}>
            <button
              onClick={handleLoadMore}
              style={{
                padding: `${spacing.sm} ${spacing.lg}`,
                background: 'transparent',
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
                fontSize: typography.bodyText,
                fontWeight: typography.medium,
                color: colors.primaryGreen,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = `${colors.primaryGreen}10`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              Load More
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityTimeline;
