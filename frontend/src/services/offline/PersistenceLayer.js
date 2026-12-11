import offlineDatabase from './OfflineDatabase';

/**
 * Custom error class for persistence layer operations
 */
class PersistenceError extends Error {
  constructor(message, code, originalError = null) {
    super(message);
    this.name = 'PersistenceError';
    this.code = code;
    this.originalError = originalError;
  }
}

/**
 * ReportsPersistence - Handles all report CRUD operations
 */
class ReportsPersistence {
  /**
   * Create a new report
   * @async
   * @param {Object} report - Report object with client-generated UUID
   * @returns {Promise<string>} Report ID
   * @throws {PersistenceError}
   */
  async createReport(report) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Validate required fields
      if (!report.id) {
        throw new Error('Report must have an id field');
      }
      
      // Ensure timestamps are set
      if (!report.createdAt) {
        report.createdAt = new Date().toISOString();
      }
      if (!report.updatedAt) {
        report.updatedAt = report.createdAt;
      }
      
      // Ensure soft delete flag is false
      if (report.isDeleted === undefined) {
        report.isDeleted = false;
      }
      
      // Add the report to the store
      const id = await db.reports.add(report);
      
      console.log(`[ReportsPersistence] Created report: ${id}`);
      return id;
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new PersistenceError(
          'Storage quota exceeded while creating report',
          'QUOTA_EXCEEDED',
          error
        );
      }
      throw new PersistenceError(
        `Failed to create report: ${error.message}`,
        'CREATE_FAILED',
        error
      );
    }
  }

  /**
   * Read a single report by ID
   * @async
   * @param {string} reportId - UUID of report
   * @returns {Promise<Object|undefined>} Report object or undefined if not found
   * @throws {PersistenceError}
   */
  async readReport(reportId) {
    try {
      const db = offlineDatabase.getDatabase();
      const report = await db.reports.get(reportId);
      return report;
    } catch (error) {
      throw new PersistenceError(
        `Failed to read report ${reportId}: ${error.message}`,
        'READ_FAILED',
        error
      );
    }
  }

  /**
   * Update an existing report
   * @async
   * @param {Object} report - Report object with updates (must include id)
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async updateReport(report) {
    try {
      const db = offlineDatabase.getDatabase();
      
      if (!report.id) {
        throw new Error('Report must have an id field');
      }
      
      // Update the updatedAt timestamp
      report.updatedAt = new Date().toISOString();
      
      // Update the report in the store
      await db.reports.put(report);
      
      console.log(`[ReportsPersistence] Updated report: ${report.id}`);
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new PersistenceError(
          'Storage quota exceeded while updating report',
          'QUOTA_EXCEEDED',
          error
        );
      }
      throw new PersistenceError(
        `Failed to update report: ${error.message}`,
        'UPDATE_FAILED',
        error
      );
    }
  }

  /**
   * Delete a report (soft delete - marks as deleted)
   * @async
   * @param {string} reportId - UUID of report
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async deleteReport(reportId) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Get the report first
      const report = await db.reports.get(reportId);
      if (!report) {
        throw new Error(`Report ${reportId} not found`);
      }
      
      // Soft delete: mark as deleted with timestamp
      report.isDeleted = true;
      report.deletedAt = new Date().toISOString();
      report.updatedAt = report.deletedAt;
      
      // Update the report
      await db.reports.put(report);
      
      console.log(`[ReportsPersistence] Soft deleted report: ${reportId}`);
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete report ${reportId}: ${error.message}`,
        'DELETE_FAILED',
        error
      );
    }
  }

  /**
   * Get all reports except soft-deleted ones
   * @async
   * @param {Object} options - Query options (limit, offset, sortBy)
   * @returns {Promise<Array>} Array of report objects
   * @throws {PersistenceError}
   */
  async getAllReports(options = {}) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Get all reports, then filter out soft-deleted (isDeleted is not indexed)
      let reports = await db.reports.toArray();
      
      // Filter to exclude soft-deleted reports
      reports = reports.filter(r => !r.isDeleted);
      
      // Sort by createdAt descending (most recent first)
      reports = reports.sort((a, b) => {
        const dateA = new Date(b.createdAt).getTime();
        const dateB = new Date(a.createdAt).getTime();
        return dateA - dateB;
      });
      
      // Apply limit and offset if provided
      if (options.offset) {
        reports = reports.slice(options.offset);
      }
      if (options.limit) {
        reports = reports.slice(0, options.limit);
      }
      
      return reports;
    } catch (error) {
      throw new PersistenceError(
        `Failed to get all reports: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }

  /**
   * Get reports by user ID
   * @async
   * @param {string} userId - UUID of user
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Array of report objects
   * @throws {PersistenceError}
   */
  async getReportsByUserId(userId, options = {}) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Get all reports for this user that are not deleted
      let reports = await db.reports
        .where('userId')
        .equals(userId)
        .toArray();
      
      // Filter out soft-deleted reports
      reports = reports.filter(r => !r.isDeleted);
      
      // Sort by createdAt descending
      reports = reports.sort((a, b) => {
        const dateA = new Date(b.createdAt).getTime();
        const dateB = new Date(a.createdAt).getTime();
        return dateA - dateB;
      });
      
      // Apply limit and offset if provided
      if (options.offset) {
        reports = reports.slice(options.offset);
      }
      if (options.limit) {
        reports = reports.slice(0, options.limit);
      }
      
      return reports;
    } catch (error) {
      throw new PersistenceError(
        `Failed to get reports by user ${userId}: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }

  /**
   * Get reports by status
   * @async
   * @param {string} status - Report status (open, in_progress, closed)
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Array of report objects
   * @throws {PersistenceError}
   */
  async getReportsByStatus(status, options = {}) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Get all reports with this status that are not deleted
      let reports = await db.reports
        .where('status')
        .equals(status)
        .toArray();
      
      // Filter out soft-deleted reports
      reports = reports.filter(r => !r.isDeleted);
      
      // Sort by createdAt descending
      reports = reports.sort((a, b) => {
        const dateA = new Date(b.createdAt).getTime();
        const dateB = new Date(a.createdAt).getTime();
        return dateA - dateB;
      });
      
      // Apply limit and offset if provided
      if (options.offset) {
        reports = reports.slice(options.offset);
      }
      if (options.limit) {
        reports = reports.slice(0, options.limit);
      }
      
      return reports;
    } catch (error) {
      throw new PersistenceError(
        `Failed to get reports by status ${status}: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }

  /**
   * Get reports that are not synced (pending sync)
   * @async
   * @returns {Promise<Array>} Array of report objects with syncStatus !== 'in_sync'
   * @throws {PersistenceError}
   */
  async getReportsByNotSynced() {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Get all reports that don't have syncStatus = 'in_sync'
      const reports = await db.reports.toArray();
      
      return reports.filter(r => 
        r.syncStatus && r.syncStatus !== 'in_sync' && !r.isDeleted
      );
    } catch (error) {
      throw new PersistenceError(
        `Failed to get unsynced reports: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }

  /**
   * Get pending reports (those with syncStatus = "pending")
   * @async
   * @returns {Promise<Array>} Array of pending report objects
   * @throws {PersistenceError}
   */
  async getPendingReports() {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Get reports with syncStatus containing 'pending'
      const reports = await db.reports.toArray();
      
      return reports.filter(r =>
        r.syncStatus && r.syncStatus.includes('pending') && !r.isDeleted
      );
    } catch (error) {
      throw new PersistenceError(
        `Failed to get pending reports: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }
}

/**
 * DraftsPersistence - Handles all draft CRUD operations
 */
class DraftsPersistence {
  /**
   * Create a new draft
   * @async
   * @param {Object} draft - Draft object (auto-generate UUID if not provided)
   * @returns {Promise<string>} Draft ID
   * @throws {PersistenceError}
   */
  async createDraft(draft) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Ensure timestamps are set
      if (!draft.createdAt) {
        draft.createdAt = new Date().toISOString();
      }
      if (!draft.updatedAt) {
        draft.updatedAt = draft.createdAt;
      }
      if (!draft.lastAutoSaveAt) {
        draft.lastAutoSaveAt = draft.createdAt;
      }
      
      // Add the draft to the store
      const id = await db.drafts.add(draft);
      
      console.log(`[DraftsPersistence] Created draft: ${id}`);
      return id;
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new PersistenceError(
          'Storage quota exceeded while creating draft',
          'QUOTA_EXCEEDED',
          error
        );
      }
      throw new PersistenceError(
        `Failed to create draft: ${error.message}`,
        'CREATE_FAILED',
        error
      );
    }
  }

  /**
   * Read a draft by ID
   * @async
   * @param {string} draftId - UUID of draft
   * @returns {Promise<Object|undefined>} Draft object or undefined if not found
   * @throws {PersistenceError}
   */
  async readDraft(draftId) {
    try {
      const db = offlineDatabase.getDatabase();
      const draft = await db.drafts.get(draftId);
      return draft;
    } catch (error) {
      throw new PersistenceError(
        `Failed to read draft ${draftId}: ${error.message}`,
        'READ_FAILED',
        error
      );
    }
  }

  /**
   * Update a draft
   * @async
   * @param {Object} draft - Draft object with updates (must include id)
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async updateDraft(draft) {
    try {
      const db = offlineDatabase.getDatabase();
      
      if (!draft.id) {
        throw new Error('Draft must have an id field');
      }
      
      // Update timestamps
      draft.updatedAt = new Date().toISOString();
      if (!draft.lastAutoSaveAt) {
        draft.lastAutoSaveAt = draft.updatedAt;
      }
      
      // Update the draft in the store
      await db.drafts.put(draft);
      
      console.log(`[DraftsPersistence] Updated draft: ${draft.id}`);
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new PersistenceError(
          'Storage quota exceeded while updating draft',
          'QUOTA_EXCEEDED',
          error
        );
      }
      throw new PersistenceError(
        `Failed to update draft: ${error.message}`,
        'UPDATE_FAILED',
        error
      );
    }
  }

  /**
   * Delete a draft permanently
   * @async
   * @param {string} draftId - UUID of draft
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async deleteDraft(draftId) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Permanently delete the draft
      await db.drafts.delete(draftId);
      
      console.log(`[DraftsPersistence] Deleted draft: ${draftId}`);
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete draft ${draftId}: ${error.message}`,
        'DELETE_FAILED',
        error
      );
    }
  }

  /**
   * Get all drafts for a user
   * @async
   * @param {string} userId - UUID of user
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Array of draft objects
   * @throws {PersistenceError}
   */
  async getAllDrafts(userId, options = {}) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Get all drafts for this user
      let drafts = await db.drafts
        .where('userId')
        .equals(userId)
        .toArray();
      
      // Sort by updatedAt descending (most recently modified first)
      drafts = drafts.sort((a, b) => {
        const dateA = new Date(b.updatedAt).getTime();
        const dateB = new Date(a.updatedAt).getTime();
        return dateA - dateB;
      });
      
      // Apply limit and offset if provided
      if (options.offset) {
        drafts = drafts.slice(options.offset);
      }
      if (options.limit) {
        drafts = drafts.slice(0, options.limit);
      }
      
      return drafts;
    } catch (error) {
      throw new PersistenceError(
        `Failed to get all drafts: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }

  /**
   * Get drafts by user ID (alias for getAllDrafts)
   * @async
   * @param {string} userId - UUID of user
   * @returns {Promise<Array>} Array of draft objects
   * @throws {PersistenceError}
   */
  async getDraftsByUserId(userId) {
    return this.getAllDrafts(userId);
  }

  /**
   * Get drafts by status
   * @async
   * @param {string} status - Draft status value
   * @returns {Promise<Array>} Array of draft objects with matching status
   * @throws {PersistenceError}
   */
  async getDraftsByStatus(status) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Get all drafts and filter by status
      const drafts = await db.drafts.toArray();
      
      return drafts.filter(d => d.status === status).sort((a, b) => {
        const dateA = new Date(b.updatedAt).getTime();
        const dateB = new Date(a.updatedAt).getTime();
        return dateA - dateB;
      });
    } catch (error) {
      throw new PersistenceError(
        `Failed to get drafts by status: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }
}

