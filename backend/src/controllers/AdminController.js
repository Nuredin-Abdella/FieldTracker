const AdminService = require("../services/AdminService");

class AdminController {
  static async getDashboardStats(req, res, next) {
    try {
      const stats = await AdminService.getDashboardStats();
      res.json({
        success: true,
        data: stats,
        message: "Dashboard statistics retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async getRecentUsers(req, res, next) {
    try {
      const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 8, 1), 50);
      const users = await AdminService.getRecentUsers(limit);
      res.json({
        success: true,
        data: users,
        message: "Recent users retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async getRecentActivity(req, res, next) {
    try {
      const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 15, 1), 50);
      const activity = await AdminService.getRecentActivity(limit);
      res.json({
        success: true,
        data: activity,
        message: "Recent activity retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async listUsers(req, res, next) {
    try {
      const { search, role, accountStatus, status, sortBy, sortOrder, page, limit } = req.query;
      const result = await AdminService.listUsers({
        search,
        role,
        accountStatus: accountStatus || status,
        sortBy,
        sortOrder,
        page,
        limit
      });
      res.json({
        success: true,
        data: result,
        message: "Users retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async getUserDetails(req, res, next) {
    try {
      const result = await AdminService.getUserDetails(req.params.id);
      res.json({
        success: true,
        data: result,
        message: "User details retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async createUser(req, res, next) {
    try {
      const user = await AdminService.createUser(req.validatedBody, req.user.id);
      res.status(201).json({
        success: true,
        data: user,
        message: "User created successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateUser(req, res, next) {
    try {
      const user = await AdminService.updateUser(req.params.id, req.validatedBody, req.user.id);
      res.json({
        success: true,
        data: user,
        message: "User updated successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateUserStatus(req, res, next) {
    try {
      const { status, reason } = req.validatedBody;
      const user = await AdminService.updateUserStatus(req.params.id, status, reason, req.user.id);
      res.json({
        success: true,
        data: user,
        message: `User account ${status === "active" ? "activated" : "suspended"} successfully`
      });
    } catch (err) {
      next(err);
    }
  }

  static async resetUserPassword(req, res, next) {
    try {
      const { temporaryPassword, mustChangePassword } = req.validatedBody;
      const user = await AdminService.resetUserPassword(
        req.params.id,
        temporaryPassword,
        mustChangePassword,
        req.user.id
      );
      res.json({
        success: true,
        data: user,
        message: "Temporary password has been set"
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteUser(req, res, next) {
    try {
      const { reason } = req.validatedBody || req.body || {};
      const deletedUser = await AdminService.deleteUser(req.params.id, reason, req.user.id);
      res.json({
        success: true,
        data: deletedUser,
        message: "User deleted successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async listRegistrations(req, res, next) {
    try {
      const { status = "pending", search, page, limit } = req.query;
      const result = await AdminService.listRegistrations({ status, search, page, limit });
      res.json({
        success: true,
        data: result,
        message: "Registration requests retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async approveRegistration(req, res, next) {
    try {
      const user = await AdminService.approveRegistration(req.params.id, req.user.id);
      res.json({
        success: true,
        data: user,
        message: "Registration approved successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async rejectRegistration(req, res, next) {
    try {
      const { reason } = req.validatedBody || req.body || {};
      const user = await AdminService.rejectRegistration(req.params.id, reason, req.user.id);
      res.json({
        success: true,
        data: user,
        message: "Registration rejected"
      });
    } catch (err) {
      next(err);
    }
  }

  static async listReports(req, res, next) {
    try {
      const { status, priority, category, search, limit = 20, offset = 0 } = req.query;
      const filters = {};
      if (status && status !== "all") filters.status = status;
      if (priority && priority !== "all") filters.priority = priority;
      if (category && category !== "all") filters.category = category;
      if (search) filters.search = search;

      const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
      const parsedOffset = Math.max(parseInt(offset, 10) || 0, 0);

      const result = await AdminService.listReports(filters, parsedLimit, parsedOffset, req.user.id);
      res.json({
        success: true,
        data: result,
        message: "Reports retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async listActivity(req, res, next) {
    try {
      const { actionType, limit = 50, offset = 0 } = req.query;
      const result = await AdminService.listActivityLogs({
        actionType,
        limit: Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100),
        offset: Math.max(parseInt(offset, 10) || 0, 0)
      });
      res.json({
        success: true,
        data: result,
        message: "Activity logs retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async getSyncMonitoring(req, res, next) {
    try {
      const { status, limit = 50, offset = 0 } = req.query;
      const result = await AdminService.getSyncMonitoring({
        status,
        limit: Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100),
        offset: Math.max(parseInt(offset, 10) || 0, 0)
      });
      res.json({
        success: true,
        data: result,
        message: "Synchronization monitoring data retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async getSettings(req, res, next) {
    try {
      const settings = await AdminService.getSettings();
      res.json({
        success: true,
        data: settings,
        message: "Settings retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateSettings(req, res, next) {
    try {
      const settings = await AdminService.updateSettings(req.validatedBody, req.user.id);
      res.json({
        success: true,
        data: settings,
        message: "Settings updated successfully"
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminController;
