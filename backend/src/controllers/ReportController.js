const ReportService = require("../services/ReportService");

class ReportController {
  static async createReport(req, res, next) {
    try {
      const userId = req.user.id;
      const reportData = req.validatedBody;

      const report = await ReportService.createReport(reportData, userId);

      res.status(201).json({
        success: true,
        data: report,
        message: "Report created successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async getReport(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;

      const report = await ReportService.getReport(id, userId, userRole);

      res.json({
        success: true,
        data: report,
        message: "Report retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async listReports(req, res, next) {
    try {
      const userId = req.user.id;
      const userRole = req.user.role;
      const { status, priority, search, limit = 20, offset = 0 } = req.query;

      const filters = {};
      if (status) filters.status = status;
      if (priority) filters.priority = priority;
      if (search) filters.search = search;

      const result = await ReportService.listReports(
        filters,
        userId,
        userRole,
        Math.min(parseInt(limit), 100),
        parseInt(offset)
      );

      res.json({
        success: true,
        data: result,
        message: "Reports retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateReport(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;
      const updateData = req.validatedBody;

      const report = await ReportService.updateReport(id, updateData, userId, userRole);

      res.json({
        success: true,
        data: report,
        message: "Report updated successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteReport(req, res, next) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const userId = req.user.id;
      const userRole = req.user.role;

      const report = await ReportService.deleteReport(id, userId, userRole, reason);

      res.json({
        success: true,
        data: report,
        message: "Report deleted successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async restoreReport(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const report = await ReportService.restoreReport(id, userId);

      res.json({
        success: true,
        data: report,
        message: "Report restored successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async changeStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      const userId = req.user.id;

      const report = await ReportService.changeStatus(id, status, userId, notes);

      res.json({
        success: true,
        data: report,
        message: "Status changed successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async getActivityLog(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;
      const { limit = 50, offset = 0 } = req.query;

      const logs = await ReportService.getActivityLog(id, userId, userRole, Math.min(parseInt(limit), 100), parseInt(offset));

      res.json({
        success: true,
        data: logs,
        message: "Activity log retrieved"
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ReportController;
