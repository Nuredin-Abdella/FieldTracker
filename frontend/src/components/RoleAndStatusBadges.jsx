import React from 'react';
import {
  formatRoleLabel,
  getRoleBadgeColors,
  formatAccountStatusLabel,
  getAccountStatusBadgeColors
} from '../utils/roleHelpers';
import { borderRadius, typography } from '../theme/designSystem';

export function RoleBadge({ role }) {
  const palette = getRoleBadgeColors(role);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 10px',
        borderRadius: borderRadius.pill,
        fontSize: typography.metadata,
        fontWeight: typography.semiBold,
        color: palette.color,
        background: palette.background,
        border: `1px solid ${palette.border}`,
        whiteSpace: 'nowrap'
      }}
    >
      {formatRoleLabel(role)}
    </span>
  );
}

export function AccountStatusBadge({ status }) {
  const palette = getAccountStatusBadgeColors(status);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 10px',
        borderRadius: borderRadius.pill,
        fontSize: typography.metadata,
        fontWeight: typography.semiBold,
        color: palette.color,
        background: palette.background,
        border: `1px solid ${palette.border}`,
        whiteSpace: 'nowrap'
      }}
    >
      {formatAccountStatusLabel(status)}
    </span>
  );
}
