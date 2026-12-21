import React, { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import networkStatusMonitor from '../../services/offline/NetworkStatusMonitor.js';
import operationQueue from '../../services/offline/OperationQueue.js';
import { useTranslation } from '../../hooks/useTranslation';
import './OfflineWarningBanner.css';

export default function OfflineWarningBanner({ className = '' }) {
  const { t } = useTranslation();
  const getInitialOnline = () => {
    const info = networkStatusMonitor.getStatusInfo?.();
    if (info && typeof info.isOnline === 'boolean') return info.isOnline;
    if (typeof networkStatusMonitor.isOnlineFn === 'function') {
      return networkStatusMonitor.isOnlineFn();
    }
    return true;
  };

  const [isOnline, setIsOnline] = useState(getInitialOnline);
  const [pendingOperations, setPendingOperations] = useState(0);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    setIsOnline(getInitialOnline());

    const unsubscribe = networkStatusMonitor.subscribe((newStatus) => {
      const online = newStatus === 'online';
      setIsOnline(online);
      if (!online) {
        setIsDismissed(false);
      }
    });

    return () => {
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const refreshCount = async () => {
      try {
        const count = await operationQueue.getCount();
        if (active) {
          setPendingOperations(count || 0);
        }
      } catch (err) {
        console.error('[OfflineWarningBanner] Failed to load pending count:', err);
      }
    };

    refreshCount();

    const unsub1 = operationQueue.subscribe('operation-enqueued', refreshCount);
    const unsub2 = operationQueue.subscribe('operation-dequeued', refreshCount);
    const unsub3 = operationQueue.subscribe('operation-completed', refreshCount);

    return () => {
      active = false;
      unsub1?.();
      unsub2?.();
      unsub3?.();
    };
  }, []);

  if (isOnline || isDismissed) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsDismissed(true);
    }
  };

  return (
    <div
      className={`offline-warning-banner ${className}`.trim()}
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000
      }}
    >
      <div className="offline-warning-content">
        <AlertTriangle size={20} className="offline-warning-icon" aria-hidden="true" />
        <div className="offline-warning-text">
          <span>{t('layout.offlineBanner')}</span>
          {pendingOperations > 0 && (
            <span
              className="offline-warning-pending"
              aria-label={`${pendingOperations} pending operations`}
            >
              {' '}({pendingOperations} pending)
            </span>
          )}
        </div>
        <button
          type="button"
          className="offline-warning-close"
          onClick={() => setIsDismissed(true)}
          onKeyDown={handleKeyDown}
          aria-label="Dismiss offline warning"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
