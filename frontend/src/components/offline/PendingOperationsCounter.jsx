import { useState, useEffect, useCallback } from 'react';
import operationQueue from '../../services/offline/OperationQueue.js';
import './PendingOperationsCounter.css';

/**
 * PendingOperationsCounter Component
 * 
 * Displays a badge with count of pending operations and a modal with detailed list.
 * 
 * Features:
 * - Badge only shows when count > 0
 * - Real-time updates via OperationQueue events
 * - Modal with detailed operation list
 * - Operations sorted by timestamp (FIFO)
 * - Shows operation status with color coding
 * - Responsive design matching app theme
 */
const PendingOperationsCounter = () => {
  const [operationsCount, setOperationsCount] = useState(0);
  const [operations, setOperations] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  /**
   * Load all operations from the queue
   */
  const loadOperations = useCallback(async () => {
    try {
      setIsLoading(true);
      const allOps = await operationQueue.getAllOperations();
      
      // Sort by createdAt (FIFO order)
      const sortedOps = allOps.sort((a, b) => a.createdAt - b.createdAt);
      
      setOperations(sortedOps);
      setOperationsCount(sortedOps.length);
    } catch (error) {
      console.error('[PendingOperationsCounter] Error loading operations:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Initialize component and subscribe to operation events
   */
  useEffect(() => {
    // Load initial operations
    loadOperations();

    // Subscribe to queue events for real-time updates
    const unsubscribeEnqueued = operationQueue.subscribe('operation-enqueued', loadOperations);
    const unsubscribeDequeued = operationQueue.subscribe('operation-dequeued', loadOperations);
    const unsubscribeCompleted = operationQueue.subscribe('operation-completed', loadOperations);
    const unsubscribeStatusChanged = operationQueue.subscribe('operation-status-changed', loadOperations);
    const unsubscribeRetrying = operationQueue.subscribe('operation-retrying', loadOperations);
    const unsubscribeFailed = operationQueue.subscribe('operation-failed', loadOperations);
    const unsubscribeCleared = operationQueue.subscribe('queue-cleared', loadOperations);

    // Cleanup subscriptions
    return () => {
      unsubscribeEnqueued();
      unsubscribeDequeued();
      unsubscribeCompleted();
      unsubscribeStatusChanged();
      unsubscribeRetrying();
      unsubscribeFailed();
      unsubscribeCleared();
    };
  }, [loadOperations]);

  /**
   * Handle badge click to show modal
   */
  const handleBadgeClick = () => {
    setIsModalOpen(true);
  };

  /**
   * Handle modal close
   */
  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  /**
   * Format operation type for display
   */
  const formatOperationType = (type) => {
    const typeMap = {
      create: 'Create',
      update: 'Update',
      delete: 'Delete'
    };
    return typeMap[type] || type;
  };

  /**
   * Format timestamp for display
   */
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {
      return 'Just now';
    } else if (diffMins < 60) {
      return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  /**
   * Get status badge class based on operation status
   */
  const getStatusClass = (status) => {
    const statusMap = {
      pending: 'status-pending',
      syncing: 'status-syncing',
      failed: 'status-failed',
      retrying: 'status-retrying',
      completed: 'status-completed'
    };
    return statusMap[status] || 'status-pending';
  };

  /**
   * Format status for display
   */
  const formatStatus = (status) => {
    const statusMap = {
      pending: 'Pending',
      syncing: 'Syncing',
      failed: 'Failed',
      retrying: 'Retrying',
      completed: 'Completed'
    };
    return statusMap[status] || status;
  };

  /**
   * Get report title from operation data
   */
  const getReportTitle = (operation) => {
    if (operation.reportData?.title) {
      return operation.reportData.title;
    }
    if (operation.reportData?.farm_name) {
      return `Report for ${operation.reportData.farm_name}`;
    }
    return `Report ${operation.reportId.substring(0, 8)}...`;
  };

  // Don't render anything if no operations
  if (operationsCount === 0) {
    return null;
  }

  return (
    <>
      {/* Badge */}
      <div 
        className="pending-operations-badge" 
        onClick={handleBadgeClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            handleBadgeClick();
          }
        }}
        aria-label={`${operationsCount} pending operation${operationsCount > 1 ? 's' : ''}`}
      >
        <svg 
          className="badge-icon" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
          />
        </svg>
        <span className="badge-count">{operationsCount}</span>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div 
          className="modal-overlay" 
          onClick={handleCloseModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div 
            className="modal-content" 
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header">
              <h2 id="modal-title" className="modal-title">
                Pending Operations ({operationsCount})
              </h2>
              <button 
                className="modal-close-button"
                onClick={handleCloseModal}
                aria-label="Close modal"
              >
                <svg 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M6 18L18 6M6 6l12 12" 
                  />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="modal-body">
              {isLoading ? (
                <div className="loading-state">
                  <div className="spinner"></div>
                  <p>Loading operations...</p>
                </div>
              ) : operations.length === 0 ? (
                <div className="empty-state">
                  <svg 
                    className="empty-icon" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" 
                    />
                  </svg>
                  <p>No pending operations</p>
                </div>
              ) : (
                <div className="operations-list">
                  {operations.map((operation) => (
                    <div key={operation.id} className="operation-item">
                      <div className="operation-header">
                        <div className="operation-type-badge">
                          {formatOperationType(operation.operationType)}
                        </div>
                        <div className={`operation-status ${getStatusClass(operation.status)}`}>
                          {formatStatus(operation.status)}
                        </div>
                      </div>
                      
                      <div className="operation-title">
                        {getReportTitle(operation)}
                      </div>
                      
                      <div className="operation-meta">
                        <div className="operation-timestamp">
                          <svg 
                            className="meta-icon" 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                          >
                            <path 
                              strokeLinecap="round" 
                              strokeLinejoin="round" 
                              strokeWidth={2} 
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" 
                            />
                          </svg>
                          <span>{formatTimestamp(operation.createdAt)}</span>
                        </div>
                        
                        {operation.retryCount > 0 && (
                          <div className="operation-retry">
                            <svg 
                              className="meta-icon" 
                              fill="none" 
                              stroke="currentColor" 
                              viewBox="0 0 24 24"
                            >
                              <path 
                                strokeLinecap="round" 
                                strokeLinejoin="round" 
                                strokeWidth={2} 
                                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
                              />
                            </svg>
                            <span>Retry {operation.retryCount}</span>
                          </div>
                        )}
                      </div>
                      
                      {operation.error && (
                        <div className="operation-error">
                          <svg 
                            className="error-icon" 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                          >
                            <path 
                              strokeLinecap="round" 
                              strokeLinejoin="round" 
                              strokeWidth={2} 
                              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
                            />
                          </svg>
                          <span>{operation.error}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="modal-footer">
              <p className="modal-info">
                Operations are synced automatically when online
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PendingOperationsCounter;
