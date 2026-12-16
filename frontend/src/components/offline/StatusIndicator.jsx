import React, { useState, useEffect, useRef } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import networkStatusMonitor from '../../services/offline/NetworkStatusMonitor.js';
import operationQueue from '../../services/offline/OperationQueue.js';

/**
 * StatusIndicator - Displays online/offline status with pending operations count
 * 
 * Features:
 * - Green Wifi icon + "Online" when online
 * - Red WifiOff icon + "Offline - X pending" when offline
 * - Click to show tooltip with detailed sync info
 * - Subscribes to network status and operation queue changes
 * - Animated transition between states
 * - Accessible with keyboard support
 * - Responsive design
 * 
 * @component
 * @param {Object} props
 * @param {boolean} [props.isDebugMode=false] - Show debug information
 * @param {string} [props.className] - Additional CSS classes
 */
const StatusIndicator = ({ isDebugMode = false, className = '' }) => {
  const [isOnline, setIsOnline] = useState(networkStatusMonitor.isOnline);
  const [pendingCount, setPendingCount] = useState(0);
  const [showTooltip, setShowTooltip] = useState(false);
  const [timeOffline, setTimeOffline] = useState(0);
  const [lastSyncTime] = useState(Date.now());
  
  const tooltipRef = useRef(null);
  const intervalRef = useRef(null);

  // Subscribe to network status changes
  useEffect(() => {
    // Update initial status
    const statusInfo = networkStatusMonitor.getStatusInfo();
    const initialOnline =
      typeof networkStatusMonitor.isOnlineFn === 'function'
        ? networkStatusMonitor.isOnlineFn()
        : statusInfo.isOnline;
    setIsOnline(initialOnline);

    // Subscribe to status changes
    const unsubscribe = networkStatusMonitor.subscribe((newStatus) => {
      setIsOnline(newStatus === 'online');
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Subscribe to operation queue changes
  useEffect(() => {
    const updatePendingCount = async () => {
      try {
        const count = await operationQueue.getCount();
        setPendingCount(count);
      } catch (error) {
        console.error('[StatusIndicator] Error getting pending count:', error);
      }
    };

    // Initial count
    updatePendingCount();

    // Subscribe to queue events
    const unsubscribeEnqueued = operationQueue.subscribe('operation-enqueued', updatePendingCount);
    const unsubscribeDequeued = operationQueue.subscribe('operation-dequeued', updatePendingCount);
    const unsubscribeCompleted = operationQueue.subscribe('operation-completed', updatePendingCount);

    return () => {
      unsubscribeEnqueued();
      unsubscribeDequeued();
      unsubscribeCompleted();
    };
  }, []);

  // Update time offline every second when offline
  useEffect(() => {
    if (!isOnline) {
      // Update immediately
      setTimeOffline(networkStatusMonitor.getTimeOffline());

      // Then update every second
      intervalRef.current = setInterval(() => {
        setTimeOffline(networkStatusMonitor.getTimeOffline());
      }, 1000);
    } else {
      // Clear interval when online
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setTimeOffline(0);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isOnline]);

  // Handle click outside tooltip to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (tooltipRef.current && !tooltipRef.current.contains(event.target)) {
        setShowTooltip(false);
      }
    };

    if (showTooltip) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showTooltip]);

  // Format time offline for display
  const formatTimeOffline = (ms) => {
    if (ms === 0) return 'Just now';
    
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? 's' : ''}`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''}`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''}`;
    return `${seconds} second${seconds !== 1 ? 's' : ''}`;
  };

  // Format last sync time
  const formatLastSync = (timestamp) => {
    const now = Date.now();
    const diff = now - timestamp;
    return formatTimeOffline(diff);
  };

  // Toggle tooltip visibility
  const handleClick = () => {
    setShowTooltip(!showTooltip);
  };

  // Handle keyboard interaction
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick();
    }
    if (event.key === 'Escape' && showTooltip) {
      setShowTooltip(false);
    }
  };

  return (
    <div 
      className={`status-indicator ${className}`}
      ref={tooltipRef}
      style={styles.container}
    >
      <button
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        aria-label={
          isOnline
            ? 'Online status'
            : 'Offline status'
        }
        aria-expanded={showTooltip}
        aria-haspopup="true"
        style={{
          ...styles.button,
          ...(isOnline ? styles.buttonOnline : styles.buttonOffline),
        }}
        className="status-indicator-button"
      >
        {/* Icon with animation */}
        <span 
          style={{
            ...styles.iconWrapper,
            animation: isOnline ? 'fadeIn 0.3s ease-in' : 'fadeIn 0.3s ease-in'
          }}
        >
          {isOnline ? (
            <Wifi size={20} style={styles.iconOnline} aria-hidden="true" />
          ) : (
            <WifiOff size={20} style={styles.iconOffline} aria-hidden="true" />
          )}
        </span>

        {/* Status text */}
        <span style={styles.statusText}>
          {isOnline ? (
            'Online'
          ) : (
            <>
              Offline
              {pendingCount > 0 && (
                <span style={styles.pendingBadge} aria-live="polite">
                  {' - '}{pendingCount} pending
                </span>
              )}
            </>
          )}
        </span>

        {/* Pending operations badge */}
        {!isOnline && pendingCount > 0 && (
          <span 
            style={styles.badge}
            aria-label={`${pendingCount} pending operations`}
          >
            {pendingCount}
          </span>
        )}
      </button>

      {/* Tooltip with detailed information */}
      {showTooltip && (
        <div 
          style={styles.tooltip}
          role="dialog"
          aria-label="Status details"
          className="status-indicator-tooltip"
        >
          <div style={styles.tooltipHeader}>
            {isOnline ? (
              <span style={styles.tooltipTitle}>✓ Connected</span>
            ) : (
              <span style={styles.tooltipTitle}>⚠ Offline</span>
            )}
          </div>
          
          <div style={styles.tooltipBody}>
            <div style={styles.tooltipRow}>
              <span style={styles.tooltipLabel}>Status:</span>
              <span style={styles.tooltipValue}>
                {isOnline ? 'Online' : 'Offline'}
                {isDebugMode && networkStatusMonitor.getStatusInfo().isForcedStatus && ' (Simulated)'}
              </span>
            </div>

            {!isOnline && (
              <div style={styles.tooltipRow}>
                <span style={styles.tooltipLabel}>Time offline:</span>
                <span style={styles.tooltipValue}>{formatTimeOffline(timeOffline)}</span>
              </div>
            )}

            <div style={styles.tooltipRow}>
              <span style={styles.tooltipLabel}>Pending changes:</span>
              <span style={styles.tooltipValue}>
                {pendingCount === 0 ? 'None' : `${pendingCount} operation${pendingCount !== 1 ? 's' : ''}`}
              </span>
            </div>

            {isOnline && pendingCount > 0 && (
              <div style={styles.tooltipRow}>
                <span style={styles.tooltipLabel}>Sync status:</span>
                <span style={styles.tooltipValue}>Ready to sync</span>
              </div>
            )}

            {!isOnline && pendingCount > 0 && (
              <div style={styles.tooltipRow}>
                <span style={styles.tooltipLabel}>Will sync:</span>
                <span style={styles.tooltipValue}>When back online</span>
              </div>
            )}

            {isOnline && (
              <div style={styles.tooltipRow}>
                <span style={styles.tooltipLabel}>Last sync:</span>
                <span style={styles.tooltipValue}>{formatLastSync(lastSyncTime)} ago</span>
              </div>
            )}
          </div>

          {isDebugMode && (
            <div style={styles.tooltipDebug}>
              <div style={styles.debugTitle}>Debug Info:</div>
              <pre style={styles.debugContent}>
                {JSON.stringify(networkStatusMonitor.getStatusInfo(), null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Add CSS animations */}
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .status-indicator-tooltip {
          animation: slideIn 0.2s ease-out;
        }

        .status-indicator-button:hover {
          opacity: 0.9;
        }

        .status-indicator-button:focus {
          outline: 2px solid #2563eb;
          outline-offset: 2px;
        }

        .status-indicator-button:active {
          transform: scale(0.98);
        }

        @media (max-width: 640px) {
          .status-indicator {
            font-size: 14px;
          }
        }
      `}</style>
    </div>
  );
};

