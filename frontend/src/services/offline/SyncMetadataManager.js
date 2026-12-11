import offlineDatabase from './OfflineDatabase';

/**
 * SyncMetadataManager - Tracks synchronization state for each report
 * 
 * This manager maintains metadata about report versioning and sync status,
 * including local and server version numbers, sync status transitions,
 * and conflict detection information.
 */
class SyncMetadataManager {
  constructor() {
    this.db = null;
  }

  /**
   * Initialize the manager
   * @async
   * @returns {Promise<void>}
   */
  async initialize() {
    this.db = offlineDatabase.getDatabase();
  }

  /**
   * Create metadata for a new report
   * @async
   * @param {string} reportId - UUID of the report
   * @param {Object} initialMetadata - Optional initial metadata values
   * @returns {Promise<void>}
   */
  async createMetadata(reportId, initialMetadata = {}) {
    try {
      const now = new Date().toISOString();
      
      // Create default metadata structure
      const metadata = {
        reportId,
        localVersionNumber: initialMetadata.localVersionNumber || 1,
        serverVersionNumber: initialMetadata.serverVersionNumber || 0,
        syncStatus: initialMetadata.syncStatus || 'pending_initial_sync',
        lastSyncedAt: initialMetadata.lastSyncedAt || null,
        hasConflict: initialMetadata.hasConflict || false,
        conflictFields: initialMetadata.conflictFields || [],
        lastModifiedAt: now,
        createdAt: now,
        updatedAt: now,
      };

      await this.db.metadata.add(metadata);
      console.log(`[SyncMetadataManager] Created metadata for report: ${reportId}`);
    } catch (error) {
      console.error(`[SyncMetadataManager] Failed to create metadata for ${reportId}:`, error);
      throw error;
    }
  }

  /**
   * Read metadata for a specific report
   * @async
   * @param {string} reportId - UUID of the report
   * @returns {Promise<Object|undefined>} Metadata object or undefined if not found
   */
  async readMetadata(reportId) {
    try {
      const metadata = await this.db.metadata.get(reportId);
      return metadata;
    } catch (error) {
      console.error(`[SyncMetadataManager] Failed to read metadata for ${reportId}:`, error);
      throw error;
    }
  }

  /**
   * Update metadata for a report
   * @async
   * @param {string} reportId - UUID of the report
   * @param {Object} updates - Object containing fields to update
   * @returns {Promise<void>}
   */
  async updateMetadata(reportId, updates) {
    try {
      const metadata = await this.db.metadata.get(reportId);
      
      if (!metadata) {
        throw new Error(`Metadata not found for report ${reportId}`);
      }

      // Apply updates
      Object.assign(metadata, updates, {
        updatedAt: new Date().toISOString(),
      });

      await this.db.metadata.put(metadata);
      console.log(`[SyncMetadataManager] Updated metadata for report: ${reportId}`);
    } catch (error) {
      console.error(`[SyncMetadataManager] Failed to update metadata for ${reportId}:`, error);
      throw error;
    }
  }

  /**
   * Get all metadata records
   * @async
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Array of all metadata objects
   */
  async getAllMetadata(options = {}) {
    try {
      let metadata = await this.db.metadata.toArray();
      
      // Filter by syncStatus if provided
      if (options.syncStatus) {
        metadata = metadata.filter(m => m.syncStatus === options.syncStatus);
      }

      // Sort by lastModifiedAt descending
      metadata = metadata.sort((a, b) => {
        const dateA = new Date(b.lastModifiedAt).getTime();
        const dateB = new Date(a.lastModifiedAt).getTime();
        return dateA - dateB;
      });

      return metadata;
    } catch (error) {
      console.error('[SyncMetadataManager] Failed to get all metadata:', error);
      throw error;
    }
  }

  /**
   * Get all reports with conflicts
   * @async
   * @returns {Promise<Array>} Array of metadata objects where hasConflict is true
   */
  async getConflictedReports() {
    try {
      const metadata = await this.db.metadata.toArray();
      return metadata.filter(m => m.hasConflict === true);
    } catch (error) {
      console.error('[SyncMetadataManager] Failed to get conflicted reports:', error);
      throw error;
    }
  }

