import offlineDatabase from './OfflineDatabase.js';

/**
 * Generate a UUID v4 string
 * Simple implementation without external dependencies
 * 
 * @returns {string} UUID v4 string
 */
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * OperationQueue - Manages pending sync operations with FIFO ordering and idempotency support
 * 
 * Features:
 * - FIFO queue using timestamps (createdAt)
 * - Persist operations to IndexedDB (use PersistenceLayer)
 * - Track operation status: pending, syncing, completed, failed, retrying
 * - Assign unique operation IDs (UUID)
 * - Generate idempotency keys to prevent duplicates
 * 
 * @class
 */
class OperationQueue {
  constructor() {
    this.db = offlineDatabase;
    this.operationSequenceCounter = 0;
    this.listeners = [];
  }

  /**
   * Initialize the operation queue by loading current sequence counter
   * 
   * @async
   * @returns {Promise<void>}
   */
  async initialize() {
    try {
      // Recover any interrupted 'syncing' operations back to 'pending'
      const operations = await this.db.getDatabase().operations.toArray();
      if (operations.length > 0) {
        const maxSequence = Math.max(...operations.map(op => op.operationSequenceNumber || 0));
        this.operationSequenceCounter = maxSequence;

        const interrupted = operations.filter(op => op.status === 'syncing');
        for (const op of interrupted) {
          await this.db.getDatabase().operations.update(op.id, { status: 'pending' });
        }
        if (interrupted.length > 0) {
          console.log(`[OperationQueue] Recovered ${interrupted.length} interrupted sync operation(s)`);
        }
      }
      console.log('[OperationQueue] Initialized with sequence counter:', this.operationSequenceCounter);
    } catch (err) {
      console.error('[OperationQueue] Error during initialization:', err);
      this.operationSequenceCounter = 0;
    }
  }

  /**
   * Generate an idempotency key for an operation
   * Format: ${reportId}_${operationType}_${timestamp}
   * 
   * @param {string} reportId - The report ID
   * @param {string} operationType - The operation type (create, update, delete)
   * @param {number} timestamp - The operation timestamp
   * @returns {string} Unique idempotency key
   */
  generateIdempotencyKey(reportId, operationType, timestamp) {
    return `${reportId}_${operationType}_${timestamp}`;
  }

  /**
   * Enqueue a new operation with FIFO ordering
   * 
   * @async
   * @param {Object} operation - The operation object with structure:
   *   {
   *     reportId: string,
   *     operationType: "create" | "update" | "delete",
   *     reportData: {...},
   *     changes: {...},
   *     metadata: { localVersionNumber, serverVersionNumber, timestamp }
   *   }
   * @returns {Promise<string>} The operation ID
   * @throws {Error} If operation creation fails
   */
  async enqueue(operation) {
    try {
      // Validate required fields
      if (!operation.reportId) {
        throw new Error('Operation must have reportId');
      }
      if (!operation.operationType) {
        throw new Error('Operation must have operationType');
      }

      // Generate operation ID and idempotency key
      const operationId = operation.id || uuidv4();
      const now = Date.now();
      const idempotencyKey =
        operation.idempotencyKey ||
        this.generateIdempotencyKey(
          operation.reportId,
          operation.operationType,
          now
        );

      // Increment sequence counter for FIFO ordering
      this.operationSequenceCounter++;

      // Create the full operation object
      const fullOperation = {
        id: operationId,
        reportId: operation.reportId,
        userId: operation.userId || null,
        operationType: operation.operationType,
        reportData: operation.reportData || {},
        changes: operation.changes || null,
        idempotencyKey,
        createdAt: now,
        status: 'pending',
        retryCount: 0,
        lastRetryAt: null,
        nextRetryAt: null,
        error: null,
        metadata: {
          localVersionNumber: operation.metadata?.localVersionNumber || 1,
          serverVersionNumber: operation.metadata?.serverVersionNumber || 0,
          timestamp: operation.metadata?.timestamp || now
        },
        operationSequenceNumber: this.operationSequenceCounter
      };

      // Persist to IndexedDB
      const db = this.db.getDatabase();
      await db.operations.add(fullOperation);

      console.log('[OperationQueue] Enqueued operation:', operationId, 'type:', operation.operationType);

      // Emit event
      this.emit('operation-enqueued', fullOperation);

      return operationId;
    } catch (err) {
      console.error('[OperationQueue] Error enqueueing operation:', err);
      throw err;
    }
  }

  /**
   * Dequeue (remove) an operation from the queue
   * Typically called after successful synchronization
   * 
   * @async
   * @param {string} operationId - The operation ID to remove
   * @returns {Promise<void>}
   * @throws {Error} If operation removal fails
   */
  async dequeue(operationId) {
    try {
      const db = this.db.getDatabase();
      
      // Get the operation before deleting (for event data)
      const operation = await db.operations.get(operationId);
      
      if (!operation) {
        throw new Error(`Operation ${operationId} not found`);
      }

      // Remove from queue
      await db.operations.delete(operationId);

      console.log('[OperationQueue] Dequeued operation:', operationId);

      // Emit event
      this.emit('operation-dequeued', operation);

      return;
    } catch (err) {
      console.error('[OperationQueue] Error dequeuing operation:', err);
      throw err;
    }
  }

