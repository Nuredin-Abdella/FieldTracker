const pool = require("../config/database");
const { v4: uuidv4 } = require("uuid");

class SyncMetadataRepository {
  /**
   * Create sync metadata for a new report
   */
  static async create(data) {
    const {
      report_id,
      local_version_number = 1,
      server_version_number = 1,
      device_id = null,
      last_sync_at = null,
      pending_sync = false
    } = data;

    const id = uuidv4();
    const query = `
      INSERT INTO sync_metadata (
        id, report_id, local_version_number, server_version_number,
        last_sync_at, last_sync_device_id, pending_sync, sync_attempt_count
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (report_id) DO UPDATE SET
        local_version_number = EXCLUDED.local_version_number,
        server_version_number = EXCLUDED.server_version_number,
        last_sync_at = EXCLUDED.last_sync_at,
        last_sync_device_id = EXCLUDED.last_sync_device_id,
        pending_sync = EXCLUDED.pending_sync
      RETURNING *
    `;

    const values = [
      id,
      report_id,
      local_version_number,
      server_version_number,
      last_sync_at,
      device_id,
      pending_sync,
      0
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  /**
   * Get sync metadata for a report
   */
  static async findByReportId(reportId) {
    const query = `SELECT * FROM sync_metadata WHERE report_id = $1`;
    const result = await pool.query(query, [reportId]);
    return result.rows[0];
  }

  /**
   * Update sync metadata
   */
  static async update(reportId, data) {
    const {
      local_version_number,
      server_version_number,
      pending_sync,
      sync_attempt_count,
      last_sync_at,
      last_synced_at,
      next_retry_at,
      device_id
    } = data;

    const fields = [];
    const values = [];
    let paramNum = 1;

    if (local_version_number !== undefined) {
      fields.push(`local_version_number = $${paramNum}`);
      values.push(local_version_number);
      paramNum++;
    }
    if (server_version_number !== undefined) {
      fields.push(`server_version_number = $${paramNum}`);
      values.push(server_version_number);
      paramNum++;
    }
    if (pending_sync !== undefined) {
      fields.push(`pending_sync = $${paramNum}`);
      values.push(pending_sync);
      paramNum++;
    }
    if (sync_attempt_count !== undefined) {
      fields.push(`sync_attempt_count = $${paramNum}`);
      values.push(sync_attempt_count);
      paramNum++;
    }
    const syncTimestamp = last_sync_at !== undefined ? last_sync_at : last_synced_at;
    if (syncTimestamp !== undefined) {
      fields.push(`last_sync_at = $${paramNum}`);
      values.push(syncTimestamp);
      paramNum++;
    }
    if (next_retry_at !== undefined) {
      fields.push(`next_retry_at = $${paramNum}`);
      values.push(next_retry_at);
      paramNum++;
    }
    if (device_id !== undefined) {
      fields.push(`last_sync_device_id = $${paramNum}`);
      values.push(device_id);
      paramNum++;
    }

    if (fields.length === 0) {
      return this.findByReportId(reportId);
    }

    values.push(reportId);
    const query = `UPDATE sync_metadata SET ${fields.join(", ")} WHERE report_id = $${paramNum} RETURNING *`;
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  /**
   * Get all reports with pending sync
   */
  static async findPendingSync(limit = 100, offset = 0) {
    const query = `
      SELECT sm.*, r.id as report_id
      FROM sync_metadata sm
      JOIN reports r ON sm.report_id = r.id
      WHERE sm.pending_sync = true
      ORDER BY sm.next_retry_at ASC NULLS FIRST
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(query, [limit, offset]);
    return result.rows;
  }

  /**
   * Increment sync attempt count
   */
  static async incrementAttempt(reportId) {
    const query = `
      UPDATE sync_metadata
      SET sync_attempt_count = sync_attempt_count + 1
      WHERE report_id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [reportId]);
    return result.rows[0];
  }

  /**
   * Reset sync metadata
   */
  static async resetSync(reportId) {
    const query = `
      UPDATE sync_metadata
      SET pending_sync = false, sync_attempt_count = 0, next_retry_at = NULL
      WHERE report_id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [reportId]);
    return result.rows[0];
  }
}

module.exports = SyncMetadataRepository;
