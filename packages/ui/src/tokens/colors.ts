/**
 * MOT Platform - Color Tokens
 * Premium Enterprise SaaS Design System
 * 
 * @version 1.0.0
 */

export const colors = {
  // MOT Blue - Primary Brand Color
  motBlue: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#2563EB',  // Primary
    600: '#1D4ED8',
    700: '#1E40AF',
    800: '#1E3A8A',
    900: '#1E3A70',
  },

  // Deep Navy - Background & Headers
  deepNavy: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',  // Primary Background
  },

  // Slate - Secondary Backgrounds
  slate: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
  },

  // Success - Green
  success: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    300: '#86EFAC',
    400: '#4ADE80',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
    900: '#14532D',
  },

  // Warning - Amber
  warning: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    200: '#FDE68A',
    300: '#FCD34D',
    400: '#FBBF24',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
    800: '#92400E',
    900: '#78350F',
  },

  // Error - Red
  error: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    200: '#FECACA',
    300: '#FCA5A5',
    400: '#F87171',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
    800: '#991B1B',
    900: '#7F1D1D',
  },

  // Info - Cyan
  info: {
    50: '#ECFEFF',
    100: '#CFFAFE',
    200: '#A5F3FC',
    300: '#67E8F9',
    400: '#22D3EE',
    500: '#06B6D4',
    600: '#0891B2',
    700: '#0E7490',
    800: '#155E75',
    900: '#164E63',
  },

  // Neutral - Gray
  gray: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },
} as const;

/**
 * Semantic color mappings for light theme
 */
export const lightTheme = {
  // Backgrounds
  background: {
    primary: colors.gray[50],
    secondary: colors.gray[100],
    tertiary: colors.gray[200],
    card: '#FFFFFF',
    hover: colors.gray[100],
    active: colors.gray[200],
  },

  // Text
  text: {
    primary: colors.gray[900],
    secondary: colors.gray[600],
    tertiary: colors.gray[500],
    inverse: '#FFFFFF',
    link: colors.motBlue[500],
    linkHover: colors.motBlue[600],
  },

  // Borders
  border: {
    default: colors.gray[200],
    hover: colors.gray[300],
    focus: colors.motBlue[500],
    error: colors.error[500],
  },

  // Status
  status: {
    success: colors.success[500],
    warning: colors.warning[500],
    error: colors.error[500],
    info: colors.info[500],
  },

  // Interactive
  interactive: {
    primary: colors.motBlue[500],
    primaryHover: colors.motBlue[600],
    primaryActive: colors.motBlue[700],
    secondary: colors.gray[200],
    secondaryHover: colors.gray[300],
    secondaryActive: colors.gray[400],
  },
} as const;

/**
 * Semantic color mappings for dark theme
 */
export const darkTheme = {
  // Backgrounds
  background: {
    primary: colors.deepNavy[900],
    secondary: colors.slate[800],
    tertiary: colors.slate[700],
    card: colors.slate[800],
    hover: colors.slate[700],
    active: colors.slate[600],
  },

  // Text
  text: {
    primary: '#FFFFFF',
    secondary: colors.gray[300],
    tertiary: colors.gray[400],
    inverse: colors.gray[900],
    link: colors.motBlue[400],
    linkHover: colors.motBlue[300],
  },

  // Borders
  border: {
    default: colors.slate[700],
    hover: colors.slate[600],
    focus: colors.motBlue[500],
    error: colors.error[500],
  },

  // Status
  status: {
    success: colors.success[400],
    warning: colors.warning[400],
    error: colors.error[400],
    info: colors.info[400],
  },

  // Interactive
  interactive: {
    primary: colors.motBlue[500],
    primaryHover: colors.motBlue[400],
    primaryActive: colors.motBlue[600],
    secondary: colors.slate[700],
    secondaryHover: colors.slate[600],
    secondaryActive: colors.slate[500],
  },
} as const;

/**
 * Gradient definitions
 */
export const gradients = {
  // Metric card gradients
  blue: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
  green: 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)',
  amber: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
  red: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
  purple: 'linear-gradient(135deg, #A855F7 0%, #9333EA 100%)',
  cyan: 'linear-gradient(135deg, #06B6D4 0%, #0891B2 100%)',

  // Background gradients
  hero: 'linear-gradient(180deg, #0F172A 0%, #1E293B 100%)',
  subtle: 'linear-gradient(180deg, #F9FAFB 0%, #F3F4F6 100%)',
} as const;

/**
 * CSS variable names for theming
 */
export const cssVariables = {
  // Backgrounds
  '--bg-primary': 'background.primary',
  '--bg-secondary': 'background.secondary',
  '--bg-tertiary': 'background.tertiary',
  '--bg-card': 'background.card',
  '--bg-hover': 'background.hover',
  '--bg-active': 'background.active',

  // Text
  '--text-primary': 'text.primary',
  '--text-secondary': 'text.secondary',
  '--text-tertiary': 'text.tertiary',
  '--text-inverse': 'text.inverse',
  '--text-link': 'text.link',
  '--text-link-hover': 'text.linkHover',

  // Borders
  '--border-default': 'border.default',
  '--border-hover': 'border.hover',
  '--border-focus': 'border.focus',
  '--border-error': 'border.error',

  // Status
  '--status-success': 'status.success',
  '--status-warning': 'status.warning',
  '--status-error': 'status.error',
  '--status-info': 'status.info',

  // Interactive
  '--interactive-primary': 'interactive.primary',
  '--interactive-primary-hover': 'interactive.primaryHover',
  '--interactive-primary-active': 'interactive.primaryActive',
  '--interactive-secondary': 'interactive.secondary',
  '--interactive-secondary-hover': 'interactive.secondaryHover',
  '--interactive-secondary-active': 'interactive.secondaryActive',
} as const;

/**
 * Type definitions
 */
export type ColorScale = typeof colors.motBlue;
export type ThemeColors = typeof lightTheme;
export type GradientKey = keyof typeof gradients;

