/**
 * Category Helpers
 * Manages report categories and display
 */

export const CATEGORIES = {
  BROKEN_WATER_POINT: 'broken_water_point',
  DAMAGED_EQUIPMENT: 'damaged_equipment',
  SERVICE_INTERRUPTION: 'service_interruption',
  SAFETY_CONCERN: 'safety_concern',
  MAINTENANCE_REQUIRED: 'maintenance_required'
};

export const CATEGORY_DISPLAY = {
  [CATEGORIES.BROKEN_WATER_POINT]: 'Broken Water Point',
  [CATEGORIES.DAMAGED_EQUIPMENT]: 'Damaged Equipment',
  [CATEGORIES.SERVICE_INTERRUPTION]: 'Service Interruption',
  [CATEGORIES.SAFETY_CONCERN]: 'Safety Concern',
  [CATEGORIES.MAINTENANCE_REQUIRED]: 'Maintenance Required'
};

export const CATEGORY_ICONS = {
  [CATEGORIES.BROKEN_WATER_POINT]: '??',
  [CATEGORIES.DAMAGED_EQUIPMENT]: '??',
  [CATEGORIES.SERVICE_INTERRUPTION]: '??',
  [CATEGORIES.SAFETY_CONCERN]: '??',
  [CATEGORIES.MAINTENANCE_REQUIRED]: '??'
};

export const CATEGORY_COLORS = {
  [CATEGORIES.BROKEN_WATER_POINT]: '#5E9EE8',
  [CATEGORIES.DAMAGED_EQUIPMENT]: '#F5A623',
  [CATEGORIES.SERVICE_INTERRUPTION]: '#D9614C',
  [CATEGORIES.SAFETY_CONCERN]: '#D9614C',
  [CATEGORIES.MAINTENANCE_REQUIRED]: '#8b5cf6'
};

export const CATEGORY_BG_COLORS = {
  [CATEGORIES.BROKEN_WATER_POINT]: '#EFF6FF',
  [CATEGORIES.DAMAGED_EQUIPMENT]: '#FEF3C7',
  [CATEGORIES.SERVICE_INTERRUPTION]: '#FCEDE9',
  [CATEGORIES.SAFETY_CONCERN]: '#FCEDE9',
  [CATEGORIES.MAINTENANCE_REQUIRED]: '#F5F3FF'
};

import { translate } from '../i18n';

export function formatCategoryForDisplay(category, lang = 'en') {
  const key = `category.${category}`;
  const translated = translate(lang, key);
  if (translated !== key) return translated;
  return CATEGORY_DISPLAY[category] || category;
}

export function getCategoryIcon(category) {
  return CATEGORY_ICONS[category] || '??';
}

export function getCategoryColor(category) {
  return CATEGORY_COLORS[category] || '#6E817B';
}

export function getCategoryBackgroundColor(category) {
  return CATEGORY_BG_COLORS[category] || '#F7F9F7';
}

export function getAllCategories() {
  return Object.values(CATEGORIES);
}

export function getCategoryOptions(lang = 'en') {
  return getAllCategories().map(category => ({
    value: category,
    label: formatCategoryForDisplay(category, lang),
    icon: getCategoryIcon(category),
    color: getCategoryColor(category)
  }));
}
