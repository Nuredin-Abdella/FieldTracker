const pool = require("../config/database");
const { v4: uuidv4 } = require("uuid");

class AdminRepository {
  static async getDashboardStats(client = pool) {
    const userStatsQuery = `
      SELECT
        COUNT(*)::int AS total_users,
        COUNT(*) FILTER (WHERE role = 'admin')::int AS total_admins,
        COUNT(*) FILTER (WHERE role = 'coordinator')::int AS total_coordinators,
        COUNT(*) FILTER (WHERE role = 'field_worker')::int AS total_field_workers,
        COUNT(*) FILTER (WHERE account_status = 'active')::int AS active_users,
        COUNT(*) FILTER (WHERE account_status = 'pending')::int AS pending_users,
        COUNT(*) FILTER (WHERE account_status = 'rejected')::int AS rejected_users,
        COUNT(*) FILTER (WHERE account_status = 'suspended')::int AS suspended_users
      FROM users
    `;

    const reportStatsQuery = `
      SELECT
        COUNT(*)::int AS total_reports,
        COUNT(*) FILTER (WHERE status = 'draft')::int AS draft_reports,
        COUNT(*) FILTER (WHERE status = 'submitted')::int AS submitted_reports,
        COUNT(*) FILTER (WHERE status = 'assigned')::int AS assigned_reports,
        COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress_reports,
        COUNT(*) FILTER (WHERE status = 'resolved')::int AS resolved_reports,
        COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected_reports,
        COUNT(*) FILTER (WHERE priority IN ('high', 'critical'))::int AS high_priority_reports,
        COUNT(*) FILTER (WHERE priority = 'medium')::int AS medium_priority_reports,
        COUNT(*) FILTER (WHERE priority = 'low')::int AS low_priority_reports
      FROM reports
      WHERE is_deleted = false
    `;

    const syncStatsQuery = `
      SELECT
        (SELECT COUNT(*)::int FROM sync_metadata WHERE pending_sync = true) AS pending_sync_metadata,
        (SELECT COUNT(*)::int FROM reports WHERE is_deleted = false AND pending_sync = true) AS pending_report_sync,
        (SELECT COUNT(*)::int FROM reports WHERE is_deleted = false AND conflict_flag = true) AS report_conflicts,
        (SELECT COUNT(*)::int FROM processed_operations WHERE result_status = 'success') AS processed_success,
        (SELECT COUNT(*)::int FROM processed_operations WHERE result_status = 'conflict') AS processed_conflict,
        (SELECT COUNT(*)::int FROM processed_operations WHERE result_status = 'failure') AS processed_failure,
        (SELECT COUNT(*)::int FROM activity_logs WHERE action_type = 'sync' AND sync_status = 'success') AS log_sync_success,
        (SELECT COUNT(*)::int FROM activity_logs WHERE action_type = 'sync' AND sync_status = 'failed') AS log_sync_failed
    `;

    const [userRes, reportRes, syncRes] = await Promise.all([
      client.query(userStatsQuery),
      client.query(reportStatsQuery),
      client.query(syncStatsQuery)
    ]);

    const u = userRes.rows[0] || {};
    const r = reportRes.rows[0] || {};
    const s = syncRes.rows[0] || {};

    return {
      users: {
        total: u.total_users || 0,
        admins: u.total_admins || 0,
        coordinators: u.total_coordinators || 0,
        fieldWorkers: u.total_field_workers || 0,
        active: u.active_users || 0,
        pending: u.pending_users || 0,
        rejected: u.rejected_users || 0,
        suspended: u.suspended_users || 0
      },
      reports: {
        total: r.total_reports || 0,
        draft: r.draft_reports || 0,
        submitted: r.submitted_reports || 0,
        assigned: r.assigned_reports || 0,
        inProgress: r.in_progress_reports || 0,
        resolved: r.resolved_reports || 0,
        rejected: r.rejected_reports || 0,
        highPriority: r.high_priority_reports || 0,
        mediumPriority: r.medium_priority_reports || 0,
        lowPriority: r.low_priority_reports || 0
      },
      sync: {
        pendingOperations: Math.max(s.pending_sync_metadata || 0, s.pending_report_sync || 0),
        successfulOperations: Math.max(s.processed_success || 0, s.log_sync_success || 0),
        failedOperations: (s.processed_failure || 0) + (s.log_sync_failed || 0),
        conflictOperations: Math.max(s.processed_conflict || 0, s.report_conflicts || 0)
      }
    };
  }

  static async getUserReportStats(userId, client = pool) {
    const query = `
      SELECT
        COUNT(*) FILTER (WHERE creator_id = $1)::int AS created_count,
        COUNT(*) FILTER (WHERE assigned_to = $1)::int AS assigned_count,
        COUNT(*) FILTER (WHERE creator_id = $1 AND status = 'resolved')::int AS resolved_count
      FROM reports
      WHERE is_deleted = false
    `;
    const result = await client.query(query, [userId]);
    return result.rows[0] || { created_count: 0, assigned_count: 0, resolved_count: 0 };
  }

