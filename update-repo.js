const fs = require('fs');
const path = require('path');

// Update ActivityLogRepository to include user information
let repoContent = fs.readFileSync(path.join(__dirname, 'backend/src/repositories/ActivityLogRepository.js'), 'utf8');

// Replace findByReportId method to join with users table
repoContent = repoContent.replace(
  `static async findByReportId(reportId, limit = 50, offset = 0) {
    const query = \`
      SELECT * FROM activity_logs
      WHERE report_id = $1
      ORDER BY timestamp DESC
      LIMIT $2 OFFSET $3
    \`;

    const result = await pool.query(query, [reportId, limit, offset]);
    return result.rows;
  }`,
  `static async findByReportId(reportId, limit = 50, offset = 0) {
    const query = \`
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
    \`;

    const result = await pool.query(query, [reportId, limit, offset]);
    return result.rows;
  }`
);

fs.writeFileSync(path.join(__dirname, 'backend/src/repositories/ActivityLogRepository.js'), repoContent, 'utf8');
console.log('? Updated ActivityLogRepository to include user information');
