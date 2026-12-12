import React from 'react';
import { Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { colors, typography, borderRadius, spacing } from '../theme/designSystem';

export const SyncStatusBadge = ({ syncStatus, onRetry, showRetryButton = false }) => {
  const getSyncStatusConfig = (status) => {
    const configs = {
      pending_initial_sync: {
        label: 'Pending',
        color: colors.activityAmber,
        bgColor: '#FEF3C7',
        icon: Clock,
        description: 'Waiting to sync'
      },
      pending_sync: {
        label: 'Pending',
        color: colors.activityAmber,
        bgColor: '#FEF3C7',
        icon: Clock,
        description: 'Changes pending sync'
      },
      synced: {
        label: 'Synchronized',
        color: colors.primaryGreen,
        bgColor: '#D1FAE5',
        icon: CheckCircle,
        description: 'Synced with server'
      },
      in_sync: {
        label: 'Syncing',
        color: colors.activityBlue,
        bgColor: '#EFF6FF',
        icon: Clock,
        description: 'Syncing now'
      },
      failed: {
        label: 'Failed',
        color: colors.priorityText,
        bgColor: colors.priorityBackground,
        icon: AlertCircle,
        description: 'Sync failed - tap to retry'
      },
      conflicted: {
        label: 'Conflict',
        color: colors.priorityText,
        bgColor: colors.priorityBackground,
        icon: AlertCircle,
        description: 'Conflict detected'
      }
    };

    return configs[status] || configs.synced;
  };

  const config = getSyncStatusConfig(syncStatus);
  const Icon = config.icon;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: spacing.sm,
        padding: `${spacing.sm} ${spacing.md}`,
        background: config.bgColor,
        color: config.color,
        borderRadius: borderRadius.pill,
        fontSize: typography.supporting,
        fontWeight: typography.semiBold,
        cursor: syncStatus === 'failed' && showRetryButton ? 'pointer' : 'default',
        transition: 'all 0.2s',
        border: `1px solid ${config.color}20`
      }}
      title={config.description}
      onClick={() => syncStatus === 'failed' && showRetryButton && onRetry?.()}
      onMouseEnter={(e) => {
        if (syncStatus === 'failed' && showRetryButton) {
          e.currentTarget.style.opacity = '0.8';
        }
      }}
      onMouseLeave={(e) => {
        if (syncStatus === 'failed' && showRetryButton) {
          e.currentTarget.style.opacity = '1';
        }
      }}
    >
      <Icon size={14} strokeWidth={2} />
      <span>{config.label}</span>
      {syncStatus === 'failed' && showRetryButton && <span>?</span>}
    </div>
  );
};

export default SyncStatusBadge;