  static async logAdminActivity(
    { actorId = null, targetUserId = null, actionType, details = {} },
    client = pool
  ) {
    const id = uuidv4();
    const query = `
      INSERT INTO admin_activity_logs (id, actor_id, target_user_id, action_type, details)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const result = await client.query(query, [
      id,
      actorId,
      targetUserId,
      actionType,
      JSON.stringify(details || {})
    ]);
    return result.rows[0];
  }

  static async getAdminActivityLogs({ actionType, targetUserId, limit = 50, offset = 0 } = {}, client = pool) {
    const conditions = [];
    const values = [];
    let paramIndex = 1;

    if (actionType && actionType !== "all") {
      conditions.push(`l.action_type = $${paramIndex}`);
      values.push(actionType);
      paramIndex++;
    }

    if (targetUserId) {
      conditions.push(`l.target_user_id = $${paramIndex}`);
      values.push(targetUserId);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const query = `
      SELECT
        l.*,
        actor.first_name AS actor_first_name,
        actor.last_name AS actor_last_name,
        actor.email AS actor_email,
        target.first_name AS target_first_name,
        target.last_name AS target_last_name,
        target.email AS target_email
      FROM admin_activity_logs l
      LEFT JOIN users actor ON l.actor_id = actor.id
      LEFT JOIN users target ON l.target_user_id = target.id
      ${whereClause}
      ORDER BY l.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    values.push(limit, offset);

    const result = await client.query(query, values);
    return result.rows;
  }

  static async getSyncOperations({ status, limit = 50, offset = 0 } = {}, client = pool) {
    const conditions = [];
    const values = [];
    let paramIndex = 1;

    if (status && status !== "all") {
      conditions.push(`po.result_status = $${paramIndex}`);
      values.push(status);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const opsQuery = `
      SELECT
        po.*,
        u.first_name AS user_first_name,
        u.last_name AS user_last_name,
        u.email AS user_email,
        r.title AS report_title,
        r.status AS report_status
      FROM processed_operations po
      LEFT JOIN users u ON po.user_id = u.id
      LEFT JOIN reports r ON po.report_id = r.id
      ${whereClause}
      ORDER BY po.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    const opsResult = await client.query(opsQuery, [...values, limit, offset]);

    const pendingMetaQuery = `
      SELECT
        sm.*,
        r.title AS report_title,
        r.status AS report_status,
        u.email AS creator_email,
        u.first_name AS creator_first_name,
        u.last_name AS creator_last_name
      FROM sync_metadata sm
      JOIN reports r ON sm.report_id = r.id
      LEFT JOIN users u ON r.creator_id = u.id
      WHERE r.is_deleted = false AND (sm.pending_sync = true OR r.conflict_flag = true)
      ORDER BY sm.next_retry_at ASC NULLS FIRST, sm.last_sync_at DESC NULLS LAST
      LIMIT 50
    `;
    const pendingMetaResult = await client.query(pendingMetaQuery);

    const syncLogsQuery = `
      SELECT
        a.*,
        r.title AS report_title,
        u.email AS user_email,
        u.first_name AS user_first_name,
        u.last_name AS user_last_name
      FROM activity_logs a
      LEFT JOIN reports r ON a.report_id = r.id
      LEFT JOIN users u ON a.user_id = u.id
      WHERE a.action_type IN ('sync', 'conflict_resolution')
      ORDER BY a.timestamp DESC
      LIMIT 50
    `;
    const syncLogsResult = await client.query(syncLogsQuery);

    return {
      operations: opsResult.rows,
      pendingMetadata: pendingMetaResult.rows,
      syncLogs: syncLogsResult.rows
    };
  }

  static async getSettings(client = pool) {
    const query = "SELECT setting_key, setting_value, updated_by, updated_at FROM system_settings ORDER BY setting_key";
    const result = await client.query(query);
    const settings = {};
    for (const row of result.rows) {
      settings[row.setting_key] = {
        value: row.setting_value,
        updatedBy: row.updated_by,
        updatedAt: row.updated_at
      };
    }
    return settings;
  }

  static async updateSetting(key, value, updatedBy, client = pool) {
    const query = `
      INSERT INTO system_settings (setting_key, setting_value, updated_by, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      ON CONFLICT (setting_key) DO UPDATE SET
        setting_value = EXCLUDED.setting_value,
        updated_by = EXCLUDED.updated_by,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    const result = await client.query(query, [key, JSON.stringify(value), updatedBy]);
    return result.rows[0];
  }
}

module.exports = AdminRepository;
