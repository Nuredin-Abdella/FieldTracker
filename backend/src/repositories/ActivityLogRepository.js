const pool = require("../config/database");
const { v4: uuidv4 } = require("uuid");

class ActivityLogRepository {
  static async create(reportId, actionType, userId, deviceId, details = {}) {
    const id = uuidv4();

    const query = `
      INSERT INTO activity_logs (
        id, report_id, action_type, user_id, device_id, timestamp,
        field_modified, old_value, new_value, network_status
      ) VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, $6, $7, $8, $9)
      RETURNING *
    `;

    const values = [
      id,
      reportId,
      actionType,
      userId,
      deviceId,
      details.fieldModified,
      details.oldValue,
      details.newValue,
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
}

module.exports = ActivityLogRepository;
