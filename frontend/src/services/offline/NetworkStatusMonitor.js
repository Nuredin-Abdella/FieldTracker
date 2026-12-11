/**
 * NetworkStatusMonitor - Detects and tracks online/offline status with debouncing
 * 
 * Features:
 * - Detects initial status on initialization using navigator.onLine
 * - Listens to browser online/offline events
 * - Implements 1-second debouncing to prevent UI flickering
 * - Maintains subscribers and emits status changes
 * - Tracks time offline for display purposes
 * - Supports testing with forceStatus() method
 * 
 * @class
 */
class NetworkStatusMonitor {
  constructor() {
    this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    this.lastStatusChange = Date.now();
    this.subscribers = [];
    this.debounceTimer = null;
    this.pendingStatus = null;
    this.isMonitoring = false;
    this.forcedStatus = null;
  }

  /**
   * Initialize the monitor and start listening for online/offline events
   * Detects initial status from navigator.onLine
   * 
   * @returns {void}
   */
  start() {
    if (this.isMonitoring) {
      console.warn('[NetworkStatusMonitor] Monitor already started');
      return;
    }

    // Set initial status
    const initialStatus = this.forcedStatus !== null ? this.forcedStatus : navigator.onLine;
    this.isOnline = initialStatus;
    this.lastStatusChange = Date.now();

    // Add event listeners for online/offline events
    window.addEventListener('online', this.handleOnline.bind(this));
    window.addEventListener('offline', this.handleOffline.bind(this));

    this.isMonitoring = true;
    console.log(`[NetworkStatusMonitor] Started monitoring. Initial status: ${this.getStatus()}`);
  }

  /**
   * Stop monitoring and remove event listeners
   * 
   * @returns {void}
   */
  stop() {
    if (!this.isMonitoring) {
      console.warn('[NetworkStatusMonitor] Monitor not started');
      return;
    }

    // Remove event listeners
    window.removeEventListener('online', this.handleOnline.bind(this));
    window.removeEventListener('offline', this.handleOffline.bind(this));

    // Clear any pending debounce
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
      this.pendingStatus = null;
    }

