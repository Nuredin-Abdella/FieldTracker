const pool = require("../config/database");
const UserRepository = require("../repositories/UserRepository");
const AdminRepository = require("../repositories/AdminRepository");
const ActivityLogRepository = require("../repositories/ActivityLogRepository");
const ReportService = require("./ReportService");
const { parseNameParts } = require("./AuthService");

function formatAdminLog(row) {
  const actorName = [row.actor_first_name, row.actor_last_name].filter(Boolean).join(" ").trim();
  const targetName = [row.target_first_name, row.target_last_name].filter(Boolean).join(" ").trim();
  return {
    id: row.id,
    actionType: row.action_type,
    actorId: row.actor_id,
    actor: row.actor_id
      ? {
          id: row.actor_id,
          email: row.actor_email || null,
          fullName: actorName || row.actor_email || "System"
        }
      : null,
    targetUserId: row.target_user_id,
    targetUser: row.target_user_id
      ? {
          id: row.target_user_id,
          email: row.target_email || null,
          fullName: targetName || row.target_email || "User"
        }
      : null,
    details: row.details || {},
    createdAt: row.created_at
  };
}

class AdminService {
  static async getDashboardStats() {
    return AdminRepository.getDashboardStats();
  }

  static async getRecentUsers(limit = 8) {
    const { users } = await UserRepository.findPaginated({
      sortBy: "created_at",
      sortOrder: "desc",
      limit,
      offset: 0
    });
    return users.map((u) => UserRepository.formatSafeUser(u));
  }

  static async getRecentActivity(limit = 15) {
    const [adminLogs, reportLogs] = await Promise.all([
      AdminRepository.getAdminActivityLogs({ limit }),
      ActivityLogRepository.findAll({ userRole: "admin", limit, offset: 0 })
    ]);

    return {
      adminLogs: adminLogs.map(formatAdminLog),
      reportLogs: reportLogs.map((log) => ReportService.formatActivityLog(log))
    };
  }

