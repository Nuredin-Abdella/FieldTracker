/**
 * Backend Category Helpers
 * Validates and manages report categories
 */

const CATEGORIES = {
  BROKEN_WATER_POINT: 'broken_water_point',
  DAMAGED_EQUIPMENT: 'damaged_equipment',
  SERVICE_INTERRUPTION: 'service_interruption',
  SAFETY_CONCERN: 'safety_concern',
  MAINTENANCE_REQUIRED: 'maintenance_required'
};

const CATEGORY_DISPLAY = {
  [CATEGORIES.BROKEN_WATER_POINT]: 'Broken Water Point',
  [CATEGORIES.DAMAGED_EQUIPMENT]: 'Damaged Equipment',
  [CATEGORIES.SERVICE_INTERRUPTION]: 'Service Interruption',
  [CATEGORIES.SAFETY_CONCERN]: 'Safety Concern',
  [CATEGORIES.MAINTENANCE_REQUIRED]: 'Maintenance Required'
};

/**
 * Validate category value
 * @param {string} category - Category to validate
 * @returns {{valid: boolean, error: string|null}}
 */
function validateCategory(category) {
  if (!category) {
    return {
      valid: false,
      error: 'Category is required'
    };
  }

  if (!Object.values(CATEGORIES).includes(category)) {
    return {
      valid: false,
      error: `Invalid category: ${category}. Valid categories are: ${Object.values(CATEGORIES).join(', ')}`
    };
  }

  return { valid: true, error: null };
}

/**
 * Format category for display
 * @param {string} category - Category value
 * @returns {string}
 */
function formatCategoryForDisplay(category) {
  return CATEGORY_DISPLAY[category] || category;
}

/**
 * Get all valid categories
 * @returns {string[]}
 */
function getAllCategories() {
  return Object.values(CATEGORIES);
}

module.exports = {
  CATEGORIES,
  CATEGORY_DISPLAY,
  validateCategory,
  formatCategoryForDisplay,
  getAllCategories
};
