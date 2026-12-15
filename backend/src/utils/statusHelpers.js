/**
 * Status Workflow Helpers
 * Manages report status transitions and validation
 */

const STATUS = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  REJECTED: 'rejected'
};

// Valid status transition map
// Key: current status -> Value: array of allowed next statuses
const STATUS_TRANSITIONS = {
  [STATUS.DRAFT]: [STATUS.SUBMITTED],
  [STATUS.SUBMITTED]: [STATUS.ASSIGNED, STATUS.REJECTED],
  [STATUS.ASSIGNED]: [STATUS.IN_PROGRESS, STATUS.REJECTED, STATUS.SUBMITTED],
  [STATUS.IN_PROGRESS]: [STATUS.RESOLVED, STATUS.REJECTED, STATUS.ASSIGNED],
  [STATUS.RESOLVED]: [STATUS.IN_PROGRESS], // Reopening: Resolved -> In Progress
  [STATUS.REJECTED]: [STATUS.SUBMITTED]
};

// Role-based permissions for status transitions
const ROLE_PERMISSIONS = {
  field_worker: {
    allowed_transitions: {
      [STATUS.DRAFT]: [STATUS.SUBMITTED]
    }
  },
  coordinator: {
    allowed_transitions: STATUS_TRANSITIONS
  },
  admin: {
    allowed_transitions: STATUS_TRANSITIONS
  }
};

/**
 * Check whether a transition requires a written reason/notes
 * @param {string} currentStatus
 * @param {string} newStatus
 * @returns {boolean}
 */
function requiresTransitionReason(currentStatus, newStatus) {
  if (newStatus === STATUS.REJECTED) return true;
  if (currentStatus === STATUS.RESOLVED && newStatus === STATUS.IN_PROGRESS) return true;
  if (currentStatus === STATUS.REJECTED && newStatus === STATUS.SUBMITTED) return true;
  return false;
}

/**
 * Validate if a status transition is allowed
 * @param {string} currentStatus - Current report status
 * @param {string} newStatus - Desired new status
 * @param {string} userRole - User's role (field_worker, coordinator, admin)
 * @returns {{valid: boolean, error: string|null, code: string|null}}
 */
function validateStatusTransition(currentStatus, newStatus, userRole = 'field_worker') {
  if (!Object.values(STATUS).includes(currentStatus)) {
    return {
      valid: false,
      code: 'VALIDATION_ERROR',
      error: `Invalid current status: ${currentStatus}`
    };
  }

  if (!Object.values(STATUS).includes(newStatus)) {
    return {
      valid: false,
      code: 'VALIDATION_ERROR',
      error: `Invalid new status: ${newStatus}`
    };
  }

  if (currentStatus === newStatus) {
    return {
      valid: false,
      code: 'CONFLICT',
      error: `Report is already in ${formatStatusForDisplay(currentStatus)} status`
    };
  }

  const workflowAllowed = STATUS_TRANSITIONS[currentStatus] || [];
  if (!workflowAllowed.includes(newStatus)) {
    return {
      valid: false,
      code: 'CONFLICT',
      error: `Invalid status transition: Cannot change from ${formatStatusForDisplay(currentStatus)} to ${formatStatusForDisplay(newStatus)}`
    };
  }

  const roleTransitions = ROLE_PERMISSIONS[userRole]?.allowed_transitions || {};
  const allowedForRole = roleTransitions[currentStatus] || [];

  if (!allowedForRole.includes(newStatus)) {
    return {
      valid: false,
      code: 'FORBIDDEN',
      error: `Insufficient permissions: Only coordinators or admins can change status from ${formatStatusForDisplay(currentStatus)} to ${formatStatusForDisplay(newStatus)}`
    };
  }

  return { valid: true, code: null, error: null };
}

/**
 * Get allowed next statuses for current status and role
 * @param {string} currentStatus
 * @param {string} userRole
 * @returns {string[]}
 */
function getAllowedNextStatuses(currentStatus, userRole = 'field_worker') {
  const roleTransitions = ROLE_PERMISSIONS[userRole]?.allowed_transitions || {};
  return roleTransitions[currentStatus] || [];
}

/**
 * Format status for user-friendly display
 * @param {string} status
 * @returns {string}
 */
function formatStatusForDisplay(status) {
  const displayMap = {
    [STATUS.DRAFT]: 'Draft',
    [STATUS.SUBMITTED]: 'Submitted',
    [STATUS.ASSIGNED]: 'Assigned',
    [STATUS.IN_PROGRESS]: 'In Progress',
    [STATUS.RESOLVED]: 'Resolved',
    [STATUS.REJECTED]: 'Rejected'
  };
  return displayMap[status] || status;
}

/**
 * Get status color for UI display
 * @param {string} status
 * @returns {string}
 */
function getStatusColor(status) {
  const colorMap = {
    [STATUS.DRAFT]: '#6E817B',
    [STATUS.SUBMITTED]: '#5E9EE8',
    [STATUS.ASSIGNED]: '#8b5cf6',
    [STATUS.IN_PROGRESS]: '#F5A623',
    [STATUS.RESOLVED]: '#1F765F',
    [STATUS.REJECTED]: '#D9614C'
  };
  return colorMap[status] || '#6E817B';
}

/**
 * Get status background color for badges
 * @param {string} status
 * @returns {string}
 */
function getStatusBackgroundColor(status) {
  const bgMap = {
    [STATUS.DRAFT]: '#F7F9F7',
    [STATUS.SUBMITTED]: '#EFF6FF',
    [STATUS.ASSIGNED]: '#F5F3FF',
    [STATUS.IN_PROGRESS]: '#FEF3C7',
    [STATUS.RESOLVED]: '#D1FAE5',
    [STATUS.REJECTED]: '#FCEDE9'
  };
  return bgMap[status] || '#F7F9F7';
}

/**
 * Check if a user can change report status
 * @param {string} userRole
 * @param {string} reportCreatorId
 * @param {string} userId
 * @returns {boolean}
 */
function canChangeStatus(userRole, reportCreatorId, userId) {
  if (userRole === 'coordinator' || userRole === 'admin') {
    return true;
  }
  if (userRole === 'field_worker' && reportCreatorId === userId) {
    return true;
  }
  return false;
}

module.exports = {
  STATUS,
  STATUS_TRANSITIONS,
  ROLE_PERMISSIONS,
  requiresTransitionReason,
  validateStatusTransition,
  getAllowedNextStatuses,
  formatStatusForDisplay,
  getStatusColor,
  getStatusBackgroundColor,
  canChangeStatus
};
