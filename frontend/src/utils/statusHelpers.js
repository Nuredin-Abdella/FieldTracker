/**
 * Frontend Status Helpers
 * Manages report status display and transitions
 */

export const STATUS = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  REJECTED: 'rejected'
};

export const STATUS_DISPLAY_NAMES = {
  [STATUS.DRAFT]: 'Draft',
  [STATUS.SUBMITTED]: 'Submitted',
  [STATUS.ASSIGNED]: 'Assigned',
  [STATUS.IN_PROGRESS]: 'In Progress',
  [STATUS.RESOLVED]: 'Resolved',
  [STATUS.REJECTED]: 'Rejected'
};

export const STATUS_COLORS = {
  [STATUS.DRAFT]: '#6E817B',
  [STATUS.SUBMITTED]: '#5E9EE8',
  [STATUS.ASSIGNED]: '#8b5cf6',
  [STATUS.IN_PROGRESS]: '#F5A623',
  [STATUS.RESOLVED]: '#1F765F',
  [STATUS.REJECTED]: '#D9614C'
};

export const STATUS_BG_COLORS = {
  [STATUS.DRAFT]: '#F7F9F7',
  [STATUS.SUBMITTED]: '#EFF6FF',
  [STATUS.ASSIGNED]: '#F5F3FF',
  [STATUS.IN_PROGRESS]: '#FEF3C7',
  [STATUS.RESOLVED]: '#D1FAE5',
  [STATUS.REJECTED]: '#FCEDE9'
};

import { translate } from '../i18n';

export function formatStatusForDisplay(status, lang = 'en') {
  const key = `status.${status}`;
  const translated = translate(lang, key);
  if (translated !== key) return translated;
  return STATUS_DISPLAY_NAMES[status] || status;
}

export function getStatusColor(status) {
  return STATUS_COLORS[status] || '#6E817B';
}

export function getStatusBackgroundColor(status) {
  return STATUS_BG_COLORS[status] || '#F7F9F7';
}

export function requiresTransitionReason(currentStatus, newStatus) {
  if (newStatus === STATUS.REJECTED) return true;
  if (currentStatus === STATUS.RESOLVED && newStatus === STATUS.IN_PROGRESS) return true;
  if (currentStatus === STATUS.REJECTED && newStatus === STATUS.SUBMITTED) return true;
  return false;
}

export function getAllowedTransitions(currentStatus, userRole = 'field_worker') {
  const coordinatorTransitions = {
    [STATUS.DRAFT]: [STATUS.SUBMITTED],
    [STATUS.SUBMITTED]: [STATUS.ASSIGNED, STATUS.REJECTED],
    [STATUS.ASSIGNED]: [STATUS.IN_PROGRESS, STATUS.REJECTED, STATUS.SUBMITTED],
    [STATUS.IN_PROGRESS]: [STATUS.RESOLVED, STATUS.REJECTED, STATUS.ASSIGNED],
    [STATUS.RESOLVED]: [STATUS.IN_PROGRESS],
    [STATUS.REJECTED]: [STATUS.SUBMITTED]
  };

  const transitions = {
    field_worker: {
      [STATUS.DRAFT]: [STATUS.SUBMITTED]
    },
    coordinator: coordinatorTransitions,
    admin: coordinatorTransitions
  };

  return transitions[userRole]?.[currentStatus] || [];
}

export function canChangeStatus(userRole, reportCreatorId, userId) {
  if (userRole === 'coordinator' || userRole === 'admin') {
    return true;
  }
  if (userRole === 'field_worker' && reportCreatorId === userId) {
    return true;
  }
  return false;
}
