const fs = require('fs');
const path = require('path');

// Update ReportService to format user information
let serviceContent = fs.readFileSync(path.join(__dirname, 'backend/src/services/ReportService.js'), 'utf8');

// Replace the getActivityLog method to include formatted user info
const oldMapping = `    const logs = await ActivityLogRepository.findByReportId(reportId, limit, offset);
    return logs.map(log => ({
      id: log.id,
      actionType: log.action_type,
      userId: log.user_id,
      timestamp: log.timestamp,
      fieldModified: log.field_modified,
      oldValue: log.old_value,
      newValue: log.new_value,
      description: this.formatActivityDescription(log)
    }));`;

const newMapping = `    const logs = await ActivityLogRepository.findByReportId(reportId, limit, offset);
    return logs.map(log => ({
      id: log.id,
      actionType: log.action_type,
      userId: log.user_id,
      timestamp: log.timestamp,
      fieldModified: log.field_modified,
      oldValue: log.old_value,
      newValue: log.new_value,
      description: this.formatActivityDescription(log),
      user: log.first_name || log.last_name || log.email ? {
        id: log.user_id,
        fullName: \`\${log.first_name || ''} \${log.last_name || ''}\`.trim(),
        email: log.email
      } : null
    }));`;

serviceContent = serviceContent.replace(oldMapping, newMapping);

fs.writeFileSync(path.join(__dirname, 'backend/src/services/ReportService.js'), serviceContent, 'utf8');
console.log('? Updated ReportService to include user information in activity logs');
