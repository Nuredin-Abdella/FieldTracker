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

import { translate } from '../i18n';

export function formatRoleLabel(role, lang = 'en') {
  switch (role) {
    case ROLES.ADMIN:
      return translate(lang, 'role.admin');
    case ROLES.COORDINATOR:
      return translate(lang, 'role.coordinator');
    case ROLES.FIELD_WORKER:
      return translate(lang, 'role.field_worker');
    default:
      return role || translate(lang, 'role.unknown');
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

export function formatAccountStatusLabel(status, lang = 'en') {
  switch (status) {
    case ACCOUNT_STATUSES.PENDING:
      return translate(lang, 'accountStatus.pending');
    case ACCOUNT_STATUSES.ACTIVE:
      return translate(lang, 'accountStatus.active');
    case ACCOUNT_STATUSES.REJECTED:
      return translate(lang, 'accountStatus.rejected');
    case ACCOUNT_STATUSES.SUSPENDED:
      return translate(lang, 'accountStatus.suspended');
    default:
      return status || translate(lang, 'accountStatus.active');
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
