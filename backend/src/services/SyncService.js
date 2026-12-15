/**
 * SyncService
 * Handles bidirectional synchronization of field reports
 * Processes operation queues from clients with conflict detection,
 * database-backed idempotency, and duplicate prevention.
 */

const uuid = require("uuid");
const ReportRepository = require("../repositories/ReportRepository");
const ActivityLogRepository = require("../repositories/ActivityLogRepository");
const SyncMetadataRepository = require("../repositories/SyncMetadataRepository");
const ProcessedOperationRepository = require("../repositories/ProcessedOperationRepository");
const ReportService = require("./ReportService");
const { validateCategory } = require("../utils/categoryHelpers");
const { STATUS, validateStatusTransition } = require("../utils/statusHelpers");

class SyncService {
  /**
   * Process a batch of operations from a client
   * @param {Array} operations - Array of operations to process
   * @param {string} userId - ID of user performing sync
   * @param {string} userRole - Role of user performing sync
   * @param {string} deviceId - Client device ID
   * @returns {Promise<Object>}
   */
  static async processOperations(operations, userId, userRole = "field_worker", deviceId = "web") {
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

    for (const operation of operations) {
      try {
        const result = await this._processOperation(operation, userId, userRole, syncId, deviceId);
        results.push(result);

        if (result.status === "success") {
          successCount++;
        } else if (result.status === "conflict") {
          conflictCount++;
        } else {
          failureCount++;
        }
      } catch (error) {
        results.push({
          operationId: operation.id,
          status: "failure",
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
   * Process a single operation with idempotency check
   * @private
   */
  static async _processOperation(operation, userId, userRole, syncId, deviceId) {
    const operationId = operation.id || uuid.v4();
    const reportId = operation.reportId;
    const operationType = operation.operationType;
    const reportData = operation.reportData || operation.data || {};
    const idempotencyKey =
      operation.idempotencyKey || `${reportId}_${operationType}_${operationId}`;

    // Database-backed idempotency check
    const existingOp = await this._checkIdempotency(idempotencyKey, operationId);
    if (existingOp) {
      const savedPayload =
        typeof existingOp.response_payload === "string"
          ? JSON.parse(existingOp.response_payload)
          : existingOp.response_payload;

      return {
        ...savedPayload,
        operationId,
        reportId: existingOp.report_id || reportId,
        status: existingOp.result_status,
        serverVersion: existingOp.server_version ?? savedPayload?.serverVersion,
        idempotent: true,
        message: "Operation already processed (idempotent)"
      };
    }

    const normalizedOperation = {
      ...operation,
      id: operationId,
      reportData,
      idempotencyKey
    };

    let result;
    try {
      switch (operationType) {
        case "create":
          result = await this._processCreate(normalizedOperation, userId, syncId, deviceId);
          break;
        case "update":
          result = await this._processUpdate(normalizedOperation, userId, userRole, syncId, deviceId);
          break;
        case "delete":
          result = await this._processDelete(normalizedOperation, userId, userRole, syncId, deviceId);
          break;
        default:
          return {
            operationId,
            status: "failure",
            reportId,
            error: `Unknown operation type: ${operationType}`
          };
      }
    } catch (error) {
      result = {
        operationId,
        status: "failure",
        reportId,
        error: error.message
      };
    }

    // Persist idempotency record for deterministic retries on success/conflict
    if (result.status === "success" || result.status === "conflict") {
      try {
        await ProcessedOperationRepository.record({
          idempotencyKey,
          operationId,
          reportId: result.reportId || reportId,
          userId,
          operationType,
          resultStatus: result.status,
          serverVersion: result.serverVersion ?? null,
          responsePayload: result
        });
      } catch (recordErr) {
        // Non-fatal if record races; unique constraint protects against duplicates
        console.warn("[SyncService] Failed to record processed operation:", recordErr.message);
      }
    }

    return result;
  }

  /**
   * Process create operation
   * @private
   */
  static async _processCreate(operation, userId, syncId, deviceId) {
    const { id: operationId, reportData, reportId } = operation;

    if (!reportId) {
      return {
        operationId,
        status: "failure",
        reportId: null,
        error: "reportId is required for create sync"
      };
    }

    // Duplicate prevention by client-generated UUID
    const existingReport = await ReportRepository.findById(reportId);
    if (existingReport) {
      return {
        operationId,
        status: "success",
        reportId,
        message: "Report already exists (duplicate prevented)",
        serverVersion: existingReport.server_version_number,
        report: ReportService.formatReport(existingReport)
      };
    }

    // Validate required fields before DB insert
    const title = (reportData.title || "").trim();
    const description = (reportData.description || "").trim();
    if (title.length < 10 || title.length > 200) {
      return {
        operationId,
        status: "failure",
        reportId,
        error: "Title must be between 10 and 200 characters"
      };
    }
    if (description.length < 20 || description.length > 2000) {
      return {
        operationId,
        status: "failure",
        reportId,
        error: "Description must be between 20 and 2000 characters"
      };
    }
    const categoryCheck = validateCategory(reportData.category);
    if (!categoryCheck.valid) {
      return {
        operationId,
        status: "failure",
        reportId,
        error: categoryCheck.error
      };
    }

    const allowedCreateStatuses = [STATUS.DRAFT, STATUS.SUBMITTED];
    const requestedStatus = reportData.status || STATUS.SUBMITTED;
    const initialStatus = allowedCreateStatuses.includes(requestedStatus)
      ? requestedStatus
      : STATUS.SUBMITTED;

    const report = await ReportRepository.create({
      ...reportData,
      id: reportId,
      title,
      description,
      status: initialStatus,
      creatorId: userId,
      deviceId: reportData.deviceId || deviceId,
      createdNetworkStatus: reportData.createdNetworkStatus || "offline",
      serverVersionNumber: 1,
      localVersionNumber: operation.localVersionNumber || reportData.localVersionNumber || 1
    });

    await SyncMetadataRepository.create({
      report_id: reportId,
      local_version_number: operation.localVersionNumber || 1,
      server_version_number: 1,
      device_id: reportData.deviceId || deviceId,
      last_sync_at: new Date(),
      pending_sync: false
    });

    await ActivityLogRepository.create(
      reportId,
      "sync",
      userId,
      reportData.deviceId || deviceId,
      {
        syncId,
        syncStatus: "success",
        newValue: "create",
        networkStatus: "online"
      }
    );

    return {
      operationId,
      status: "success",
      reportId,
      serverVersion: report.server_version_number,
      report: ReportService.formatReport(report)
    };
  }

  /**
   * Process update operation
   * @private
   */
  static async _processUpdate(operation, userId, userRole, syncId, deviceId) {
    const { id: operationId, reportId, reportData, serverVersionNumber } = operation;

    const report = await ReportRepository.findById(reportId);
    if (!report) {
      return {
        operationId,
        status: "failure",
        reportId,
        error: "Report not found"
      };
    }

    if (userRole === "field_worker" && report.creator_id !== userId) {
      return {
        operationId,
        status: "failure",
        reportId,
        error: "Forbidden: cannot update another user's report"
      };
    }

    // Conflict detection
    const knownServerVersion =
      serverVersionNumber ?? operation.lastKnownServerVersionNumber ?? report.server_version_number;
    if (report.server_version_number > knownServerVersion) {
      await ActivityLogRepository.create(reportId, "sync", userId, deviceId, {
        syncId,
        syncStatus: "failed",
        newValue: "Version conflict detected",
        networkStatus: "online"
      });
      return {
        operationId,
        status: "conflict",
        reportId,
        serverVersion: report.server_version_number,
        conflict: {
          serverData: ReportService.formatReport(report),
          clientData: reportData,
          serverVersion: report.server_version_number,
          clientVersion: knownServerVersion
        },
        error: "Version conflict: server has newer version"
      };
    }

    if (reportData.status && reportData.status !== report.status) {
      const transition = validateStatusTransition(report.status, reportData.status, userRole);
      if (!transition.valid) {
        await ActivityLogRepository.create(reportId, "sync", userId, deviceId, {
          syncId,
          syncStatus: "failed",
          newValue: transition.error,
          networkStatus: "online"
        });
        return {
          operationId,
          status: "failure",
          reportId,
          error: transition.error
        };
      }
    }

    const updatedReport = await ReportRepository.update(reportId, {
      ...reportData,
      lastModifierId: userId,
      localVersionNumber: operation.localVersionNumber || report.local_version_number
    });

    await SyncMetadataRepository.update(reportId, {
      local_version_number: operation.localVersionNumber || updatedReport.local_version_number,
      server_version_number: updatedReport.server_version_number,
      last_sync_at: new Date(),
      pending_sync: false,
      device_id: deviceId
    });

    await ActivityLogRepository.create(
      reportId,
      "sync",
      userId,
      deviceId,
      {
        syncId,
        syncStatus: "success",
        newValue: "update",
        networkStatus: "online"
      }
    );

    return {
      operationId,
      status: "success",
      reportId,
      serverVersion: updatedReport.server_version_number,
      report: ReportService.formatReport(updatedReport)
    };
  }

  /**
   * Process delete operation
   * @private
   */
  static async _processDelete(operation, userId, userRole, syncId, deviceId) {
    const { id: operationId, reportId, serverVersionNumber } = operation;

    const report = await ReportRepository.findById(reportId);
    if (!report) {
      return {
        operationId,
        status: "success",
        reportId,
        message: "Report not found, treating as already deleted"
      };
    }

    if (userRole === "field_worker" && report.creator_id !== userId) {
      return {
        operationId,
        status: "failure",
        reportId,
        error: "Forbidden: cannot delete another user's report"
      };
    }

    const knownServerVersion =
      serverVersionNumber ?? operation.lastKnownServerVersionNumber ?? report.server_version_number;
    if (report.server_version_number > knownServerVersion) {
      return {
        operationId,
        status: "conflict",
        reportId,
        serverVersion: report.server_version_number,
        conflict: {
          serverData: ReportService.formatReport(report),
          clientData: null,
          serverVersion: report.server_version_number,
          clientVersion: knownServerVersion
        },
        error: "Version conflict: cannot delete outdated report version"
      };
    }

    await ReportRepository.softDelete(reportId, userId, "Deleted via sync");

    await ActivityLogRepository.create(
      reportId,
      "delete",
      userId,
      deviceId,
      {
        syncId,
        syncStatus: "success",
        newValue: "Deleted via sync",
        networkStatus: "online"
      }
    );

    return {
      operationId,
      status: "success",
      reportId,
      message: "Report soft deleted"
    };
  }

  /**
   * Resolve a synchronization conflict explicitly
   */
  static async resolveConflict(reportId, strategy, clientData, userId, userRole) {
    const report = await ReportRepository.findById(reportId);
    if (!report) {
      const err = new Error("Report not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    if (userRole === "field_worker" && report.creator_id !== userId) {
      const err = new Error("Forbidden");
      err.code = "FORBIDDEN";
      throw err;
    }

    let resolvedReport = report;
    if (strategy === "local_wins" || strategy === "merged") {
      resolvedReport = await ReportRepository.update(reportId, {
        ...(clientData || {}),
        lastModifierId: userId
      });
    }

    await SyncMetadataRepository.update(reportId, {
      server_version_number: resolvedReport.server_version_number,
      last_sync_at: new Date(),
      pending_sync: false
    });

    await ActivityLogRepository.create(
      reportId,
      "conflict_resolution",
      userId,
      "web",
      {
        newValue: strategy || "server_wins",
        networkStatus: "online"
      }
    );

    return ReportService.formatReport(resolvedReport);
  }

  /**
   * Check if operation has already been processed (idempotency)
   * @private
   */
  static async _checkIdempotency(idempotencyKey, operationId) {
    const byKey = await ProcessedOperationRepository.findByIdempotencyKey(idempotencyKey);
    if (byKey) return byKey;

    if (operationId) {
      const byOpId = await ProcessedOperationRepository.findByOperationId(operationId);
      if (byOpId) return byOpId;
    }

    return null;
  }
}

module.exports = SyncService;