  /**
   * Get the next pending operation (FIFO)
   * 
   * @async
   * @returns {Promise<Object|null>} The next pending operation or null if queue is empty
   */
  async getNextPending() {
    try {
      const db = this.db.getDatabase();
      
      // Get pending operations sorted by createdAt (FIFO)
      const operations = await db.operations
        .where('status')
        .equals('pending')
        .toArray();

      if (operations.length === 0) {
        return null;
      }

      // Sort by createdAt to ensure FIFO order
      operations.sort((a, b) => a.createdAt - b.createdAt);

      return operations[0];
    } catch (err) {
      console.error('[OperationQueue] Error getting next pending operation:', err);
      throw err;
    }
  }

  /**
   * Get all pending operations in FIFO order
   * 
   * @async
   * @returns {Promise<Array>} Array of pending operations sorted by createdAt
   */
  async getQueue() {
    try {
      const db = this.db.getDatabase();
      
      // Get all pending operations
      const operations = await db.operations
        .where('status')
        .equals('pending')
        .toArray();

      // Sort by createdAt for FIFO order
      operations.sort((a, b) => a.createdAt - b.createdAt);

      return operations;
    } catch (err) {
      console.error('[OperationQueue] Error getting queue:', err);
      throw err;
    }
  }

  /**
   * Get the count of pending operations
   * 
   * @async
   * @returns {Promise<number>} Count of pending operations
   */
  async getCount() {
    try {
      const db = this.db.getDatabase();
      const all = await db.operations.toArray();
      return all.filter(op => ['pending', 'retrying', 'syncing'].includes(op.status)).length;
    } catch (err) {
      console.error('[OperationQueue] Error getting operation count:', err);
      return 0;
    }
  }

  async getOperations(options = {}) {
    try {
      const db = this.db.getDatabase();
      let operations = await db.operations.toArray();

      if (options.status) {
        if (Array.isArray(options.status)) {
          operations = operations.filter(op => options.status.includes(op.status));
        } else {
          operations = operations.filter(op => op.status === options.status);
        }
      }

      if (options.reportId) {
        operations = operations.filter(op => op.reportId === options.reportId);
      }

      operations.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      return operations;
    } catch (err) {
      console.error('[OperationQueue] Error getting operations:', err);
      return [];
    }
  }

  async getRetryableOperations(now = Date.now()) {
    try {
      const db = this.db.getDatabase();
      const operations = await db.operations.toArray();
      return operations
        .filter(op => {
          if (op.status === 'pending') return true;
          if (op.status === 'retrying') {
            return !op.nextRetryAt || op.nextRetryAt <= now;
          }
          return false;
        })
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    } catch (err) {
      console.error('[OperationQueue] Error getting retryable operations:', err);
      return [];
    }
  }

  async removeOperation(operationId) {
    return this.dequeue(operationId);
  }

  /**
   * Update the status of an operation
   * 
   * @async
   * @param {string} operationId - The operation ID
   * @param {string} status - New status: pending, syncing, completed, failed, retrying
   * @returns {Promise<void>}
   * @throws {Error} If operation update fails
   */
  async updateStatus(operationId, status) {
    try {
      const db = this.db.getDatabase();
      
      // Validate status
      const validStatuses = ['pending', 'syncing', 'completed', 'failed', 'retrying'];
      if (!validStatuses.includes(status)) {
        throw new Error(`Invalid status: ${status}`);
      }

      // Update the operation
      await db.operations.update(operationId, { status });

      console.log('[OperationQueue] Updated operation status:', operationId, 'to:', status);

      // Emit event
      this.emit('operation-status-changed', { operationId, status });

      return;
    } catch (err) {
      console.error('[OperationQueue] Error updating operation status:', err);
      throw err;
    }
  }

  /**
   * Mark an operation as retrying with updated timestamp
   * 
   * @async
   * @param {operationId} operationId - The operation ID
   * @param {string} error - Optional error message
   * @returns {Promise<void>}
   * @throws {Error} If operation update fails
   */
  async markAsRetrying(operationId, error = null, nextRetryAt = null) {
    try {
      const db = this.db.getDatabase();
      const now = Date.now();

      // Get current operation to increment retry count
      const operation = await db.operations.get(operationId);
      if (!operation) {
        throw new Error(`Operation ${operationId} not found`);
      }

      // Update with retry information
      await db.operations.update(operationId, {
        status: 'retrying',
        retryCount: (operation.retryCount || 0) + 1,
        lastRetryAt: now,
        nextRetryAt: nextRetryAt || now + 2000,
        error: error || operation.error
      });

      console.log('[OperationQueue] Marked operation as retrying:', operationId, 'attempt:', (operation.retryCount || 0) + 1);

      // Emit event
      this.emit('operation-retrying', { operationId, retryCount: (operation.retryCount || 0) + 1 });

      return;
    } catch (err) {
      console.error('[OperationQueue] Error marking operation as retrying:', err);
      throw err;
    }
  }

