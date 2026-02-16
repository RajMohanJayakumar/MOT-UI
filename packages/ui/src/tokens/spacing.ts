/**
 * MOT Platform - Spacing Tokens
 * Premium Enterprise SaaS Design System
 * 
 * Base Unit: 4px (0.25rem)
 * 
 * @version 1.0.0
 */

/**
 * Spacing scale (4px base unit)
 */
export const spacing = {
  0: '0',
  px: '1px',
  0.5: '0.125rem',  // 2px
  1: '0.25rem',     // 4px
  1.5: '0.375rem',  // 6px
  2: '0.5rem',      // 8px
  2.5: '0.625rem',  // 10px
  3: '0.75rem',     // 12px
  3.5: '0.875rem',  // 14px
  4: '1rem',        // 16px
  5: '1.25rem',     // 20px
  6: '1.5rem',      // 24px
  7: '1.75rem',     // 28px
  8: '2rem',        // 32px
  9: '2.25rem',     // 36px
  10: '2.5rem',     // 40px
  11: '2.75rem',    // 44px
  12: '3rem',       // 48px
  14: '3.5rem',     // 56px
  16: '4rem',       // 64px
  20: '5rem',       // 80px
  24: '6rem',       // 96px
  28: '7rem',       // 112px
  32: '8rem',       // 128px
  36: '9rem',       // 144px
  40: '10rem',      // 160px
  44: '11rem',      // 176px
  48: '12rem',      // 192px
  52: '13rem',      // 208px
  56: '14rem',      // 224px
  60: '15rem',      // 240px
  64: '16rem',      // 256px
  72: '18rem',      // 288px
  80: '20rem',      // 320px
  96: '24rem',      // 384px
} as const;

/**
 * Component-specific spacing presets
 */
export const componentSpacing = {
  // Card padding
  card: {
    sm: spacing[4],   // 16px
    md: spacing[6],   // 24px
    lg: spacing[8],   // 32px
  },

  // Button padding
  button: {
    sm: {
      x: spacing[3],  // 12px
      y: spacing[1.5], // 6px
    },
    md: {
      x: spacing[6],  // 24px
      y: spacing[2],  // 8px
    },
    lg: {
      x: spacing[8],  // 32px
      y: spacing[3],  // 12px
    },
  },

  // Input padding
  input: {
    sm: {
      x: spacing[3],  // 12px
      y: spacing[1.5], // 6px
    },
    md: {
      x: spacing[4],  // 16px
      y: spacing[2],  // 8px
    },
    lg: {
      x: spacing[5],  // 20px
      y: spacing[3],  // 12px
    },
  },

  // Modal padding
  modal: {
    sm: spacing[6],   // 24px
    md: spacing[8],   // 32px
    lg: spacing[10],  // 40px
  },

  // Section spacing
  section: {
    sm: spacing[8],   // 32px
    md: spacing[12],  // 48px
    lg: spacing[16],  // 64px
    xl: spacing[24],  // 96px
  },

  // Grid gap
  grid: {
    sm: spacing[4],   // 16px
    md: spacing[6],   // 24px
    lg: spacing[8],   // 32px
  },

  // Stack spacing (vertical)
  stack: {
    xs: spacing[2],   // 8px
    sm: spacing[4],   // 16px
    md: spacing[6],   // 24px
    lg: spacing[8],   // 32px
    xl: spacing[12],  // 48px
  },

  // Inline spacing (horizontal)
  inline: {
    xs: spacing[1],   // 4px
    sm: spacing[2],   // 8px
    md: spacing[3],   // 12px
    lg: spacing[4],   // 16px
    xl: spacing[6],   // 24px
  },
} as const;

/**
 * Layout spacing presets
 */
export const layoutSpacing = {
  // Container padding
  container: {
    mobile: spacing[4],   // 16px
    tablet: spacing[6],   // 24px
    desktop: spacing[8],  // 32px
  },

  // Page padding
  page: {
    top: spacing[8],      // 32px
    bottom: spacing[12],  // 48px
    x: spacing[6],        // 24px
  },

  // Sidebar width
  sidebar: {
    collapsed: spacing[16], // 64px
    expanded: spacing[64],  // 256px
  },

  // Header height
  header: {
    mobile: spacing[14],  // 56px
    desktop: spacing[16], // 64px
  },

  // Footer height
  footer: {
    sm: spacing[16],      // 64px
    md: spacing[20],      // 80px
    lg: spacing[24],      // 96px
  },
} as const;

/**
 * Border radius scale
 */
export const borderRadius = {
  none: '0',
  sm: '0.125rem',     // 2px
  DEFAULT: '0.25rem', // 4px
  md: '0.375rem',     // 6px
  lg: '0.5rem',       // 8px
  xl: '0.75rem',      // 12px
  '2xl': '1rem',      // 16px
  '3xl': '1.5rem',    // 24px
  full: '9999px',     // Circular
} as const;

/**
 * Component-specific border radius
 */
export const componentRadius = {
  button: borderRadius.md,    // 6px
  card: borderRadius.lg,      // 8px
  modal: borderRadius.xl,     // 12px
  input: borderRadius.md,     // 6px
  badge: borderRadius.full,   // Circular
  avatar: borderRadius.full,  // Circular
  image: borderRadius.lg,     // 8px
} as const;

/**
 * Shadow scale
 */
export const boxShadow = {
  none: 'none',
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  DEFAULT: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',
} as const;

/**
 * Component-specific shadows
 */
export const componentShadow = {
  card: boxShadow.sm,
  cardHover: boxShadow.md,
  modal: boxShadow.xl,
  dropdown: boxShadow.lg,
  button: boxShadow.sm,
  buttonHover: boxShadow.md,
} as const;

/**
 * Z-index scale
 */
export const zIndex = {
  0: 0,
  10: 10,
  20: 20,
  30: 30,
  40: 40,
  50: 50,
  auto: 'auto',
  
  // Named layers
  base: 0,
  dropdown: 1000,
  sticky: 1100,
  fixed: 1200,
  modalBackdrop: 1300,
  modal: 1400,
  popover: 1500,
  tooltip: 1600,
  notification: 1700,
} as const;

/**
 * Opacity scale
 */
export const opacity = {
  0: '0',
  5: '0.05',
  10: '0.1',
  20: '0.2',
  25: '0.25',
  30: '0.3',
  40: '0.4',
  50: '0.5',
  60: '0.6',
  70: '0.7',
  75: '0.75',
  80: '0.8',
  90: '0.9',
  95: '0.95',
  100: '1',
} as const;

/**
 * CSS class utilities for spacing
 */
export const spacingClasses = {
  // Card padding
  cardSm: 'p-4',
  cardMd: 'p-6',
  cardLg: 'p-8',

  // Section spacing
  sectionSm: 'space-y-8',
  sectionMd: 'space-y-12',
  sectionLg: 'space-y-16',

  // Grid gap
  gridSm: 'gap-4',
  gridMd: 'gap-6',
  gridLg: 'gap-8',

  // Stack spacing
  stackXs: 'space-y-2',
  stackSm: 'space-y-4',
  stackMd: 'space-y-6',
  stackLg: 'space-y-8',

  // Inline spacing
  inlineXs: 'space-x-1',
  inlineSm: 'space-x-2',
  inlineMd: 'space-x-3',
  inlineLg: 'space-x-4',
} as const;

/**
 * Type definitions
 */
export type Spacing = keyof typeof spacing;
export type BorderRadius = keyof typeof borderRadius;
export type BoxShadow = keyof typeof boxShadow;
export type ZIndex = keyof typeof zIndex;
export type Opacity = keyof typeof opacity;

