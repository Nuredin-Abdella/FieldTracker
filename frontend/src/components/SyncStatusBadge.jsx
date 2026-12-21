import React from 'react';
import { Clock, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { colors, typography, borderRadius, spacing } from '../theme/designSystem';

export const SyncStatusBadge = ({ syncStatus, onRetry, showRetryButton = false }) => {
  const { t } = useTranslation();
  const getSyncStatusConfig = (status) => {
    const configs = {
      queued: {
        label: t('syncStatus.queued'),
        color: colors.activityAmber,
        bgColor: '#FEF3C7',
        icon: Clock,
        description: 'Queued locally for synchronization'
      },
      pending_initial_sync: {
        label: t('syncStatus.pending_initial_sync'),
        color: colors.activityAmber,
        bgColor: '#FEF3C7',
        icon: Clock,
        description: 'Waiting to sync'
      },
      pending_sync: {
        label: t('syncStatus.pending_sync'),
        color: colors.activityAmber,
        bgColor: '#FEF3C7',
        icon: Clock,
        description: 'Changes pending sync'
      },
      pending_retry: {
        label: t('syncStatus.pending_retry'),
        color: colors.activityAmber,
        bgColor: '#FEF3C7',
        icon: RefreshCw,
        description: 'Scheduled for automatic retry'
      },
      synchronizing: {
        label: t('syncStatus.synchronizing'),
        color: colors.activityBlue,
        bgColor: '#EFF6FF',
        icon: RefreshCw,
        description: 'Synchronizing with server'
      },
      in_sync: {
        label: t('syncStatus.in_sync'),
        color: colors.activityBlue,
        bgColor: '#EFF6FF',
        icon: RefreshCw,
        description: 'Syncing now'
      },
      synchronized: {
        label: t('syncStatus.synchronized'),
        color: colors.primaryGreen,
        bgColor: '#D1FAE5',
        icon: CheckCircle,
        description: 'Synchronized with server'
      },
      synced: {
        label: t('syncStatus.synced'),
        color: colors.primaryGreen,
        bgColor: '#D1FAE5',
        icon: CheckCircle,
        description: 'Synced with server'
      },
      failed: {
        label: t('syncStatus.failed'),
        color: colors.priorityText,
        bgColor: colors.priorityBackground,
        icon: AlertCircle,
        description: 'Sync failed - tap to retry'
      },
      conflict: {
        label: t('syncStatus.conflict'),
        color: colors.priorityText,
        bgColor: colors.priorityBackground,
        icon: AlertCircle,
        description: 'Version conflict detected'
      },
      conflicted: {
        label: t('syncStatus.conflicted'),
        color: colors.priorityText,
        bgColor: colors.priorityBackground,
        icon: AlertCircle,
        description: 'Conflict detected'
      }
    };

    return configs[status] || configs.synchronized;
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
        cursor: (syncStatus === 'failed' || syncStatus === 'pending_retry') && showRetryButton ? 'pointer' : 'default',
        transition: 'all 0.2s',
        border: `1px solid ${config.color}20`
      }}
      title={config.description}
      onClick={() => (syncStatus === 'failed' || syncStatus === 'pending_retry') && showRetryButton && onRetry?.()}
    >
      <Icon size={14} strokeWidth={2} />
      <span>{config.label}</span>
      {syncStatus === 'failed' && showRetryButton && <span>↻</span>}
    </div>
  );
};

export default SyncStatusBadge;
