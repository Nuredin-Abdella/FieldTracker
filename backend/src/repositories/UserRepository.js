const pool = require("../config/database");
const bcryptjs = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const SAFE_USER_COLUMNS = `
  id,
  email,
  first_name,
  last_name,
  phone_number,
  role,
  is_active,
  account_status,
  must_change_password,
  approved_by,
  approved_at,
  rejected_by,
  rejected_at,
  rejection_reason,
  suspended_by,
  suspended_at,
  suspension_reason,
  created_at,
  updated_at,
  last_login_at
`;

class UserRepository {
  static formatSafeUser(u) {
    if (!u) return null;
    const accountStatus = u.account_status || (u.is_active === false ? "suspended" : "active");
    const fullName = `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email;
    return {
      id: u.id,
      email: u.email,
      firstName: u.first_name || "",
      lastName: u.last_name || "",
      fullName,
      phoneNumber: u.phone_number || null,
      role: u.role,
      isActive: u.is_active !== undefined ? Boolean(u.is_active) : accountStatus === "active",
      accountStatus,
      mustChangePassword: Boolean(u.must_change_password),
      approvedBy: u.approved_by || null,
      approvedAt: u.approved_at || null,
      rejectedBy: u.rejected_by || null,
      rejectedAt: u.rejected_at || null,
      rejectionReason: u.rejection_reason || null,
      suspendedBy: u.suspended_by || null,
      suspendedAt: u.suspended_at || null,
      suspensionReason: u.suspension_reason || null,
      createdAt: u.created_at || null,
      updatedAt: u.updated_at || null,
      lastLoginAt: u.last_login_at || null
    };
  }

  static async create(
    emailOrPayload,
    passwordArg,
    firstNameArg,
    lastNameArg,
    roleArg = "field_worker",
    clientArg = pool
  ) {
    const isObjectPayload = typeof emailOrPayload === "object" && emailOrPayload !== null;
    const client = isObjectPayload ? passwordArg || pool : clientArg;
    const payload = isObjectPayload
      ? emailOrPayload
      : {
          email: emailOrPayload,
          password: passwordArg,
          firstName: firstNameArg,
          lastName: lastNameArg,
          role: roleArg
        };

    const {
      email,
      password,
      firstName = null,
      lastName = null,
      phoneNumber = null,
      role = "field_worker",
      accountStatus = "active",
      isActive = accountStatus === "active",
      mustChangePassword = false,
      approvedBy = null,
      approvedAt = null
    } = payload;

    const hashedPassword = await bcryptjs.hash(password, 10);
    const id = uuidv4();

    const query = `
      INSERT INTO users (
        id, email, password_hash, first_name, last_name, phone_number,
        role, is_active, account_status, must_change_password, approved_by, approved_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING ${SAFE_USER_COLUMNS}
    `;

    const result = await client.query(query, [
      id,
      email.trim().toLowerCase(),
      hashedPassword,
      firstName,
      lastName,
      phoneNumber || null,
      role,
      Boolean(isActive),
      accountStatus,
      Boolean(mustChangePassword),
      approvedBy,
      approvedAt
    ]);

    return result.rows[0];
  }

  static async findByEmail(email, client = pool) {
    const query = "SELECT * FROM users WHERE email = $1";
    const result = await client.query(query, [email.trim().toLowerCase()]);
    return result.rows[0];
  }

  static async findById(id, client = pool) {
    const query = `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE id = $1`;
    const result = await client.query(query, [id]);
    return result.rows[0];
  }

  static async findByIdWithHash(id, client = pool) {
    const query = "SELECT * FROM users WHERE id = $1";
    const result = await client.query(query, [id]);
    return result.rows[0];
  }

  static async findAll(client = pool) {
    const query = `
      SELECT ${SAFE_USER_COLUMNS}
      FROM users
      WHERE account_status = 'active' AND is_active = true
      ORDER BY created_at DESC
    `;
    const result = await client.query(query);
    return result.rows;
  }

  static async findPaginated(
    { search, role, accountStatus, sortBy = "created_at", sortOrder = "desc", limit = 20, offset = 0 } = {},
    client = pool
  ) {
    const conditions = [];
    const values = [];
    let paramIndex = 1;

    if (search && search.trim()) {
      conditions.push(
        `(LOWER(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')) LIKE $${paramIndex} OR LOWER(email) LIKE $${paramIndex} OR LOWER(COALESCE(phone_number, '')) LIKE $${paramIndex})`
      );
      values.push(`%${search.trim().toLowerCase()}%`);
      paramIndex++;
    }

    if (role && role !== "all") {
      conditions.push(`role = $${paramIndex}`);
      values.push(role);
      paramIndex++;
    }

    if (accountStatus && accountStatus !== "all") {
      conditions.push(`account_status = $${paramIndex}`);
      values.push(accountStatus);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const sortColumnMap = {
      created_at: "created_at",
      createdAt: "created_at",
      email: "email",
      name: "first_name",
      role: "role",
      account_status: "account_status",
      accountStatus: "account_status",
      last_login_at: "last_login_at",
      lastLoginAt: "last_login_at"
    };
    const orderColumn = sortColumnMap[sortBy] || "created_at";
    const orderDirection = String(sortOrder).toLowerCase() === "asc" ? "ASC" : "DESC";

    const countQuery = `SELECT COUNT(*)::int AS total FROM users ${whereClause}`;
    const countResult = await client.query(countQuery, values);
    const total = countResult.rows[0]?.total || 0;

    const listQuery = `
      SELECT ${SAFE_USER_COLUMNS}
      FROM users
      ${whereClause}
      ORDER BY ${orderColumn} ${orderDirection} NULLS LAST, created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    const listValues = [...values, limit, offset];
    const listResult = await client.query(listQuery, listValues);

    return {
      users: listResult.rows,
      total
    };
  }

  static async update(id, updates, client = pool) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    const columnMap = {
      email: "email",
      firstName: "first_name",
      lastName: "last_name",
      phoneNumber: "phone_number",
      role: "role",
      isActive: "is_active",
      accountStatus: "account_status",
      mustChangePassword: "must_change_password",
      approvedBy: "approved_by",
      approvedAt: "approved_at",
      rejectedBy: "rejected_by",
      rejectedAt: "rejected_at",
      rejectionReason: "rejection_reason",
      suspendedBy: "suspended_by",
      suspendedAt: "suspended_at",
      suspensionReason: "suspension_reason"
    };

    for (const [key, column] of Object.entries(columnMap)) {
      if (updates[key] !== undefined) {
        const value = key === "email" && updates[key] ? updates[key].trim().toLowerCase() : updates[key];
        fields.push(`${column} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    }

    if (fields.length === 0) {
      return this.findById(id, client);
    }

    fields.push("updated_at = CURRENT_TIMESTAMP");
    values.push(id);

    const query = `
      UPDATE users
      SET ${fields.join(", ")}
      WHERE id = $${paramIndex}
      RETURNING ${SAFE_USER_COLUMNS}
    `;
    const result = await client.query(query, values);
    return result.rows[0] || null;
  }

  static async updatePassword(id, plainPassword, mustChangePassword = false, client = pool) {
    const hashedPassword = await bcryptjs.hash(plainPassword, 10);
    const query = `
      UPDATE users
      SET password_hash = $1, must_change_password = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING ${SAFE_USER_COLUMNS}
    `;
    const result = await client.query(query, [hashedPassword, Boolean(mustChangePassword), id]);
    return result.rows[0] || null;
  }

  static async updateLastLogin(id, client = pool) {
    const query = `
      UPDATE users
      SET last_login_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING ${SAFE_USER_COLUMNS}
    `;
    const result = await client.query(query, [id]);
    return result.rows[0] || null;
  }

  static async countActiveAdmins(excludeUserId = null, client = pool) {
    let query = `
      SELECT COUNT(*)::int AS count
      FROM users
      WHERE role = 'admin' AND account_status = 'active' AND is_active = true
    `;
    const values = [];
    if (excludeUserId) {
      query += " AND id <> $1";
      values.push(excludeUserId);
    }
    const result = await client.query(query, values);
    return result.rows[0]?.count || 0;
  }

  static async hasBlockingReferences(userId, client = pool) {
    const query = `
      SELECT
        EXISTS(SELECT 1 FROM reports WHERE creator_id = $1) AS has_reports,
        EXISTS(SELECT 1 FROM activity_logs WHERE user_id = $1) AS has_activity_logs,
        EXISTS(SELECT 1 FROM audit_trails WHERE user_id = $1) AS has_audit_trails,
        EXISTS(SELECT 1 FROM deduplication_requests WHERE created_by = $1) AS has_dedup_requests
    `;
    const result = await client.query(query, [userId]);
    const row = result.rows[0] || {};
    return Boolean(
      row.has_reports ||
      row.has_activity_logs ||
      row.has_audit_trails ||
      row.has_dedup_requests
    );
  }

  static async deleteById(id, client = pool) {
    const query = `
      DELETE FROM users
      WHERE id = $1
      RETURNING ${SAFE_USER_COLUMNS}
    `;
    const result = await client.query(query, [id]);
    return result.rows[0] || null;
  }

  static async recordStatusHistory(
    { userId, previousStatus = null, newStatus, changedBy = null, reason = null },
    client = pool
  ) {
    const id = uuidv4();
    const query = `
      INSERT INTO account_status_history (id, user_id, previous_status, new_status, changed_by, reason)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const result = await client.query(query, [
      id,
      userId,
      previousStatus,
      newStatus,
      changedBy,
      reason
    ]);
    return result.rows[0];
  }

  static async getStatusHistory(userId, client = pool) {
    const query = `
      SELECT
        h.*,
        u.first_name AS changed_by_first_name,
        u.last_name AS changed_by_last_name,
        u.email AS changed_by_email
      FROM account_status_history h
      LEFT JOIN users u ON h.changed_by = u.id
      WHERE h.user_id = $1
      ORDER BY h.created_at DESC
    `;
    const result = await client.query(query, [userId]);
    return result.rows;
  }

  static async verifyPassword(storedHash, plainPassword) {
    return bcryptjs.compare(plainPassword, storedHash);
  }
}

module.exports = UserRepository;
