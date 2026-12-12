/**
 * Status Workflow Helpers
 * Manages report status transitions and validation
 */

// Valid status values
const STATUS = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  REJECTED: 'rejected'
};

// Valid status transition map
// Key: current status ? Value: array of allowed next statuses
const STATUS_TRANSITIONS = {
  [STATUS.DRAFT]: [STATUS.SUBMITTED],
  [STATUS.SUBMITTED]: [STATUS.ASSIGNED, STATUS.REJECTED],
  [STATUS.ASSIGNED]: [STATUS.IN_PROGRESS, STATUS.SUBMITTED], // Can reassign
  [STATUS.IN_PROGRESS]: [STATUS.RESOLVED, STATUS.ASSIGNED], // Can reassign
  [STATUS.RESOLVED]: [STATUS.SUBMITTED], // Can reopen
  [STATUS.REJECTED]: [STATUS.SUBMITTED] // Can reopen
};

// Role-based permissions for status transitions
const ROLE_PERMISSIONS = {
  field_worker: {
    // Field workers can only submit drafts
    allowed_transitions: {
      [STATUS.DRAFT]: [STATUS.SUBMITTED]
    }
  },
  coordinator: {
    // Coordinators can manage the full workflow
    allowed_transitions: STATUS_TRANSITIONS
  },
  admin: {
    // Admins can perform any transition
    allowed_transitions: STATUS_TRANSITIONS
  }
};

/**
 * Validate if a status transition is allowed
 * @param {string} currentStatus - Current report status
 * @param {string} newStatus - Desired new status
 * @param {string} userRole - User's role (field_worker, coordinator, admin)
 * @returns {{valid: boolean, error: string|null}}
 */
function validateStatusTransition(currentStatus, newStatus, userRole = 'field_worker') {
  // Check if statuses are valid
  if (!Object.values(STATUS).includes(currentStatus)) {
    return {
      valid: false,
      error: `Invalid current status: ${currentStatus}`
    };
  }

  if (!Object.values(STATUS).includes(newStatus)) {
    return {
      valid: false,
      error: `Invalid new status: ${newStatus}`
    };
  }

  // Check if transition is the same (no-op)
  if (currentStatus === newStatus) {
    return { valid: true, error: null };
  }

  // Get allowed transitions for this user role
  const roleTransitions = ROLE_PERMISSIONS[userRole]?.allowed_transitions || {};
  const allowedNextStatuses = roleTransitions[currentStatus] || [];

  // Check if transition is allowed for this role
  if (!allowedNextStatuses.includes(newStatus)) {
    // Check if transition would be valid for a coordinator
    const coordinatorAllowed = STATUS_TRANSITIONS[currentStatus] || [];
    if (coordinatorAllowed.includes(newStatus)) {
      return {
        valid: false,
        error: `Insufficient permissions: Only coordinators or admins can change status from ${formatStatusForDisplay(currentStatus)} to ${formatStatusForDisplay(newStatus)}`
      };
    }

    return {
      valid: false,
      error: `Invalid status transition: Cannot change from ${formatStatusForDisplay(currentStatus)} to ${formatStatusForDisplay(newStatus)}`
    };
  }

  return { valid: true, error: null };
}

/**
 * Get allowed next statuses for current status and role
 * @param {string} currentStatus - Current report status
 * @param {string} userRole - User's role
 * @returns {string[]} - Array of allowed next statuses
 */
function getAllowedNextStatuses(currentStatus, userRole = 'field_worker') {
  const roleTransitions = ROLE_PERMISSIONS[userRole]?.allowed_transitions || {};
  return roleTransitions[currentStatus] || [];
}

/**
 * Format status for user-friendly display
 * @param {string} status - Status value
 * @returns {string} - Formatted status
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
 * @param {string} status - Status value
 * @returns {string} - Color code
 */
function getStatusColor(status) {
  const colorMap = {
    [STATUS.DRAFT]: '#6E817B', // Gray
    [STATUS.SUBMITTED]: '#5E9EE8', // Blue
    [STATUS.ASSIGNED]: '#8b5cf6', // Purple
    [STATUS.IN_PROGRESS]: '#F5A623', // Amber
    [STATUS.RESOLVED]: '#1F765F', // Green
    [STATUS.REJECTED]: '#D9614C' // Red
  };
  return colorMap[status] || '#6E817B';
}

/**
 * Get status background color for badges
 * @param {string} status - Status value
 * @returns {string} - Background color code
 */
function getStatusBackgroundColor(status) {
  const bgMap = {
    [STATUS.DRAFT]: '#F7F9F7', // Light gray
    [STATUS.SUBMITTED]: '#EFF6FF', // Light blue
    [STATUS.ASSIGNED]: '#F5F3FF', // Light purple
    [STATUS.IN_PROGRESS]: '#FEF3C7', // Light amber
    [STATUS.RESOLVED]: '#D1FAE5', // Light green
    [STATUS.REJECTED]: '#FCEDE9' // Light red
  };
  return bgMap[status] || '#F7F9F7';
}

/**
 * Check if a user can change report status
 * @param {string} userRole - User's role
 * @param {string} reportCreatorId - ID of report creator
 * @param {string} userId - ID of current user
 * @returns {boolean}
 */
function canChangeStatus(userRole, reportCreatorId, userId) {
  // Coordinators and admins can always change status
  if (userRole === 'coordinator' || userRole === 'admin') {
    return true;
  }

  // Field workers can only change their own draft reports to submitted
  if (userRole === 'field_worker' && reportCreatorId === userId) {
    return true;
  }

  return false;
}

module.exports = {
  STATUS,
  STATUS_TRANSITIONS,
  ROLE_PERMISSIONS,
  validateStatusTransition,
  getAllowedNextStatuses,
  formatStatusForDisplay,
  getStatusColor,
  getStatusBackgroundColor,
  canChangeStatus
};
