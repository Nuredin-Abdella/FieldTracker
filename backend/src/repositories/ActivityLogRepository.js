const pool = require("../config/database");
const { v4: uuidv4 } = require("uuid");

class ActivityLogRepository {
  static async create(reportId, actionType, userId, deviceId, details = {}) {
    const id = uuidv4();

    const query = `
      INSERT INTO activity_logs (
        id, report_id, action_type, user_id, device_id, timestamp,
        field_modified, old_value, new_value, sync_id, sync_status, network_status
      ) VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `;

    const values = [
      id,
      reportId,
      actionType,
      userId,
      deviceId || "unknown",
      details.fieldModified || null,
      details.oldValue !== undefined && details.oldValue !== null ? String(details.oldValue) : null,
      details.newValue !== undefined && details.newValue !== null ? String(details.newValue) : null,
      details.syncId || null,
      details.syncStatus || null,
      details.networkStatus || "online"
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findByReportId(reportId, limit = 50, offset = 0) {
    const query = `
      SELECT 
        a.*,
        u.first_name,
        u.last_name,
        u.email
      FROM activity_logs a
      LEFT JOIN users u ON a.user_id = u.id
      WHERE a.report_id = $1
      ORDER BY a.timestamp DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [reportId, limit, offset]);
    return result.rows;
  }

  static async findAll({ userId, userRole, actionType, limit = 50, offset = 0 } = {}) {
    let query = `
      SELECT 
        a.*,
        r.title AS report_title,
        r.status AS report_status,
        u.first_name,
        u.last_name,
        u.email
      FROM activity_logs a
      JOIN reports r ON a.report_id = r.id
      LEFT JOIN users u ON a.user_id = u.id
      WHERE r.is_deleted = false
    `;
    const values = [];
    let paramCount = 1;

    if (userRole === "field_worker" && userId) {
      query += ` AND r.creator_id = $${paramCount}`;
      values.push(userId);
      paramCount++;
    }

    if (actionType && actionType !== "all") {
      query += ` AND a.action_type = $${paramCount}`;
      values.push(actionType);
      paramCount++;
    }

    query += ` ORDER BY a.timestamp DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }
}

module.exports = ActivityLogRepository;
