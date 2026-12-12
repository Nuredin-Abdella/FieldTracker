const ReportRepository = require("../repositories/ReportRepository");
const ActivityLogRepository = require("../repositories/ActivityLogRepository");
const { levenshteinDistance } = require("../utils/tokenUtils");

class ReportService {
  static async createReport(reportData, userId) {
    // Add creator ID
    reportData.creatorId = userId;

    // Create report
    const report = await ReportRepository.create(reportData);

    // Log activity
    await ActivityLogRepository.create(
      report.id,
      "create",
      userId,
      reportData.deviceId,
      { networkStatus: reportData.networkStatus || "online" }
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

    // Check permissions (field_worker can only see own reports)
    if (userRole === "field_worker" && report.creator_id !== userId) {
      const err = new Error("Forbidden");
      err.code = "FORBIDDEN";
      throw err;
    }

    return this.formatReport(report);
  }

  static async listReports(filters = {}, userId, userRole, limit = 20, offset = 0) {
    // Field workers can only see their own reports
    if (userRole === "field_worker") {
      filters.creatorId = userId;
    }

    const reports = await ReportRepository.findAll(filters, limit, offset);
    const total = await ReportRepository.countAll(filters);

    return {
      reports: reports.map(r => this.formatReport(r)),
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

    // Permission check
    if (userRole === "field_worker" && report.creator_id !== userId) {
      const err = new Error("Forbidden");
      err.code = "FORBIDDEN";
      throw err;
    }

    // Add modifier ID
    updateData.lastModifierId = userId;

    // Update report
    const updated = await ReportRepository.update(reportId, updateData);

    // Log activity
    for (const [key, newValue] of Object.entries(updateData)) {
      if (key !== "lastModifierId") {
        const oldValue = report[key.replace(/([A-Z])/g, '_$1').toLowerCase()];
        await ActivityLogRepository.create(
          reportId,
          "update",
          userId,
          "unknown",
          {
            fieldModified: key,
            oldValue: String(oldValue),
            newValue: String(newValue)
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

    // Permission check
    if (userRole === "field_worker" && report.creator_id !== userId) {
      const err = new Error("Forbidden");
      err.code = "FORBIDDEN";
      throw err;
    }

    // Soft delete
    const deleted = await ReportRepository.softDelete(reportId, userId, reason);

    // Log activity
    await ActivityLogRepository.create(
      reportId,
      "delete",
      userId,
      "unknown",
      { newValue: reason }
    );

    return this.formatReport(deleted);
  }

  static async restoreReport(reportId, userId) {
    const restored = await ReportRepository.restore(reportId);

    if (!restored) {
      const err = new Error("Report not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    // Log activity
    await ActivityLogRepository.create(
      reportId,
      "update",
      userId,
      "unknown",
      {
        fieldModified: "is_deleted",
        oldValue: "true",
        newValue: "false"
      }
    );

    return this.formatReport(restored);
  }

  static async changeStatus(reportId, newStatus, userId, notes) {
    const report = await ReportRepository.findById(reportId);
    
    if (!report) {
      const err = new Error("Report not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    // Validate status transition
    const validTransitions = {
      open: ["in_progress", "invalid"],
      in_progress: ["resolved", "open"],
      resolved: ["open"],
      duplicate: ["open"],
      invalid: ["open"]
    };

    if (!validTransitions[report.status]?.includes(newStatus)) {
      const err = new Error(`Cannot transition from ${report.status} to ${newStatus}`);
      err.code = "CONFLICT";
      throw err;
    }

    // Update status
    const updated = await ReportRepository.update(reportId, {
      status: newStatus,
      lastModifierId: userId
    });

    // Add resolved timestamp
    if (newStatus === "resolved") {
      await ReportRepository.update(reportId, { resolutionNotes: notes });
    }

    // Log activity
    await ActivityLogRepository.create(
      reportId,
      "status_change",
      userId,
      "unknown",
      {
        fieldModified: "status",
        oldValue: report.status,
        newValue: newStatus
      }
    );

    return this.formatReport(updated);
  }

  static async getActivityLog(reportId, userId, userRole, limit = 50, offset = 0) {
    // Permission check - verify user can access this report
    const report = await ReportRepository.findById(reportId);
    
    if (!report) {
      const err = new Error("Report not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    // Field workers can only see activity for their own reports
    if (userRole === "field_worker" && report.creator_id !== userId) {
      const err = new Error("Forbidden");
      err.code = "FORBIDDEN";
      throw err;
    }

    const logs = await ActivityLogRepository.findByReportId(reportId, limit, offset);
    return logs.map(log => ({
      id: log.id,
      actionType: log.action_type,
      userId: log.user_id,
      timestamp: log.timestamp,
      fieldModified: log.field_modified,
      oldValue: log.old_value,
      newValue: log.new_value,
      description: this.formatActivityDescription(log),
      user: log.first_name || log.last_name || log.email ? {
        id: log.user_id,
        fullName: `${log.first_name || ''} ${log.last_name || ''}`.trim(),
        email: log.email
      } : null
    }));
  }

  static formatActivityDescription(log) {
    const { action_type, field_modified, old_value, new_value } = log;
    
    switch(action_type) {
      case 'create':
        return 'Report created';
      case 'update':
        return field_modified ? `Updated ${field_modified} from "${old_value}" to "${new_value}"` : 'Report updated';
      case 'delete':
        return 'Report deleted';
      case 'status_change':
        return `Status changed from "${old_value}" to "${new_value}"`;
      case 'sync':
        return 'Report synced';
      case 'conflict_resolution':
        return 'Conflict resolved';
      default:
        return action_type;
    }
  }

  static formatReport(report) {
    return {
      id: report.id,
      title: report.title,
      description: report.description,
      priority: report.priority,
      status: report.status,
      category: report.category,
      location: {
        lat: report.location_lat,
        lng: report.location_lng,
        address: report.location_address
      },
      creatorId: report.creator_id,
      lastModifierId: report.last_modifier_id,
      createdAt: report.created_at,
      modifiedAt: report.modified_at,
      serverVersionNumber: report.server_version_number,
      localVersionNumber: report.local_version_number,
      conflictFlag: report.conflict_flag,
      pendingSync: report.pending_sync
    };
  }
}

module.exports = ReportService;
