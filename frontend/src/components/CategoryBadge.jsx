import React from 'react';
import { getCategoryColor, getCategoryBackgroundColor, getCategoryIcon, formatCategoryForDisplay } from '../utils/categoryHelpers';
import { useTranslation } from '../hooks/useTranslation';
import { typography, borderRadius, spacing } from '../theme/designSystem';

export const CategoryBadge = ({ category, showIcon = true, size = 'default' }) => {
  const { language } = useTranslation();
  const color = getCategoryColor(category);
  const bgColor = getCategoryBackgroundColor(category);
  const icon = getCategoryIcon(category);
  const label = formatCategoryForDisplay(category, language);

  const sizeConfig = {
    small: {
      padding: `${spacing.xs} ${spacing.sm}`,
      fontSize: '10px',
      iconSize: 12
    },
    default: {
      padding: `${spacing.sm} ${spacing.md}`,
      fontSize: typography.supporting,
      iconSize: 14
    },
    large: {
      padding: `${spacing.md} ${spacing.lg}`,
      fontSize: typography.bodyText,
      iconSize: 16
    }
  };

  const config = sizeConfig[size] || sizeConfig.default;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: spacing.xs,
        padding: config.padding,
        background: bgColor,
        color: color,
        borderRadius: borderRadius.pill,
        fontSize: config.fontSize,
        fontWeight: typography.semiBold,
        border: `1px solid ${color}30`,
        whiteSpace: 'nowrap'
      }}
      title={label}
    >
      {showIcon && <span style={{ fontSize: config.iconSize === 12 ? '10px' : config.iconSize === 14 ? '12px' : '14px' }}>{icon}</span>}
      <span>{label}</span>
    </div>
  );
};

export default CategoryBadge;
