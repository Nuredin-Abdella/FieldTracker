const fs = require('fs');
const path = require('path');

// Update ReportController
let controllerContent = fs.readFileSync(path.join(__dirname, 'backend/src/controllers/ReportController.js'), 'utf8');
controllerContent = controllerContent.replace(
  `static async getActivityLog(req, res, next) {
    try {
      const { id } = req.params;
      const { limit = 50, offset = 0 } = req.query;

      const logs = await ReportService.getActivityLog(id, Math.min(parseInt(limit), 100), parseInt(offset));`,
  `static async getActivityLog(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;
      const { limit = 50, offset = 0 } = req.query;

      const logs = await ReportService.getActivityLog(id, userId, userRole, Math.min(parseInt(limit), 100), parseInt(offset));`
);
fs.writeFileSync(path.join(__dirname, 'backend/src/controllers/ReportController.js'), controllerContent, 'utf8');
console.log('? Updated ReportController.getActivityLog');

// Update ReportService  
let serviceContent = fs.readFileSync(path.join(__dirname, 'backend/src/services/ReportService.js'), 'utf8');
serviceContent = serviceContent.replace(
  `static async getActivityLog(reportId, limit = 50, offset = 0) {
    const logs = await ActivityLogRepository.findByReportId(reportId, limit, offset);
    return logs.map(log => ({
      id: log.id,
      actionType: log.action_type,
      userId: log.user_id,
      timestamp: log.timestamp,
      fieldModified: log.field_modified,
      oldValue: log.old_value,
      newValue: log.new_value
    }));
  }`,
  `static async getActivityLog(reportId, userId, userRole, limit = 50, offset = 0) {
    // Permission check - verify user can access this report
    const report = await ReportRepository.findById(reportId);
    
    if (!report) {
      const err = new Error("Report not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    // Field workers can only see activity for their own reports
    if (userRole === "field_worker" && report.creator_id !== userId) {
      const err = new Error("Forbidden");
      err.code = "FORBIDDEN";
      throw err;
    }

    const logs = await ActivityLogRepository.findByReportId(reportId, limit, offset);
    return logs.map(log => ({
      id: log.id,
      actionType: log.action_type,
      userId: log.user_id,
      timestamp: log.timestamp,
      fieldModified: log.field_modified,
      oldValue: log.old_value,
      newValue: log.new_value,
      description: this.formatActivityDescription(log)
    }));
  }

  static formatActivityDescription(log) {
    const { action_type, field_modified, old_value, new_value } = log;
    
    switch(action_type) {
      case 'create':
        return 'Report created';
      case 'update':
        return field_modified ? \`Updated \${field_modified} from "\${old_value}" to "\${new_value}"\` : 'Report updated';
      case 'delete':
        return 'Report deleted';
      case 'status_change':
        return \`Status changed from "\${old_value}" to "\${new_value}"\`;
      case 'sync':
        return 'Report synced';
      case 'conflict_resolution':
        return 'Conflict resolved';
      default:
        return action_type;
    }
  }`
);
fs.writeFileSync(path.join(__dirname, 'backend/src/services/ReportService.js'), serviceContent, 'utf8');
console.log('? Updated ReportService.getActivityLog');
console.log('? All backend improvements applied successfully');
