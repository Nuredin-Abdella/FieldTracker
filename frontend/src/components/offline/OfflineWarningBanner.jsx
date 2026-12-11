import React, { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useOffline } from '../../context/OfflineContext';
import './OfflineWarningBanner.css';

export default function OfflineWarningBanner() {
  const { isOnline, pendingOperations } = useOffline();
  const [isDismissed, setIsDismissed] = useState(false);

  // Reset dismissed state when going offline
  useEffect(() => {
    if (!isOnline) {
      setIsDismissed(false);
    }
  }, [isOnline]);

  if (isOnline || isDismissed) return null;

  return (
    <div className="offline-warning-banner" role="alert" aria-live="assertive">
      <div className="offline-warning-content">
        <AlertTriangle size={20} className="offline-warning-icon" />
        <div className="offline-warning-text">
          <strong>You're offline</strong>
          <span> - Your changes will sync when you're back online</span>
          {pendingOperations > 0 && (
            <span className="offline-warning-pending"> ({pendingOperations} pending)</span>
          )}
        </div>
        <button
          className="offline-warning-close"
          onClick={() => setIsDismissed(true)}
          aria-label="Dismiss offline warning"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
