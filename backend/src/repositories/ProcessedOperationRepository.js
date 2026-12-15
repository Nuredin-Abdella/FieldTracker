const pool = require("../config/database");
const { v4: uuidv4 } = require("uuid");

class ProcessedOperationRepository {
  static async findByIdempotencyKey(idempotencyKey) {
    if (!idempotencyKey) return null;
    const query = `
      SELECT * FROM processed_operations
      WHERE idempotency_key = $1
      LIMIT 1
    `;
    const result = await pool.query(query, [idempotencyKey]);
    return result.rows[0] || null;
  }

  static async findByOperationId(operationId) {
    if (!operationId) return null;
    const query = `
      SELECT * FROM processed_operations
      WHERE operation_id = $1
      LIMIT 1
    `;
    const result = await pool.query(query, [operationId]);
    return result.rows[0] || null;
  }

  static async record({
    idempotencyKey,
    operationId,
    reportId,
    userId,
    operationType,
    resultStatus,
    serverVersion,
    responsePayload
  }) {
    if (!idempotencyKey) return null;
    const id = uuidv4();
    const query = `
      INSERT INTO processed_operations (
        id, idempotency_key, operation_id, report_id, user_id,
        operation_type, result_status, server_version, response_payload
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (idempotency_key) DO NOTHING
      RETURNING *
    `;
    const values = [
      id,
      idempotencyKey,
      operationId || null,
      reportId || null,
      userId,
      operationType,
      resultStatus,
      serverVersion ?? null,
      JSON.stringify(responsePayload || {})
    ];
    const result = await pool.query(query, values);
    return result.rows[0] || null;
  }
}

module.exports = ProcessedOperationRepository;