  /**
   * Increment the local version number for a report
   * Called when a report is edited offline
   * @async
   * @param {string} reportId - UUID of the report
   * @returns {Promise<number>} The new local version number
   */
  async incrementLocalVersion(reportId) {
    try {
      const metadata = await this.db.metadata.get(reportId);
      
      if (!metadata) {
        throw new Error(`Metadata not found for report ${reportId}`);
      }

      metadata.localVersionNumber += 1;
      metadata.lastModifiedAt = new Date().toISOString();
      metadata.updatedAt = metadata.lastModifiedAt;

      await this.db.metadata.put(metadata);
      console.log(
        `[SyncMetadataManager] Incremented local version for ${reportId} to ${metadata.localVersionNumber}`
      );

      return metadata.localVersionNumber;
    } catch (error) {
      console.error(
        `[SyncMetadataManager] Failed to increment local version for ${reportId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Set the server version number for a report
   * Called after successful sync with server
   * @async
   * @param {string} reportId - UUID of the report
   * @param {number} versionNumber - The server version number
   * @returns {Promise<void>}
   */
  async setServerVersion(reportId, versionNumber) {
    try {
      const metadata = await this.db.metadata.get(reportId);
      
      if (!metadata) {
        throw new Error(`Metadata not found for report ${reportId}`);
      }

      metadata.serverVersionNumber = versionNumber;
      metadata.updatedAt = new Date().toISOString();

      await this.db.metadata.put(metadata);
      console.log(
        `[SyncMetadataManager] Set server version for ${reportId} to ${versionNumber}`
      );
    } catch (error) {
      console.error(
        `[SyncMetadataManager] Failed to set server version for ${reportId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Update the sync status for a report
   * @async
   * @param {string} reportId - UUID of the report
   * @param {string} status - New sync status
   * @returns {Promise<void>}
   */
  async updateSyncStatus(reportId, status) {
    try {
      const metadata = await this.db.metadata.get(reportId);
      
      if (!metadata) {
        throw new Error(`Metadata not found for report ${reportId}`);
      }

      metadata.syncStatus = status;
      metadata.updatedAt = new Date().toISOString();

      // Update lastSyncedAt if status is 'in_sync'
      if (status === 'in_sync') {
        metadata.lastSyncedAt = metadata.updatedAt;
      }

      await this.db.metadata.put(metadata);
      console.log(`[SyncMetadataManager] Updated sync status for ${reportId} to ${status}`);
    } catch (error) {
      console.error(
        `[SyncMetadataManager] Failed to update sync status for ${reportId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Mark a report as having a conflict
   * @async
   * @param {string} reportId - UUID of the report
   * @param {Array<string>} conflictingFields - Array of field names that have conflicts
   * @returns {Promise<void>}
   */
  async markConflict(reportId, conflictingFields = []) {
    try {
      const metadata = await this.db.metadata.get(reportId);
      
      if (!metadata) {
        throw new Error(`Metadata not found for report ${reportId}`);
      }

      metadata.hasConflict = true;
      metadata.conflictFields = conflictingFields;
      metadata.syncStatus = 'conflicted';
      metadata.updatedAt = new Date().toISOString();

      await this.db.metadata.put(metadata);
      console.log(
        `[SyncMetadataManager] Marked conflict for ${reportId} on fields: ${conflictingFields.join(', ')}`
      );
    } catch (error) {
      console.error(
        `[SyncMetadataManager] Failed to mark conflict for ${reportId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Resolve a conflict for a report
   * @async
   * @param {string} reportId - UUID of the report
   * @returns {Promise<void>}
   */
  async resolveConflict(reportId) {
    try {
      const metadata = await this.db.metadata.get(reportId);
      
      if (!metadata) {
        throw new Error(`Metadata not found for report ${reportId}`);
      }

      metadata.hasConflict = false;
      metadata.conflictFields = [];
      metadata.syncStatus = 'in_sync';
      metadata.updatedAt = new Date().toISOString();
      metadata.lastSyncedAt = metadata.updatedAt;

      await this.db.metadata.put(metadata);
      console.log(`[SyncMetadataManager] Resolved conflict for ${reportId}`);
    } catch (error) {
      console.error(
        `[SyncMetadataManager] Failed to resolve conflict for ${reportId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Get metadata with version info for API requests
   * @async
   * @param {string} reportId - UUID of the report
   * @returns {Promise<Object>} Metadata with version information for sync
   */
  async getMetadataForSync(reportId) {
    try {
      const metadata = await this.db.metadata.get(reportId);
      
      if (!metadata) {
        throw new Error(`Metadata not found for report ${reportId}`);
      }

      return {
        reportId: metadata.reportId,
        localVersionNumber: metadata.localVersionNumber,
        serverVersionNumber: metadata.serverVersionNumber,
        syncStatus: metadata.syncStatus,
        lastSyncedAt: metadata.lastSyncedAt,
        hasConflict: metadata.hasConflict,
        conflictFields: metadata.conflictFields,
        lastModifiedAt: metadata.lastModifiedAt,
      };
    } catch (error) {
      console.error(
        `[SyncMetadataManager] Failed to get metadata for sync for ${reportId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Check if a report has pending sync
   * @async
   * @param {string} reportId - UUID of the report
   * @returns {Promise<boolean>} True if report needs sync
   */
  async hasPendingSync(reportId) {
    try {
      const metadata = await this.db.metadata.get(reportId);
      
      if (!metadata) {
        throw new Error(`Metadata not found for report ${reportId}`);
      }

      // Report needs sync if it's not in_sync or not conflicted
      return metadata.syncStatus !== 'in_sync' && metadata.syncStatus !== 'conflicted';
    } catch (error) {
      console.error(
        `[SyncMetadataManager] Failed to check pending sync for ${reportId}:`,
        error
      );
      throw error;
    }
  }
}

// Export singleton instance
export default new SyncMetadataManager();
