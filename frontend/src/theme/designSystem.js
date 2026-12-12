// FieldTracks Design System - Based on Figma Design

// Color Palette
export const colors = {
  // Backgrounds
  workspaceBackground: '#F5F8F6',
  sidebarBackground: '#0E2522',
  white: '#FFFFFF',
  metadataSurface: '#F7F9F7',
  
  // Text
  mainDark: '#17322E',
  mutedSecondary: '#6E817B',
  sidebarSecondary: '#9FB8AE',
  
  // Brand & Accents
  primaryGreen: '#1F765F',
  brightLime: '#CBF074',
  selectedNav: '#1D4B3F',
  
  // Borders
  subtleBorder: '#E7EEEA',
  
  // Status & Priority
  priorityBackground: '#FCEDE9',
  priorityText: '#D9614C',
  
  // Activity markers
  activityGreen: '#1F765F',
  activityBlue: '#5E9EE8',
  activityAmber: '#F5A623',
};

// Typography Scale (Inter font family)
export const typography = {
  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  
  // Sizes
  pageTitle: '24px',
  cardHeading: '14px',
  sectionHeading: '12px',
  bodyText: '13px',
  metadata: '11px',
  label: '10px',
  supporting: '9px',
  tiny: '8px',
  
  // Weights
  bold: 700,
  semiBold: 600,
  medium: 500,
  regular: 400,
};

// Spacing
export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  xxl: '32px',
};

// Border Radius
export const borderRadius = {
  sm: '10px',
  md: '12px',
  lg: '16px',
  pill: '100px',
};

// Layout
export const layout = {
  sidebarWidth: '240px',
  workspaceWidth: '1120px',
  frameWidth: '1360px',
  frameHeight: '1000px',
  workspacePadding: '32px',
};

// Component Styles
export const components = {
  button: {
    height: '42px',
    borderRadius: borderRadius.sm,
    paddingX: '16px',
  },
  
  card: {
    borderRadius: borderRadius.lg,
    padding: '20px',
    border: `1px solid ${colors.subtleBorder}`,
    background: colors.white,
  },
  
  badge: {
    borderRadius: borderRadius.pill,
    paddingX: '12px',
    paddingY: '6px',
    fontSize: typography.label,
    fontWeight: typography.semiBold,
  },
  
  metadataTile: {
    background: colors.metadataSurface,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
  },
};

export default {
  colors,
  typography,
  spacing,
  borderRadius,
  layout,
  components,
};