    this.isMonitoring = false;
    console.log('[NetworkStatusMonitor] Stopped monitoring');
  }

  /**
   * Handle online event from browser
   * Triggers debounced status update
   * 
   * @private
   * @returns {void}
   */
  handleOnline() {
    console.log('[NetworkStatusMonitor] Online event detected');
    this.applyStatusChangeWithDebounce(true);
  }

  /**
   * Handle offline event from browser
   * Triggers debounced status update
   * 
   * @private
   * @returns {void}
   */
  handleOffline() {
    console.log('[NetworkStatusMonitor] Offline event detected');
    this.applyStatusChangeWithDebounce(false);
  }

  /**
   * Apply status change with 1-second debounce
   * Prevents rapid status flipping from triggering multiple events
   * 
   * @private
   * @param {boolean} newStatus - The new online/offline status
   * @returns {void}
   */
  applyStatusChangeWithDebounce(newStatus) {
    // If status hasn't actually changed, no need to debounce
    if (newStatus === this.isOnline) {
      this.pendingStatus = null;
      return;
    }

    // Store the pending status
    this.pendingStatus = newStatus;

    // Clear existing debounce timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // Set new debounce timer (1 second)
    this.debounceTimer = setTimeout(() => {
      // Only apply if status is still pending (may have changed back)
      if (this.pendingStatus !== null && this.pendingStatus !== this.isOnline) {
        const oldStatus = this.isOnline;
        this.isOnline = this.pendingStatus;
        this.lastStatusChange = Date.now();
        this.pendingStatus = null;
        this.debounceTimer = null;

        console.log(
          `[NetworkStatusMonitor] Status changed: ${oldStatus ? 'online' : 'offline'} → ${this.isOnline ? 'online' : 'offline'}`
        );

        // Notify all subscribers
        this.notifySubscribers(oldStatus);
      }
    }, 1000);
  }

  /**
   * Get current online/offline status as string
   * 
   * @returns {string} "online" or "offline"
   */
  getStatus() {
    return this.isOnline ? 'online' : 'offline';
  }

  /**
   * Check if currently online
   * 
   * @returns {boolean}
   */
  isOnlineFn() {
    return this.isOnline;
  }

  /**
   * Check if currently offline
   * 
   * @returns {boolean}
   */
  isOfflineFn() {
    return !this.isOnline;
  }

  /**
   * Get time offline in milliseconds
   * Returns 0 if currently online
   * 
   * @returns {number} Milliseconds offline (0 if online)
   */
  getTimeOffline() {
    if (this.isOnline) {
      return 0;
    }
    return Date.now() - this.lastStatusChange;
  }

  /**
   * Subscribe to status change events
   * Callback will be called with (newStatus, oldStatus) when status changes
   * 
   * @param {Function} callback - Function to call on status change
   * @returns {Function} Unsubscribe function
   */
  subscribe(callback) {
    if (typeof callback !== 'function') {
      console.warn('[NetworkStatusMonitor] subscribe() requires a function callback');
      return () => {};
    }

    this.subscribers.push(callback);
    console.log(`[NetworkStatusMonitor] Subscriber added. Total subscribers: ${this.subscribers.length}`);

    // Return unsubscribe function
    return () => {
      this.unsubscribe(callback);
    };
  }

  /**
   * Unsubscribe from status change events
   * 
   * @param {Function} callback - The callback function to remove
   * @returns {void}
   */
  unsubscribe(callback) {
    const index = this.subscribers.indexOf(callback);
    if (index > -1) {
      this.subscribers.splice(index, 1);
      console.log(`[NetworkStatusMonitor] Subscriber removed. Total subscribers: ${this.subscribers.length}`);
    }
  }

  /**
   * Notify all subscribers of status change
   * 
   * @private
   * @param {boolean} oldStatus - Previous status (true = online, false = offline)
   * @returns {void}
   */
  notifySubscribers(oldStatus) {
    this.subscribers.forEach((callback) => {
      try {
        callback(this.getStatus(), oldStatus ? 'online' : 'offline');
      } catch (error) {
        console.error('[NetworkStatusMonitor] Error in subscriber callback:', error);
      }
    });
  }

  /**
   * Force status for testing purposes
   * Overrides actual network status detection
   * 
   * @param {string|boolean} status - "online"/"offline" or true/false
   * @returns {void}
   */
  forceStatus(status) {
    let newStatus;

    if (typeof status === 'string') {
      const lowerStatus = status.toLowerCase();
      if (lowerStatus === 'online') {
        newStatus = true;
      } else if (lowerStatus === 'offline') {
        newStatus = false;
      } else {
        console.warn('[NetworkStatusMonitor] forceStatus() requires "online"/"offline" or true/false');
        return;
      }
    } else if (typeof status === 'boolean') {
      newStatus = status;
    } else {
      console.warn('[NetworkStatusMonitor] forceStatus() requires "online"/"offline" or true/false');
      return;
    }

    // Store forced status
    this.forcedStatus = newStatus;

    // Apply the status immediately (bypass debounce for testing)
    if (newStatus !== this.isOnline) {
      const oldStatus = this.isOnline;
      this.isOnline = newStatus;
      this.lastStatusChange = Date.now();
      this.pendingStatus = null;

      // Clear any pending debounce
      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = null;
      }

      console.log(`[NetworkStatusMonitor] Status forced to: ${this.getStatus()}`);
      this.notifySubscribers(oldStatus);
    }
  }

  /**
   * Clear forced status (resume normal detection)
   * 
   * @returns {void}
   */
  clearForcedStatus() {
    this.forcedStatus = null;
    console.log('[NetworkStatusMonitor] Forced status cleared. Resuming normal detection.');
  }

  /**
   * Get detailed status information
   * 
   * @returns {Object} Status object with isOnline, status, since timestamp
   */
  getStatusInfo() {
    return {
      isOnline: this.isOnline,
      status: this.getStatus(),
      since: this.lastStatusChange,
      timeOffline: this.getTimeOffline(),
      isForcedStatus: this.forcedStatus !== null
    };
  }
}

// Export singleton instance
const networkStatusMonitor = new NetworkStatusMonitor();

export default networkStatusMonitor;
export { NetworkStatusMonitor };
