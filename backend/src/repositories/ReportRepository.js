const pool = require("../config/database");
const { v4: uuidv4 } = require("uuid");

class ReportRepository {
  static async create(reportData) {
    const id = reportData.id || uuidv4();
    
    const query = `
      INSERT INTO reports (
        id, title, description, priority, status, category,
        location_lat, location_lng, location_address,
        creator_id, created_device_id, created_network_status,
        server_version_number, local_version_number
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `;

    const values = [
      id,
      reportData.title,
      reportData.description,
      reportData.priority || "medium",
      "open",
      reportData.category,
      reportData.location?.lat,
      reportData.location?.lng,
      reportData.location?.address,
      reportData.creatorId,
      reportData.deviceId,
      reportData.networkStatus,
      1,
      1
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = "SELECT * FROM reports WHERE id = $1 AND is_deleted = false";
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findAll(filters = {}, limit = 20, offset = 0) {
    let query = "SELECT * FROM reports WHERE is_deleted = false";
    const values = [];
    let paramCount = 1;

    if (filters.status) {
      query += ` AND status = $${paramCount}`;
      values.push(filters.status);
      paramCount++;
    }

    if (filters.priority) {
      query += ` AND priority = $${paramCount}`;
      values.push(filters.priority);
      paramCount++;
    }

    if (filters.creatorId) {
      query += ` AND creator_id = $${paramCount}`;
      values.push(filters.creatorId);
      paramCount++;
    }

    if (filters.search) {
      query += ` AND (title ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      values.push(`%${filters.search}%`);
      paramCount++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async countAll(filters = {}) {
    let query = "SELECT COUNT(*) FROM reports WHERE is_deleted = false";
    const values = [];
    let paramCount = 1;

    if (filters.status) {
      query += ` AND status = $${paramCount}`;
      values.push(filters.status);
      paramCount++;
    }

    if (filters.priority) {
      query += ` AND priority = $${paramCount}`;
      values.push(filters.priority);
      paramCount++;
    }

    const result = await pool.query(query, values);
    return parseInt(result.rows[0].count);
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    if (updateData.title) {
      fields.push(`title = $${paramCount}`);
      values.push(updateData.title);
      paramCount++;
    }

    if (updateData.description) {
      fields.push(`description = $${paramCount}`);
      values.push(updateData.description);
      paramCount++;
    }

    if (updateData.priority) {
      fields.push(`priority = $${paramCount}`);
      values.push(updateData.priority);
      paramCount++;
    }

    if (updateData.status) {
      fields.push(`status = $${paramCount}`);
      values.push(updateData.status);
      paramCount++;
    }

    if (updateData.location) {
      fields.push(`location_lat = $${paramCount}`, `location_lng = $${paramCount + 1}`);
      values.push(updateData.location.lat, updateData.location.lng);
      paramCount += 2;
    }

    if (updateData.lastModifierId) {
      fields.push(`last_modifier_id = $${paramCount}`);
      values.push(updateData.lastModifierId);
      paramCount++;
    }

    fields.push(`modified_at = CURRENT_TIMESTAMP`);
    fields.push(`server_version_number = server_version_number + 1`);

    values.push(id);

    const query = `
      UPDATE reports
      SET ${fields.join(", ")}
      WHERE id = $${paramCount} AND is_deleted = false
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async softDelete(id, deletedBy, reason) {
    const query = `
      UPDATE reports
      SET is_deleted = true, deleted_by = $2, deleted_at = CURRENT_TIMESTAMP, deletion_reason = $3
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [id, deletedBy, reason]);
    return result.rows[0];
  }

  static async restore(id) {
    const query = `
      UPDATE reports
      SET is_deleted = false, deleted_by = NULL, deleted_at = NULL, deletion_reason = NULL
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async checkDuplicate(id) {
    const query = `
      SELECT id FROM reports
      WHERE id = $1 AND is_deleted = false
      LIMIT 1
    `;
    
    const result = await pool.query(query, [id]);
    return result.rows.length > 0;
  }
}

module.exports = ReportRepository;
