const pool = require("../config/database");
const { v4: uuidv4 } = require("uuid");

function extractLocation(data) {
  const loc = data.location && typeof data.location === "object" ? data.location : {};
  const lat = loc.lat ?? loc.latitude ?? data.locationLat ?? data.location_lat ?? null;
  const lng = loc.lng ?? loc.longitude ?? data.locationLng ?? data.location_lng ?? null;
  const address =
    loc.address ??
    data.locationAddress ??
    data.location_address ??
    (typeof data.location === "string" ? data.location : null);

  return {
    lat: lat !== undefined && lat !== "" ? Number(lat) : null,
    lng: lng !== undefined && lng !== "" ? Number(lng) : null,
    address: address || null
  };
}

class ReportRepository {
  static async create(reportData) {
    const id = reportData.id || uuidv4();
    const creatorId = reportData.creatorId || reportData.creator_id || reportData.userId;
    const { lat, lng, address } = extractLocation(reportData);
    const createdNetworkStatus =
      reportData.createdNetworkStatus ||
      reportData.created_network_status ||
      reportData.networkStatus ||
      "online";
    const status = reportData.status || "draft";
    const createdAt = reportData.createdAt || reportData.created_at || null;

    const query = `
      INSERT INTO reports (
        id, title, description, priority, status, category,
        location_lat, location_lng, location_address,
        creator_id, created_device_id, created_network_status,
        server_version_number, local_version_number,
        created_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9,
        $10, $11, $12,
        $13, $14,
        COALESCE($15::timestamptz, CURRENT_TIMESTAMP)
      )
      RETURNING *
    `;

    const values = [
      id,
      reportData.title,
      reportData.description,
      reportData.priority || "medium",
      status,
      reportData.category,
      lat,
      lng,
      address,
      creatorId,
      reportData.deviceId || reportData.created_device_id || null,
      createdNetworkStatus,
      reportData.serverVersionNumber || reportData.server_version_number || 1,
      reportData.localVersionNumber || reportData.local_version_number || 1,
      createdAt
    ];

    const result = await pool.query(query, values);
    return this.findById(result.rows[0].id);
  }

  static async findById(id) {
    const query = `
      SELECT r.*,
        u.first_name AS creator_first_name,
        u.last_name AS creator_last_name,
        u.email AS creator_email,
        au.first_name AS assigned_first_name,
        au.last_name AS assigned_last_name,
        au.email AS assigned_email,
        au.role AS assigned_role
      FROM reports r
      LEFT JOIN users u ON r.creator_id = u.id
      LEFT JOIN users au ON r.assigned_to = au.id
      WHERE r.id = $1 AND r.is_deleted = false
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static _buildWhereClause(filters = {}) {
    let clause = " WHERE r.is_deleted = false";
    const values = [];
    let paramCount = 1;

    if (filters.status) {
      clause += ` AND r.status = $${paramCount}`;
      values.push(filters.status);
      paramCount++;
    }

    if (filters.priority) {
      clause += ` AND r.priority = $${paramCount}`;
      values.push(filters.priority);
      paramCount++;
    }

    if (filters.category) {
      clause += ` AND r.category = $${paramCount}`;
      values.push(filters.category);
      paramCount++;
    }

    if (filters.creatorId) {
      clause += ` AND r.creator_id = $${paramCount}`;
      values.push(filters.creatorId);
      paramCount++;
    }

    if (filters.location) {
      clause += ` AND COALESCE(r.location_address, '') ILIKE $${paramCount}`;
      values.push(`%${filters.location}%`);
      paramCount++;
    }

    if (filters.search) {
      clause += ` AND (r.title ILIKE $${paramCount} OR r.description ILIKE $${paramCount} OR COALESCE(r.location_address, '') ILIKE $${paramCount})`;
      values.push(`%${filters.search}%`);
      paramCount++;
    }

    return { clause, values, nextParam: paramCount };
  }

  static async findAll(filters = {}, limit = 20, offset = 0) {
    const { clause, values, nextParam } = this._buildWhereClause(filters);
    const query = `
      SELECT r.*,
        u.first_name AS creator_first_name,
        u.last_name AS creator_last_name,
        u.email AS creator_email,
        au.first_name AS assigned_first_name,
        au.last_name AS assigned_last_name,
        au.email AS assigned_email,
        au.role AS assigned_role
      FROM reports r
      LEFT JOIN users u ON r.creator_id = u.id
      LEFT JOIN users au ON r.assigned_to = au.id
      ${clause}
      ORDER BY r.created_at DESC
      LIMIT $${nextParam} OFFSET $${nextParam + 1}
    `;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async countAll(filters = {}) {
    const { clause, values } = this._buildWhereClause(filters);
    const query = `SELECT COUNT(*) FROM reports r ${clause}`;
    const result = await pool.query(query, values);
    return parseInt(result.rows[0].count, 10);
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    const addField = (column, value) => {
      fields.push(`${column} = $${paramCount}`);
      values.push(value);
      paramCount++;
    };

    if (updateData.title !== undefined) addField("title", updateData.title);
    if (updateData.description !== undefined) addField("description", updateData.description);
    if (updateData.priority !== undefined) addField("priority", updateData.priority);
    if (updateData.category !== undefined) addField("category", updateData.category);
    if (updateData.status !== undefined) addField("status", updateData.status);

    if (
      updateData.location !== undefined ||
      updateData.locationLat !== undefined ||
      updateData.locationLng !== undefined ||
      updateData.locationAddress !== undefined
    ) {
      const { lat, lng, address } = extractLocation(updateData);
      if (lat !== null || updateData.locationLat === null) addField("location_lat", lat);
      if (lng !== null || updateData.locationLng === null) addField("location_lng", lng);
      if (address !== null || updateData.locationAddress === null || updateData.locationAddress === "") {
        addField("location_address", address);
      }
    }

    const modifierId = updateData.lastModifierId || updateData.last_modifier_id;
    if (modifierId !== undefined) addField("last_modifier_id", modifierId);

    const resolutionNotes = updateData.resolutionNotes ?? updateData.resolution_notes;
    if (resolutionNotes !== undefined) addField("resolution_notes", resolutionNotes);

    const resolvedAt = updateData.resolvedAt ?? updateData.resolved_at;
    if (resolvedAt !== undefined) addField("resolved_at", resolvedAt);

    if (updateData.localVersionNumber !== undefined) {
      addField("local_version_number", updateData.localVersionNumber);
    }

    const assignedTo = updateData.assignedTo !== undefined ? updateData.assignedTo : updateData.assigned_to;
    if (assignedTo !== undefined) {
      addField("assigned_to", assignedTo);
    }

    fields.push("modified_at = CURRENT_TIMESTAMP");
    fields.push("server_version_number = server_version_number + 1");

    values.push(id);

    const query = `
      UPDATE reports
      SET ${fields.join(", ")}
      WHERE id = $${paramCount} AND is_deleted = false
      RETURNING *
    `;

    const result = await pool.query(query, values);
    if (!result.rows[0]) return null;
    return this.findById(result.rows[0].id);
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
    if (!result.rows[0]) return null;
    return this.findById(result.rows[0].id);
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
