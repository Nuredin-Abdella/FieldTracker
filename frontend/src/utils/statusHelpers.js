// Status workflow: draft → submitted → assigned → in_progress → resolved (+ rejected)

export const STATUS_VALUES = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  REJECTED: 'rejected'
};

export const STATUS_LABELS = {
  draft: 'Draft',
  submitted: 'Submitted',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  rejected: 'Rejected'
};

export const STATUS_COLORS = {
  draft: '#9ca3af',       // Gray - not yet submitted
  submitted: '#3b82f6',   // Blue - awaiting assignment
  assigned: '#8b5cf6',    // Purple - assigned to coordinator
  in_progress: '#f59e0b', // Orange - being worked on
  resolved: '#10b981',    // Green - completed
  rejected: '#ef4444'     // Red - rejected
};

export function getStatusColor(status) {
  return STATUS_COLORS[status] || '#6b7280';
}

export function getStatusLabel(status) {
  return STATUS_LABELS[status] || status;
}

export function formatStatusForDisplay(status) {
  return getStatusLabel(status);
}
