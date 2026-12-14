const ReportRepository = require("../repositories/ReportRepository");
const ActivityLogRepository = require("../repositories/ActivityLogRepository");
const {
  STATUS,
  validateStatusTransition,
  requiresTransitionReason,
  canChangeStatus
} = require("../utils/statusHelpers");
const { validateCategory } = require("../utils/categoryHelpers");

class ReportService {
  static async createReport(reportData, userId) {
    const categoryCheck = validateCategory(reportData.category);
    if (!categoryCheck.valid) {
      const err = new Error(categoryCheck.error);
      err.isJoi = true;
      err.details = [{ field: "category", message: categoryCheck.error }];
      throw err;
    }

    const payload = {
      ...reportData,
      creatorId: userId,
      status: reportData.status || STATUS.DRAFT
    };

    const report = await ReportRepository.create(payload);

    await ActivityLogRepository.create(
      report.id,
      "create",
      userId,
      reportData.deviceId || "web",
      {
        newValue: report.status,
        networkStatus: reportData.createdNetworkStatus || reportData.networkStatus || "online"
      }
    );

    return this.formatReport(report);
  }

  static async getReport(reportId, userId, userRole) {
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

    return this.formatReport(report);
  }

  static async listReports(filters = {}, userId, userRole, limit = 20, offset = 0) {
    const scopedFilters = { ...filters };
    if (userRole === "field_worker") {
      scopedFilters.creatorId = userId;
    }

    const reports = await ReportRepository.findAll(scopedFilters, limit, offset);
    const total = await ReportRepository.countAll(scopedFilters);

    return {
      reports: reports.map((r) => this.formatReport(r)),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    };
  }

  static async updateReport(reportId, updateData, userId, userRole) {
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

    if (updateData.category !== undefined) {
      const categoryCheck = validateCategory(updateData.category);
      if (!categoryCheck.valid) {
        const err = new Error(categoryCheck.error);
        err.isJoi = true;
        err.details = [{ field: "category", message: categoryCheck.error }];
        throw err;
      }
    }

    // If status is included in update, enforce workflow and role permissions
    if (updateData.status !== undefined && updateData.status !== report.status) {
      return this.changeStatus(reportId, updateData.status, userId, userRole, updateData.notes, updateData);
    }

    const cleanUpdates = { ...updateData, lastModifierId: userId };
    delete cleanUpdates.status;
    delete cleanUpdates.notes;

    const updated = await ReportRepository.update(reportId, cleanUpdates);

    for (const [key, newValue] of Object.entries(cleanUpdates)) {
      if (key !== "lastModifierId" && newValue !== undefined) {
        const snakeKey = key.replace(/([A-Z])/g, "_$1").toLowerCase();
        const oldValue = report[snakeKey];
        await ActivityLogRepository.create(
          reportId,
          "update",
          userId,
          "web",
          {
            fieldModified: key,
            oldValue: oldValue !== undefined && oldValue !== null ? String(oldValue) : "",
            newValue: typeof newValue === "object" ? JSON.stringify(newValue) : String(newValue)
          }
        );
      }
    }

    return this.formatReport(updated);
  }

  static async deleteReport(reportId, userId, userRole, reason) {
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

    const deleted = await ReportRepository.softDelete(reportId, userId, reason);

    await ActivityLogRepository.create(
      reportId,
      "delete",
      userId,
      "web",
      { newValue: reason || "Deleted" }
    );

    return this.formatReport(deleted);
  }

