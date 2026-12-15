/**
 * Role and Account Status UI & Routing Helpers
 */

export const ROLES = {
  ADMIN: 'admin',
  COORDINATOR: 'coordinator',
  FIELD_WORKER: 'field_worker'
};

export const ACCOUNT_STATUSES = {
  PENDING: 'pending',
  ACTIVE: 'active',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended'
};

export function getDashboardPathForRole(role) {
  switch (role) {
    case ROLES.ADMIN:
      return '/admin/dashboard';
    case ROLES.COORDINATOR:
      return '/coordinator/dashboard';
    case ROLES.FIELD_WORKER:
      return '/worker/dashboard';
    default:
      return '/login';
  }
}

export function formatRoleLabel(role) {
  switch (role) {
    case ROLES.ADMIN:
      return 'Administrator';
    case ROLES.COORDINATOR:
      return 'Coordinator';
    case ROLES.FIELD_WORKER:
      return 'Field Worker';
    default:
      return role || 'Unknown';
  }
}

export function getRoleBadgeColors(role) {
  switch (role) {
    case ROLES.ADMIN:
      return { color: '#6D28D9', background: '#F3E8FF', border: '#DDD6FE' }; // Purple
    case ROLES.COORDINATOR:
      return { color: '#1D4ED8', background: '#DBEAFE', border: '#BFDBFE' }; // Blue
    case ROLES.FIELD_WORKER:
    default:
      return { color: '#15803D', background: '#DCFCE7', border: '#BBF7D0' }; // Green
  }
}

export function formatAccountStatusLabel(status) {
  switch (status) {
    case ACCOUNT_STATUSES.PENDING:
      return 'Pending';
    case ACCOUNT_STATUSES.ACTIVE:
      return 'Active';
    case ACCOUNT_STATUSES.REJECTED:
      return 'Rejected';
    case ACCOUNT_STATUSES.SUSPENDED:
      return 'Suspended';
    default:
      return status || 'Active';
  }
}

export function getAccountStatusBadgeColors(status) {
  switch (status) {
    case ACCOUNT_STATUSES.PENDING:
      return { color: '#B45309', background: '#FEF3C7', border: '#FDE68A' }; // Amber
    case ACCOUNT_STATUSES.ACTIVE:
      return { color: '#15803D', background: '#DCFCE7', border: '#BBF7D0' }; // Green
    case ACCOUNT_STATUSES.REJECTED:
      return { color: '#B91C1C', background: '#FEE2E2', border: '#FECACA' }; // Red
    case ACCOUNT_STATUSES.SUSPENDED:
    default:
      return { color: '#4B5563', background: '#F3F4F6', border: '#E5E7EB' }; // Gray
  }
}