  static async listUsers({ search, role, accountStatus, sortBy, sortOrder, page = 1, limit = 20 }) {
    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const offset = (parsedPage - 1) * parsedLimit;

    const { users, total } = await UserRepository.findPaginated({
      search,
      role,
      accountStatus,
      sortBy,
      sortOrder,
      limit: parsedLimit,
      offset
    });

    return {
      users: users.map((u) => UserRepository.formatSafeUser(u)),
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.max(Math.ceil(total / parsedLimit), 1),
        hasMore: offset + parsedLimit < total
      }
    };
  }

  static async getUserDetails(userId) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      const err = new Error("User not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    const [reportStats, statusHistory, adminLogs] = await Promise.all([
      AdminRepository.getUserReportStats(userId),
      UserRepository.getStatusHistory(userId),
      AdminRepository.getAdminActivityLogs({ targetUserId: userId, limit: 25 })
    ]);

    return {
      user: UserRepository.formatSafeUser(user),
      reportStats: {
        createdCount: reportStats.created_count || 0,
        assignedCount: reportStats.assigned_count || 0,
        resolvedCount: reportStats.resolved_count || 0
      },
      statusHistory: statusHistory.map((h) => ({
        id: h.id,
        previousStatus: h.previous_status,
        newStatus: h.new_status,
        reason: h.reason,
        createdAt: h.created_at,
        changedBy: h.changed_by
          ? {
              id: h.changed_by,
              email: h.changed_by_email,
              fullName:
                [h.changed_by_first_name, h.changed_by_last_name].filter(Boolean).join(" ").trim() ||
                h.changed_by_email
            }
          : null
      })),
      recentActivity: adminLogs.map(formatAdminLog)
    };
  }

  static async createUser(payload, actorId) {
    if (payload.role === "admin" && payload.confirmAdminCreation !== true) {
      const err = new Error(
        "Creating an Administrator account requires explicit authorization confirmation"
      );
      err.code = "FORBIDDEN";
      throw err;
    }

    const existing = await UserRepository.findByEmail(payload.email);
    if (existing) {
      const err = new Error("Email already registered");
      err.code = "CONFLICT";
      throw err;
    }

    const nameParts = parseNameParts(payload);
    if (!nameParts.firstName) {
      const err = new Error("Full name is required");
      err.isJoi = true;
      err.details = [{ field: "fullName", message: "Full name is required" }];
      throw err;
    }

    const mustChangePassword =
      payload.mustChangePassword !== undefined
        ? Boolean(payload.mustChangePassword)
        : payload.role === "coordinator";

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const user = await UserRepository.create(
        {
          email: payload.email,
          password: payload.password,
          firstName: nameParts.firstName,
          lastName: nameParts.lastName,
          phoneNumber: payload.phoneNumber || null,
          role: payload.role,
          accountStatus: "active",
          isActive: true,
          mustChangePassword,
          approvedBy: actorId,
          approvedAt: new Date().toISOString()
        },
        client
      );

      await UserRepository.recordStatusHistory(
        {
          userId: user.id,
          previousStatus: null,
          newStatus: "active",
          changedBy: actorId,
          reason: `Account created by administrator with role ${payload.role}`
        },
        client
      );

      await AdminRepository.logAdminActivity(
        {
          actorId,
          targetUserId: user.id,
          actionType: "user_created",
          details: {
            email: user.email,
            role: payload.role,
            mustChangePassword
          }
        },
        client
      );

      await client.query("COMMIT");
      return UserRepository.formatSafeUser(user);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  static async updateUser(targetUserId, updates, actorId) {
    const existing = await UserRepository.findById(targetUserId);
    if (!existing) {
      const err = new Error("User not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    // Prevent administrator from modifying their own admin role/privileges
    if (targetUserId === actorId && updates.role && updates.role !== existing.role) {
      const err = new Error("You cannot modify your own Administrator role");
      err.code = "FORBIDDEN";
      throw err;
    }

    // Prevent demoting the last active administrator
    if (
      existing.role === "admin" &&
      updates.role &&
      updates.role !== "admin"
    ) {
      const remainingAdmins = await UserRepository.countActiveAdmins(targetUserId);
      if (remainingAdmins < 1) {
        const err = new Error("Cannot change the role of the last active Administrator");
        err.code = "CONFLICT";
        throw err;
      }
    }

    if (updates.email && updates.email.trim().toLowerCase() !== existing.email) {
      const emailOwner = await UserRepository.findByEmail(updates.email);
      if (emailOwner && emailOwner.id !== targetUserId) {
        const err = new Error("Email already registered");
        err.code = "CONFLICT";
        throw err;
      }
    }

    const dbUpdates = {};
    if (updates.email !== undefined) dbUpdates.email = updates.email;
    if (updates.phoneNumber !== undefined) dbUpdates.phoneNumber = updates.phoneNumber || null;
    if (updates.role !== undefined) dbUpdates.role = updates.role;
    if (updates.fullName !== undefined || updates.firstName !== undefined || updates.lastName !== undefined) {
      const parsed = parseNameParts(updates);
      if (parsed.firstName) dbUpdates.firstName = parsed.firstName;
      if (updates.lastName !== undefined || updates.fullName !== undefined) {
        dbUpdates.lastName = parsed.lastName;
      }
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const updated = await UserRepository.update(targetUserId, dbUpdates, client);

      await AdminRepository.logAdminActivity(
        {
          actorId,
          targetUserId,
          actionType: "user_updated",
          details: {
            updatedFields: Object.keys(dbUpdates),
            previousRole: existing.role,
            newRole: updated.role
          }
        },
        client
      );

      await client.query("COMMIT");
      return UserRepository.formatSafeUser(updated);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  static async updateUserStatus(targetUserId, status, reason, actorId) {
    if (!["active", "suspended"].includes(status)) {
      const err = new Error("Status must be 'active' or 'suspended'");
      err.isJoi = true;
      err.details = [{ field: "status", message: "Status must be 'active' or 'suspended'" }];
      throw err;
    }

    const existing = await UserRepository.findById(targetUserId);
    if (!existing) {
      const err = new Error("User not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    if (targetUserId === actorId && status === "suspended") {
      const err = new Error("You cannot suspend or deactivate your own account");
      err.code = "FORBIDDEN";
      throw err;
    }

    const currentStatus =
      existing.account_status || (existing.is_active === false ? "suspended" : "active");

    if (currentStatus === status) {
      const err = new Error(`User account is already ${status}`);
      err.code = "CONFLICT";
      throw err;
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      if (existing.role === "admin" && status === "suspended") {
        const remainingAdmins = await UserRepository.countActiveAdmins(targetUserId, client);
        if (remainingAdmins < 1) {
          const err = new Error("Cannot suspend or deactivate the last active Administrator");
          err.code = "CONFLICT";
          throw err;
        }
      }

      const updateFields =
        status === "suspended"
          ? {
              accountStatus: "suspended",
              isActive: false,
              suspendedBy: actorId,
              suspendedAt: new Date().toISOString(),
              suspensionReason: reason || "Suspended by administrator"
            }
          : {
              accountStatus: "active",
              isActive: true,
              suspendedBy: null,
              suspendedAt: null,
              suspensionReason: null
            };

      const updated = await UserRepository.update(targetUserId, updateFields, client);

      await UserRepository.recordStatusHistory(
        {
          userId: targetUserId,
          previousStatus: currentStatus,
          newStatus: status,
          changedBy: actorId,
          reason: reason || (status === "suspended" ? "Account suspended" : "Account activated")
        },
        client
      );

      await AdminRepository.logAdminActivity(
        {
          actorId,
          targetUserId,
          actionType: status === "suspended" ? "user_suspended" : "user_activated",
          details: {
            previousStatus: currentStatus,
            newStatus: status,
            reason: reason || null
          }
        },
        client
      );

      await client.query("COMMIT");
      return UserRepository.formatSafeUser(updated);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  static async resetUserPassword(targetUserId, temporaryPassword, mustChangePassword = true, actorId) {
    const existing = await UserRepository.findById(targetUserId);
    if (!existing) {
      const err = new Error("User not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    const updated = await UserRepository.updatePassword(
      targetUserId,
      temporaryPassword,
      mustChangePassword
    );

    await AdminRepository.logAdminActivity({
      actorId,
      targetUserId,
      actionType: "password_reset",
      details: { mustChangePassword: Boolean(mustChangePassword) }
    });

    return UserRepository.formatSafeUser(updated);
  }

  static async deleteUser(targetUserId, reason, actorId) {
    if (targetUserId === actorId) {
      const err = new Error("You cannot delete your own account");
      err.code = "FORBIDDEN";
      throw err;
    }

    const existing = await UserRepository.findById(targetUserId);
    if (!existing) {
      const err = new Error("User not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    const finalReason =
      typeof reason === "string" && reason.trim() ? reason.trim() : null;

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      if (existing.role === "admin") {
        const remainingAdmins = await UserRepository.countActiveAdmins(targetUserId, client);
        if (remainingAdmins < 1) {
          const err = new Error("Cannot delete the last active Administrator");
          err.code = "CONFLICT";
          throw err;
        }
      }

      const hasBlocking = await UserRepository.hasBlockingReferences(targetUserId, client);
      if (hasBlocking) {
        const err = new Error(
          "Cannot permanently delete this user because they have existing reports or audit records. Suspend their account instead to revoke access while preserving historical records."
        );
        err.code = "CONFLICT";
        throw err;
      }

      const deleted = await UserRepository.deleteById(targetUserId, client);

      await AdminRepository.logAdminActivity(
        {
          actorId,
          targetUserId: null,
          actionType: "user_deleted",
          details: {
            deletedUserId: targetUserId,
            email: existing.email,
            fullName: [existing.first_name, existing.last_name].filter(Boolean).join(" ").trim() || existing.email,
            role: existing.role,
            previousStatus: existing.account_status || (existing.is_active === false ? "suspended" : "active"),
            reason: finalReason
          }
        },
        client
      );

      await client.query("COMMIT");
      return UserRepository.formatSafeUser(deleted || existing);
    } catch (err) {
      await client.query("ROLLBACK");
      if (err.code === "23503") {
        const conflictErr = new Error(
          "Cannot permanently delete this user because they have existing reports or audit records. Suspend their account instead to revoke access while preserving historical records."
        );
        conflictErr.code = "CONFLICT";
        throw conflictErr;
      }
      throw err;
    } finally {
      client.release();
    }
  }

  static async listRegistrations({ status = "pending", search, page = 1, limit = 20 }) {
    const allowedStatuses = ["pending", "rejected", "active", "all"];
    const effectiveStatus = allowedStatuses.includes(status) ? status : "pending";
    return this.listUsers({
      search,
      role: "field_worker",
      accountStatus: effectiveStatus,
      sortBy: "created_at",
      sortOrder: "desc",
      page,
      limit
    });
  }

  static async approveRegistration(targetUserId, actorId) {
    if (targetUserId === actorId) {
      const err = new Error("Users cannot approve their own registrations");
      err.code = "FORBIDDEN";
      throw err;
    }

    const existing = await UserRepository.findById(targetUserId);
    if (!existing) {
      const err = new Error("Registration user not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    const currentStatus =
      existing.account_status || (existing.is_active === false ? "suspended" : "active");
    if (currentStatus !== "pending") {
      const err = new Error(`Registration is already ${currentStatus}`);
      err.code = "CONFLICT";
      throw err;
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const updated = await UserRepository.update(
        targetUserId,
        {
          accountStatus: "active",
          isActive: true,
          approvedBy: actorId,
          approvedAt: new Date().toISOString(),
          rejectedBy: null,
          rejectedAt: null,
          rejectionReason: null
        },
        client
      );

      await UserRepository.recordStatusHistory(
        {
          userId: targetUserId,
          previousStatus: currentStatus,
          newStatus: "active",
          changedBy: actorId,
          reason: "Registration approved by administrator"
        },
        client
      );

      await AdminRepository.logAdminActivity(
        {
          actorId,
          targetUserId,
          actionType: "registration_approved",
          details: { email: existing.email }
        },
        client
      );

      await client.query("COMMIT");
      return UserRepository.formatSafeUser(updated);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  static async rejectRegistration(targetUserId, reason, actorId) {
    if (targetUserId === actorId) {
      const err = new Error("Users cannot reject their own registrations");
      err.code = "FORBIDDEN";
      throw err;
    }

    const existing = await UserRepository.findById(targetUserId);
    if (!existing) {
      const err = new Error("Registration user not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    const currentStatus =
      existing.account_status || (existing.is_active === false ? "suspended" : "active");
    if (currentStatus !== "pending") {
      const err = new Error(`Registration is already ${currentStatus}`);
      err.code = "CONFLICT";
      throw err;
    }

    const finalReason =
      typeof reason === "string" && reason.trim()
        ? reason.trim()
        : "Registration rejected by administrator";

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const updated = await UserRepository.update(
        targetUserId,
        {
          accountStatus: "rejected",
          isActive: false,
          rejectedBy: actorId,
          rejectedAt: new Date().toISOString(),
          rejectionReason: finalReason
        },
        client
      );

      await UserRepository.recordStatusHistory(
        {
          userId: targetUserId,
          previousStatus: currentStatus,
          newStatus: "rejected",
          changedBy: actorId,
          reason: finalReason
        },
        client
      );

      await AdminRepository.logAdminActivity(
        {
          actorId,
          targetUserId,
          actionType: "registration_rejected",
          details: { email: existing.email, reason: finalReason }
        },
        client
      );

      await client.query("COMMIT");
      return UserRepository.formatSafeUser(updated);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  static async listReports(filters, limit, offset, actorId) {
    return ReportService.listReports(filters, actorId, "admin", limit, offset);
  }

  static async listActivityLogs({ actionType, limit = 50, offset = 0 }) {
    const [adminLogs, reportLogs] = await Promise.all([
      AdminRepository.getAdminActivityLogs({ actionType, limit, offset }),
      ActivityLogRepository.findAll({
        userRole: "admin",
        actionType: actionType === "all" ? undefined : actionType,
        limit,
        offset
      })
    ]);

    return {
      adminLogs: adminLogs.map(formatAdminLog),
      reportLogs: reportLogs.map((log) => ReportService.formatActivityLog(log))
    };
  }

  static async getSyncMonitoring({ status, limit = 50, offset = 0 }) {
    const [stats, syncData] = await Promise.all([
      AdminRepository.getDashboardStats(),
      AdminRepository.getSyncOperations({ status, limit, offset })
    ]);

    return {
      stats: stats.sync,
      operations: syncData.operations.map((op) => ({
        id: op.id,
        operationId: op.operation_id,
        idempotencyKey: op.idempotency_key,
        reportId: op.report_id,
        reportTitle: op.report_title || null,
        reportStatus: op.report_status || null,
        operationType: op.operation_type,
        resultStatus: op.result_status,
        serverVersion: op.server_version,
        createdAt: op.created_at,
        user: op.user_id
          ? {
              id: op.user_id,
              email: op.user_email,
              fullName:
                [op.user_first_name, op.user_last_name].filter(Boolean).join(" ").trim() ||
                op.user_email
            }
          : null
      })),
      pendingMetadata: syncData.pendingMetadata.map((m) => ({
        id: m.id,
        reportId: m.report_id,
        reportTitle: m.report_title,
        reportStatus: m.report_status,
        localVersionNumber: m.local_version_number,
        serverVersionNumber: m.server_version_number,
        pendingSync: m.pending_sync,
        syncAttemptCount: m.sync_attempt_count,
        lastSyncAt: m.last_sync_at,
        nextRetryAt: m.next_retry_at,
        lastSyncDeviceId: m.last_sync_device_id,
        creatorEmail: m.creator_email
      })),
      syncLogs: syncData.syncLogs.map((log) => ReportService.formatActivityLog(log))
    };
  }

  static async getSettings() {
    return AdminRepository.getSettings();
  }

  static async updateSettings(payload, actorId) {
    const updated = {};
    for (const [key, value] of Object.entries(payload)) {
      if (value !== undefined) {
        const row = await AdminRepository.updateSetting(key, value, actorId);
        updated[key] = {
          value: row.setting_value,
          updatedBy: row.updated_by,
          updatedAt: row.updated_at
        };
      }
    }

    await AdminRepository.logAdminActivity({
      actorId,
      targetUserId: null,
      actionType: "settings_updated",
      details: { keys: Object.keys(updated) }
    });

    return AdminRepository.getSettings();
  }
}

module.exports = AdminService;