/**
 * OperationsPersistence - Handles pending operation queue management
 */
class OperationsPersistence {
  /**
   * Add an operation to the queue
   * @async
   * @param {Object} operation - Operation object
   * @returns {Promise<string>} Operation ID
   * @throws {PersistenceError}
   */
  async addOperation(operation) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Ensure required fields
      if (!operation.id) {
        throw new Error('Operation must have an id field');
      }
      
      // Ensure timestamps
      if (!operation.timestamp) {
        operation.timestamp = new Date().toISOString();
      }
      
      // Ensure default status
      if (!operation.status) {
        operation.status = 'pending';
      }
      
      // Ensure retry count
      if (operation.retryCount === undefined) {
        operation.retryCount = 0;
      }
      
      // Add operation to queue
      const id = await db.operations.add(operation);
      
      console.log(`[OperationsPersistence] Added operation: ${id}`);
      return id;
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new PersistenceError(
          'Storage quota exceeded while adding operation',
          'QUOTA_EXCEEDED',
          error
        );
      }
      throw new PersistenceError(
        `Failed to add operation: ${error.message}`,
        'ADD_FAILED',
        error
      );
    }
  }

  /**
   * Get all pending operations in FIFO order
   * @async
   * @param {Object} options - Query options (reportId, operationType, limit)
   * @returns {Promise<Array>} Array of operations in FIFO order
   * @throws {PersistenceError}
   */
  async getOperations(options = {}) {
    try {
      const db = offlineDatabase.getDatabase();
      
      let operations;
      
      if (options.reportId) {
        // Get operations for a specific report
        operations = await db.operations
          .where('reportId')
          .equals(options.reportId)
          .toArray();
      } else {
        // Get all operations
        operations = await db.operations.toArray();
      }
      
      // Filter by operation type if specified
      if (options.operationType) {
        operations = operations.filter(op => op.operationType === options.operationType);
      }
      
      // Sort by createdAt ascending for FIFO ordering
      operations = operations.sort((a, b) => {
        const dateA = new Date(a.timestamp).getTime();
        const dateB = new Date(b.timestamp).getTime();
        return dateA - dateB;
      });
      
      // Apply limit if specified
      if (options.limit) {
        operations = operations.slice(0, options.limit);
      }
      
      return operations;
    } catch (error) {
      throw new PersistenceError(
        `Failed to get operations: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }

  /**
   * Remove an operation from the queue
   * @async
   * @param {string} operationId - UUID of operation
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async removeOperation(operationId) {
    try {
      const db = offlineDatabase.getDatabase();
      
      await db.operations.delete(operationId);
      
      console.log(`[OperationsPersistence] Removed operation: ${operationId}`);
    } catch (error) {
      throw new PersistenceError(
        `Failed to remove operation ${operationId}: ${error.message}`,
        'DELETE_FAILED',
        error
      );
    }
  }

  /**
   * Clear all operations (testing purposes)
   * @async
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async clearOperations() {
    try {
      const db = offlineDatabase.getDatabase();
      
      await db.operations.clear();
      
      console.log('[OperationsPersistence] Cleared all operations');
    } catch (error) {
      throw new PersistenceError(
        `Failed to clear operations: ${error.message}`,
        'CLEAR_FAILED',
        error
      );
    }
  }

  /**
   * Get count of pending operations
   * @async
   * @returns {Promise<number>} Count of operations
   * @throws {PersistenceError}
   */
  async getOperationCount() {
    try {
      const db = offlineDatabase.getDatabase();
      
      const count = await db.operations.count();
      return count;
    } catch (error) {
      throw new PersistenceError(
        `Failed to get operation count: ${error.message}`,
        'COUNT_FAILED',
        error
      );
    }
  }

  /**
   * Get operations by report ID
   * @async
   * @param {string} reportId - UUID of report
   * @returns {Promise<Array>} Array of operations for the report
   * @throws {PersistenceError}
   */
  async getOperationsByReportId(reportId) {
    try {
      const db = offlineDatabase.getDatabase();
      
      let operations = await db.operations
        .where('reportId')
        .equals(reportId)
        .toArray();
      
      // Sort by timestamp for FIFO ordering
      operations = operations.sort((a, b) => {
        const dateA = new Date(a.timestamp).getTime();
        const dateB = new Date(b.timestamp).getTime();
        return dateA - dateB;
      });
      
      return operations;
    } catch (error) {
      throw new PersistenceError(
        `Failed to get operations for report ${reportId}: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }

  /**
   * Update operation status
   * @async
   * @param {string} operationId - UUID of operation
   * @param {string} status - New status value
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async updateOperationStatus(operationId, status) {
    try {
      const db = offlineDatabase.getDatabase();
      
      const operation = await db.operations.get(operationId);
      if (!operation) {
        throw new Error(`Operation ${operationId} not found`);
      }
      
      operation.status = status;
      await db.operations.put(operation);
      
      console.log(`[OperationsPersistence] Updated operation ${operationId} status to ${status}`);
    } catch (error) {
      throw new PersistenceError(
        `Failed to update operation status: ${error.message}`,
        'UPDATE_FAILED',
        error
      );
    }
  }
}

/**
 * MetadataPersistence - Handles sync metadata tracking
 */
class MetadataPersistence {
  /**
   * Create sync metadata for a report
   * @async
   * @param {string} reportId - UUID of report
   * @param {Object} metadata - Metadata object
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async createMetadata(reportId, metadata) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Ensure required fields
      metadata.reportId = reportId;
      
      if (!metadata.createdAt) {
        metadata.createdAt = new Date().toISOString();
      }
      if (!metadata.updatedAt) {
        metadata.updatedAt = metadata.createdAt;
      }
      
      // Set defaults
      if (metadata.localVersionNumber === undefined) {
        metadata.localVersionNumber = 1;
      }
      if (metadata.serverVersionNumber === undefined) {
        metadata.serverVersionNumber = 0;
      }
      if (!metadata.syncStatus) {
        metadata.syncStatus = 'pending_initial_sync';
      }
      if (metadata.hasConflict === undefined) {
        metadata.hasConflict = false;
      }
      if (metadata.pendingOperationCount === undefined) {
        metadata.pendingOperationCount = 0;
      }
      
      // Add metadata
      await db.metadata.add(metadata);
      
      console.log(`[MetadataPersistence] Created metadata for report: ${reportId}`);
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new PersistenceError(
          'Storage quota exceeded while creating metadata',
          'QUOTA_EXCEEDED',
          error
        );
      }
      throw new PersistenceError(
        `Failed to create metadata: ${error.message}`,
        'CREATE_FAILED',
        error
      );
    }
  }

  /**
   * Read metadata for a report
   * @async
   * @param {string} reportId - UUID of report
   * @returns {Promise<Object|undefined>} Metadata object or undefined
   * @throws {PersistenceError}
   */
  async readMetadata(reportId) {
    try {
      const db = offlineDatabase.getDatabase();
      
      const metadata = await db.metadata.get(reportId);
      return metadata;
    } catch (error) {
      throw new PersistenceError(
        `Failed to read metadata for report ${reportId}: ${error.message}`,
        'READ_FAILED',
        error
      );
    }
  }

  /**
   * Update metadata
   * @async
   * @param {Object} metadata - Metadata object with updates (must include reportId)
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async updateMetadata(metadata) {
    try {
      const db = offlineDatabase.getDatabase();
      
      if (!metadata.reportId) {
        throw new Error('Metadata must have a reportId field');
      }
      
      // Update timestamp
      metadata.updatedAt = new Date().toISOString();
      
      // Update the metadata
      await db.metadata.put(metadata);
      
      console.log(`[MetadataPersistence] Updated metadata for report: ${metadata.reportId}`);
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new PersistenceError(
          'Storage quota exceeded while updating metadata',
          'QUOTA_EXCEEDED',
          error
        );
      }
      throw new PersistenceError(
        `Failed to update metadata: ${error.message}`,
        'UPDATE_FAILED',
        error
      );
    }
  }

  /**
   * Get all metadata
   * @async
   * @param {Object} options - Query options (syncStatus, limit)
   * @returns {Promise<Array>} Array of metadata objects
   * @throws {PersistenceError}
   */
  async getAllMetadata(options = {}) {
    try {
      const db = offlineDatabase.getDatabase();
      
      let metadataList = await db.metadata.toArray();
      
      // Filter by sync status if specified
      if (options.syncStatus) {
        metadataList = metadataList.filter(m => m.syncStatus === options.syncStatus);
      }
      
      // Apply limit if specified
      if (options.limit) {
        metadataList = metadataList.slice(0, options.limit);
      }
      
      return metadataList;
    } catch (error) {
      throw new PersistenceError(
        `Failed to get all metadata: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }

  /**
   * Get reports with conflicts
   * @async
   * @returns {Promise<Array>} Array of metadata objects with hasConflict = true
   * @throws {PersistenceError}
   */
  async getConflictedReports() {
    try {
      const db = offlineDatabase.getDatabase();
      
      const conflictedMetadata = await db.metadata
        .where('syncStatus')
        .equals('conflict')
        .toArray();
      
      return conflictedMetadata;
    } catch (error) {
      throw new PersistenceError(
        `Failed to get conflicted reports: ${error.message}`,
        'GET_FAILED',
        error
      );
    }
  }

  /**
   * Increment local version number for a report
   * @async
   * @param {string} reportId - UUID of report
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async incrementLocalVersion(reportId) {
    try {
      const db = offlineDatabase.getDatabase();
      
      const metadata = await db.metadata.get(reportId);
      if (!metadata) {
        throw new Error(`Metadata for report ${reportId} not found`);
      }
      
      metadata.localVersionNumber += 1;
      metadata.updatedAt = new Date().toISOString();
      
      await db.metadata.put(metadata);
      
      console.log(`[MetadataPersistence] Incremented local version for report ${reportId} to ${metadata.localVersionNumber}`);
    } catch (error) {
      throw new PersistenceError(
        `Failed to increment local version: ${error.message}`,
        'UPDATE_FAILED',
        error
      );
    }
  }

  /**
   * Update sync status for a report
   * @async
   * @param {string} reportId - UUID of report
   * @param {string} syncStatus - New sync status
   * @returns {Promise<void>}
   * @throws {PersistenceError}
   */
  async updateSyncStatus(reportId, syncStatus) {
    try {
      const db = offlineDatabase.getDatabase();
      
      const metadata = await db.metadata.get(reportId);
      if (!metadata) {
        throw new Error(`Metadata for report ${reportId} not found`);
      }
      
      metadata.syncStatus = syncStatus;
      metadata.updatedAt = new Date().toISOString();
      
      await db.metadata.put(metadata);
      
      console.log(`[MetadataPersistence] Updated sync status for report ${reportId} to ${syncStatus}`);
    } catch (error) {
      throw new PersistenceError(
        `Failed to update sync status: ${error.message}`,
        'UPDATE_FAILED',
        error
      );
    }
  }
}

/**
 * PersistenceLayer - Main persistence layer singleton
 * Provides access to all CRUD operations through organized sub-services
 */
class PersistenceLayer {
  constructor() {
    this.reports = new ReportsPersistence();
    this.drafts = new DraftsPersistence();
    this.operations = new OperationsPersistence();
    this.metadata = new MetadataPersistence();
  }

  /**
   * Execute a transaction across multiple stores
   * @async
   * @param {Function} callback - Callback function that performs operations
   * @returns {Promise<any>} Result from callback
   * @throws {PersistenceError}
   */
  async executeTransaction(callback) {
    try {
      const db = offlineDatabase.getDatabase();
      
      // Use Dexie's transaction method with proper syntax
      return await db.transaction(
        'readwrite',
        db.reports,
        db.drafts,
        db.operations,
        db.metadata,
        () => callback(this)
      );
    } catch (error) {
      throw new PersistenceError(
        `Transaction failed: ${error.message}`,
        'TRANSACTION_FAILED',
        error
      );
    }
  }
}

// Export singleton instance
const persistenceLayer = new PersistenceLayer();

export default persistenceLayer;
export {
  PersistenceLayer,
  PersistenceError,
  ReportsPersistence,
  DraftsPersistence,
  OperationsPersistence,
  MetadataPersistence
};
