/**
 * SyncService
 * Handles bidirectional synchronization of field reports
 * Processes operation queues from clients with conflict detection and duplicate prevention
 */

const uuid = require('uuid');
const ReportRepository = require('../repositories/ReportRepository');
const ActivityLogRepository = require('../repositories/ActivityLogRepository');
const SyncMetadataRepository = require('../repositories/SyncMetadataRepository');

class SyncService {
  /**
   * Process a batch of operations from a client
   * @param {Array} operations - Array of operations to process
   * @param {string} userId - ID of user performing sync
   * @returns {Promise<Object>} - Sync result with detailed status for each operation
   */
  static async processOperations(operations, userId) {
    if (!Array.isArray(operations) || operations.length === 0) {
      return {
        success: true,
        data: {
          syncId: uuid.v4(),
          processedCount: 0,
          successCount: 0,
          conflictCount: 0,
          failureCount: 0,
          results: []
        }
      };
    }

    const syncId = uuid.v4();
    const results = [];
    let successCount = 0;
    let conflictCount = 0;
    let failureCount = 0;

    // Process each operation in sequence to maintain data consistency
    for (const operation of operations) {
      try {
        const result = await this._processOperation(operation, userId, syncId);
        results.push(result);

        if (result.status === 'success') {
          successCount++;
        } else if (result.status === 'conflict') {
          conflictCount++;
        } else if (result.status === 'failure') {
          failureCount++;
        }
      } catch (error) {
        results.push({
          operationId: operation.id,
          status: 'failure',
          reportId: operation.reportId,
          error: error.message
        });
        failureCount++;
      }
    }

    return {
      success: true,
      data: {
        syncId,
        processedCount: operations.length,
        successCount,
        conflictCount,
        failureCount,
        results
      }
    };
  }

  /**
   * Process a single operation
   * @private
   */
  static async _processOperation(operation, userId, syncId) {
    const { id: operationId, reportId, operationType, reportData, localVersionNumber, serverVersionNumber, idempotencyKey } = operation;

    // Check for duplicate operation (idempotency)
    const existingOp = await this._checkIdempotency(idempotencyKey, operationId);
    if (existingOp) {
      return {
        operationId,
        status: 'success',
        reportId: existingOp.reportId,
        message: 'Operation already processed (idempotent)',
        serverVersion: existingOp.serverVersionNumber
      };
    }

    try {
      switch (operationType) {
        case 'create':
          return await this._processCreate(operation, userId, syncId);
        case 'update':
          return await this._processUpdate(operation, userId, syncId);
        case 'delete':
          return await this._processDelete(operation, userId, syncId);
        default:
          return {
            operationId,
            status: 'failure',
            reportId,
            error: `Unknown operation type: ${operationType}`
          };
      }
    } catch (error) {
      return {
        operationId,
        status: 'failure',
        reportId,
        error: error.message
      };
    }
  }

  /**
   * Process create operation
   * @private
   */
  static async _processCreate(operation, userId, syncId) {
    const { id: operationId, reportData, reportId } = operation;

    // Check if report already exists (duplicate prevention)
    const existingReport = await ReportRepository.findById(reportId);
    if (existingReport) {
      return {
        operationId,
        status: 'success',
        reportId,
        message: 'Report already exists (duplicate prevented)',
        serverVersion: existingReport.server_version_number
      };
    }

    // Create report
    const report = await ReportRepository.create({
      id: reportId,
      ...reportData,
      creator_id: userId,
      server_version_number: 1,
      local_version_number: 1
    });

    // Update sync metadata
    await SyncMetadataRepository.create({
      report_id: reportId,
      local_version_number: 1,
      server_version_number: 1,
      sync_status: 'synced',
      last_synced_at: new Date(),
      has_conflict: false
    });

    // Log activity
    await ActivityLogRepository.create(
      reportId,
      'sync',
      userId,
      'sync',
      { syncId, action: 'create', message: 'Report created via sync' }
    );

    return {
      operationId,
      status: 'success',
      reportId,
      serverVersion: 1
    };
  }

  /**
   * Process update operation
   * @private
   */
  static async _processUpdate(operation, userId, syncId) {
    const { id: operationId, reportId, reportData, serverVersionNumber } = operation;

    // Get current report
    const report = await ReportRepository.findById(reportId);
    if (!report) {
      return {
        operationId,
        status: 'failure',
        reportId,
        error: 'Report not found'
      };
    }

    // Detect conflict: check if server version is newer than client's last known version
    if (report.server_version_number > serverVersionNumber) {
      return {
        operationId,
        status: 'conflict',
        reportId,
        conflict: {
          serverData: report,
          clientData: reportData,
          serverVersion: report.server_version_number,
          clientVersion: serverVersionNumber
        },
        error: 'Version conflict: server has newer version'
      };
    }

    // Update report
    const updatedReport = await ReportRepository.update(reportId, {
      ...reportData,
      last_modifier_id: userId,
      server_version_number: report.server_version_number + 1,
      modified_at: new Date()
    });

    // Update sync metadata
    await SyncMetadataRepository.update(reportId, {
      server_version_number: report.server_version_number + 1,
      last_synced_at: new Date(),
      has_conflict: false,
      sync_status: 'synced'
    });

    // Log activity
    await ActivityLogRepository.create(
      reportId,
      'sync',
      userId,
      'sync',
      { syncId, action: 'update', message: 'Report updated via sync' }
    );

    return {
      operationId,
      status: 'success',
      reportId,
      serverVersion: updatedReport.server_version_number
    };
  }

  /**
   * Process delete operation
   * @private
   */
  static async _processDelete(operation, userId, syncId) {
    const { id: operationId, reportId, serverVersionNumber } = operation;

    // Get current report
    const report = await ReportRepository.findById(reportId);
    if (!report) {
      return {
        operationId,
        status: 'success',
        reportId,
        message: 'Report not found, treating as already deleted'
      };
    }

    // Detect conflict
    if (report.server_version_number > serverVersionNumber) {
      return {
        operationId,
        status: 'conflict',
        reportId,
        error: 'Version conflict: cannot delete outdated report version'
      };
    }

    // Soft delete
    const deletedReport = await ReportRepository.softDelete(reportId, userId, 'Deleted via sync');

    // Log activity
    await ActivityLogRepository.create(
      reportId,
      'delete',
      userId,
      'sync',
      { syncId, action: 'delete', message: 'Report deleted via sync' }
    );

    return {
      operationId,
      status: 'success',
      reportId,
      message: 'Report soft deleted'
    };
  }

  /**
   * Check if operation has already been processed (idempotency)
   * @private
   */
  static async _checkIdempotency(idempotencyKey, operationId) {
    // In a production system, you would check a processed_operations table
    // or similar. For now, returning null means not yet processed.
    // This should be implemented based on your database design.
    return null;
  }
}

module.exports = SyncService;