// Styles object
const styles = {
  container: {
    position: 'relative',
    display: 'inline-block',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  button: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'all 0.2s ease',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  buttonOnline: {
    backgroundColor: '#10b981',
    color: '#ffffff',
  },
  buttonOffline: {
    backgroundColor: '#ef4444',
    color: '#ffffff',
  },
  iconWrapper: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOnline: {
    color: '#ffffff',
  },
  iconOffline: {
    color: '#ffffff',
  },
  statusText: {
    lineHeight: 1,
  },
  pendingBadge: {
    fontWeight: '400',
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '20px',
    height: '20px',
    padding: '0 6px',
    backgroundColor: '#ffffff',
    color: '#ef4444',
    fontSize: '12px',
    fontWeight: '700',
    borderRadius: '10px',
    marginLeft: '4px',
  },
  tooltip: {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    left: '0',
    minWidth: 'min(280px, calc(100vw - 32px))',
    maxWidth: 'calc(100vw - 32px)',
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
    zIndex: 1000,
    overflow: 'hidden',
  },
  tooltipHeader: {
    padding: '12px 16px',
    backgroundColor: '#f9fafb',
    borderBottom: '1px solid #e5e7eb',
  },
  tooltipTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#111827',
  },
  tooltipBody: {
    padding: '12px 16px',
  },
  tooltipRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '6px 0',
    fontSize: '13px',
  },
  tooltipLabel: {
    color: '#6b7280',
    fontWeight: '500',
  },
  tooltipValue: {
    color: '#111827',
    fontWeight: '500',
  },
  tooltipDebug: {
    padding: '12px 16px',
    backgroundColor: '#f3f4f6',
    borderTop: '1px solid #e5e7eb',
  },
  debugTitle: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: '8px',
  },
  debugContent: {
    fontSize: '11px',
    color: '#374151',
    backgroundColor: '#ffffff',
    padding: '8px',
    borderRadius: '4px',
    overflow: 'auto',
    maxHeight: '200px',
    margin: 0,
  },
};

export default StatusIndicator;