  static async restoreReport(reportId, userId, userRole) {
    if (userRole === "field_worker") {
      const err = new Error("Forbidden");
      err.code = "FORBIDDEN";
      throw err;
    }

    const restored = await ReportRepository.restore(reportId);

    if (!restored) {
      const err = new Error("Report not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    await ActivityLogRepository.create(
      reportId,
      "update",
      userId,
      "web",
      {
        fieldModified: "is_deleted",
        oldValue: "true",
        newValue: "false"
      }
    );

    return this.formatReport(restored);
  }

  static async changeStatus(reportId, newStatus, userId, userRole = "field_worker", notes = "", extraUpdates = {}) {
    const report = await ReportRepository.findById(reportId);

    if (!report) {
      const err = new Error("Report not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    if (!canChangeStatus(userRole, report.creator_id, userId)) {
      const err = new Error("Forbidden");
      err.code = "FORBIDDEN";
      throw err;
    }

    const transition = validateStatusTransition(report.status, newStatus, userRole);
    if (!transition.valid) {
      const err = new Error(transition.error);
      err.code = transition.code || "CONFLICT";
      if (transition.code === "VALIDATION_ERROR") {
        err.isJoi = true;
        err.details = [{ field: "status", message: transition.error }];
      }
      throw err;
    }

    const trimmedNotes = typeof notes === "string" ? notes.trim() : "";
    if (requiresTransitionReason(report.status, newStatus) && !trimmedNotes) {
      const actionLabel = newStatus === STATUS.REJECTED ? "rejection" : "reopening";
      const err = new Error(`A reason is required for ${actionLabel}`);
      err.isJoi = true;
      err.details = [{ field: "notes", message: `A reason is required for ${actionLabel}` }];
      throw err;
    }

    const updatePayload = {
      ...extraUpdates,
      status: newStatus,
      lastModifierId: userId
    };
    delete updatePayload.notes;

    if (newStatus === STATUS.RESOLVED) {
      updatePayload.resolvedAt = new Date().toISOString();
      if (trimmedNotes) {
        updatePayload.resolutionNotes = trimmedNotes;
      }
    } else if (report.status === STATUS.RESOLVED && newStatus === STATUS.IN_PROGRESS) {
      // Preserve previous resolution history in resolution_notes while appending reopen context
      const previousResolution = report.resolution_notes
        ? `Previous resolution (${report.resolved_at ? new Date(report.resolved_at).toISOString() : "prior"}): ${report.resolution_notes}`
        : "";
      const reopenEntry = `Reopened: ${trimmedNotes}`;
      updatePayload.resolutionNotes = previousResolution
        ? `${previousResolution}\n${reopenEntry}`
        : reopenEntry;
    } else if (newStatus === STATUS.REJECTED && trimmedNotes) {
      updatePayload.resolutionNotes = `Rejected: ${trimmedNotes}`;
    }

    const updated = await ReportRepository.update(reportId, updatePayload);

    const newLogValue = trimmedNotes
      ? `${newStatus} (${trimmedNotes})`
      : newStatus;

    await ActivityLogRepository.create(
      reportId,
      "status_change",
      userId,
      "web",
      {
        fieldModified: "status",
        oldValue: report.status,
        newValue: newLogValue
      }
    );

    return this.formatReport(updated);
  }

  static async getActivityLog(reportId, userId, userRole, limit = 50, offset = 0) {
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

    const logs = await ActivityLogRepository.findByReportId(reportId, limit, offset);
    return logs.map((log) => this.formatActivityLog(log));
  }

  static async getAllActivityLogs(userId, userRole, { actionType, limit = 50, offset = 0 } = {}) {
    const logs = await ActivityLogRepository.findAll({
      userId,
      userRole,
      actionType,
      limit,
      offset
    });
    return logs.map((log) => this.formatActivityLog(log));
  }

  static formatActivityLog(log) {
    return {
      id: log.id,
      reportId: log.report_id,
      reportTitle: log.report_title || null,
      reportStatus: log.report_status || null,
      actionType: log.action_type,
      userId: log.user_id,
      timestamp: log.timestamp,
      fieldModified: log.field_modified,
      oldValue: log.old_value,
      newValue: log.new_value,
      syncId: log.sync_id || null,
      syncStatus: log.sync_status || null,
      networkStatus: log.network_status || "online",
      description: this.formatActivityDescription(log),
      user:
        log.first_name || log.last_name || log.email
          ? {
              id: log.user_id,
              fullName: `${log.first_name || ""} ${log.last_name || ""}`.trim() || log.email,
              email: log.email
            }
          : null
    };
  }

  static formatActivityDescription(log) {
    const { action_type, field_modified, old_value, new_value, sync_status } = log;

    switch (action_type) {
      case "create":
        return "Report created";
      case "update":
        return field_modified
          ? `Updated ${field_modified} from "${old_value}" to "${new_value}"`
          : "Report updated";
      case "delete":
        return "Report deleted";
      case "status_change":
        return `Status changed from "${old_value}" to "${new_value}"`;
      case "sync":
        return sync_status === "failed"
          ? `Sync failed: ${new_value || "Unknown error"}`
          : `Report synced${new_value ? `: ${new_value}` : ""}`;
      case "conflict_resolution":
        return `Conflict resolved (${new_value || "manual"})`;
      default:
        return action_type;
    }
  }

  static formatReport(report) {
    const creatorFullName = [report.creator_first_name, report.creator_last_name]
      .filter(Boolean)
      .join(" ")
      .trim();

    return {
      id: report.id,
      title: report.title,
      description: report.description,
      priority: report.priority,
      status: report.status,
      category: report.category,
      location: {
        lat: report.location_lat !== null && report.location_lat !== undefined ? Number(report.location_lat) : null,
        lng: report.location_lng !== null && report.location_lng !== undefined ? Number(report.location_lng) : null,
        address: report.location_address || null
      },
      creatorId: report.creator_id,
      creator: report.creator_id
        ? {
            id: report.creator_id,
            email: report.creator_email || null,
            firstName: report.creator_first_name || null,
            lastName: report.creator_last_name || null,
            fullName: creatorFullName || report.creator_email || "Field Worker"
          }
        : null,
      lastModifierId: report.last_modifier_id,
      assignedTo: report.assigned_to || null,
      assignedUser: report.assigned_to
        ? {
            id: report.assigned_to,
            email: report.assigned_email || null,
            role: report.assigned_role || null,
            fullName:
              [report.assigned_first_name, report.assigned_last_name].filter(Boolean).join(" ").trim() ||
              report.assigned_email ||
              "Assigned User"
          }
        : null,
      createdAt: report.created_at,
      modifiedAt: report.modified_at,
      resolvedAt: report.resolved_at || null,
      resolutionNotes: report.resolution_notes || null,
      createdNetworkStatus: report.created_network_status || "online",
      deviceId: report.created_device_id || null,
      serverVersionNumber: report.server_version_number,
      localVersionNumber: report.local_version_number,
      conflictFlag: report.conflict_flag,
      pendingSync: report.pending_sync
    };
  }
}

module.exports = ReportService;