  /**
   * Mark an operation as completed and remove from queue
   * 
   * @async
   * @param {string} operationId - The operation ID
   * @returns {Promise<void>}
   * @throws {Error} If operation removal fails
   */
  async markAsCompleted(operationId) {
    try {
      const db = this.db.getDatabase();
      
      // Get the operation before deleting
      const operation = await db.operations.get(operationId);
      if (!operation) {
        throw new Error(`Operation ${operationId} not found`);
      }

      // Remove from queue
      await db.operations.delete(operationId);

      console.log('[OperationQueue] Marked operation as completed:', operationId);

      // Emit event
      this.emit('operation-completed', operation);

      return;
    } catch (err) {
      console.error('[OperationQueue] Error marking operation as completed:', err);
      throw err;
    }
  }

  /**
   * Mark an operation as failed
   * 
   * @async
   * @param {string} operationId - The operation ID
   * @param {string} error - Error message
   * @returns {Promise<void>}
   * @throws {Error} If operation update fails
   */
  async markAsFailed(operationId, error) {
    try {
      const db = this.db.getDatabase();
      
      // Update operation with failure information
      await db.operations.update(operationId, {
        status: 'failed',
        error: error || 'Unknown error'
      });

      console.log('[OperationQueue] Marked operation as failed:', operationId, 'error:', error);

      // Emit event
      this.emit('operation-failed', { operationId, error });

      return;
    } catch (err) {
      console.error('[OperationQueue] Error marking operation as failed:', err);
      throw err;
    }
  }

  /**
   * Clear all operations from the queue (testing only)
   * 
   * @async
   * @returns {Promise<void>}
   */
  async clearQueue() {
    try {
      const db = this.db.getDatabase();
      await db.operations.clear();

      console.log('[OperationQueue] Cleared all operations');

      // Emit event
      this.emit('queue-cleared', {});

      return;
    } catch (err) {
      console.error('[OperationQueue] Error clearing queue:', err);
      throw err;
    }
  }

  /**
   * Get all operations for a specific report
   * 
   * @async
   * @param {string} reportId - The report ID
   * @returns {Promise<Array>} Array of operations for the report
   */
  async getOperationsByReportId(reportId) {
    try {
      const db = this.db.getDatabase();
      
      // Query operations by reportId
      const operations = await db.operations
        .where('reportId')
        .equals(reportId)
        .toArray();

      // Sort by createdAt for consistent ordering
      operations.sort((a, b) => a.createdAt - b.createdAt);

      return operations;
    } catch (err) {
      console.error('[OperationQueue] Error getting operations by reportId:', err);
      throw err;
    }
  }

  /**
   * Get all failed operations
   * 
   * @async
   * @returns {Promise<Array>} Array of failed operations
   */
  async getFailedOperations() {
    try {
      const db = this.db.getDatabase();
      
      // Query operations by status = 'failed'
      const operations = await db.operations
        .where('status')
        .equals('failed')
        .toArray();

      return operations;
    } catch (err) {
      console.error('[OperationQueue] Error getting failed operations:', err);
      throw err;
    }
  }

  /**
   * Check if the queue has any pending operations
   * 
   * @async
   * @returns {Promise<boolean>} True if queue has operations, false otherwise
   */
  async hasOperations() {
    try {
      const count = await this.getCount();
      return count > 0;
    } catch (err) {
      console.error('[OperationQueue] Error checking for operations:', err);
      return false;
    }
  }

  /**
   * Get all operations (for debugging)
   * 
   * @async
   * @returns {Promise<Array>} All operations in database
   */
  async getAllOperations() {
    try {
      const db = this.db.getDatabase();
      const operations = await db.operations.toArray();
      return operations;
    } catch (err) {
      console.error('[OperationQueue] Error getting all operations:', err);
      throw err;
    }
  }

  /**
   * Subscribe to operation queue events
   * 
   * @param {string} eventName - Event name to listen for
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  subscribe(eventName, callback) {
    const listener = { eventName, callback };
    this.listeners.push(listener);

    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Emit an event to all listeners
   * 
   * @private
   * @param {string} eventName - Event name
   * @param {any} data - Event data
   */
  emit(eventName, data) {
    this.listeners.forEach(listener => {
      if (listener.eventName === eventName) {
        try {
          listener.callback(data);
        } catch (err) {
          console.error('[OperationQueue] Error in event listener:', err);
        }
      }
    });
  }
}

// Export singleton instance
const operationQueue = new OperationQueue();

export default operationQueue;
export { OperationQueue };
