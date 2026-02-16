/**
 * MOT Platform - Typography Tokens
 * Premium Enterprise SaaS Design System
 * 
 * @version 1.0.0
 */

/**
 * Font families
 */
export const fontFamily = {
  // Primary: Inter (body text, UI elements)
  sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
  
  // Alternative: Satoshi (modern, geometric)
  display: ['Satoshi', 'Inter', 'system-ui', 'sans-serif'],
  
  // Alternative: Manrope (rounded, friendly)
  rounded: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
  
  // Monospace: JetBrains Mono (code, data)
  mono: ['JetBrains Mono', 'Courier New', 'monospace'],
} as const;

/**
 * Font weights
 */
export const fontWeight = {
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,  // Headers
  bold: 700,      // Emphasis
  extrabold: 800,
  black: 900,
} as const;

/**
 * Font sizes with line heights
 */
export const fontSize = {
  xs: {
    size: '0.75rem',    // 12px
    lineHeight: '1rem', // 16px
  },
  sm: {
    size: '0.875rem',   // 14px
    lineHeight: '1.25rem', // 20px
  },
  base: {
    size: '1rem',       // 16px
    lineHeight: '1.5rem', // 24px
  },
  lg: {
    size: '1.125rem',   // 18px
    lineHeight: '1.75rem', // 28px
  },
  xl: {
    size: '1.25rem',    // 20px
    lineHeight: '1.75rem', // 28px
  },
  '2xl': {
    size: '1.5rem',     // 24px
    lineHeight: '2rem', // 32px
  },
  '3xl': {
    size: '1.875rem',   // 30px
    lineHeight: '2.25rem', // 36px
  },
  '4xl': {
    size: '2.25rem',    // 36px
    lineHeight: '2.5rem', // 40px
  },
  '5xl': {
    size: '3rem',       // 48px
    lineHeight: '1',    // 48px
  },
  '6xl': {
    size: '3.75rem',    // 60px
    lineHeight: '1',    // 60px
  },
} as const;

/**
 * Line heights
 */
export const lineHeight = {
  none: 1,
  tight: 1.25,
  snug: 1.375,
  normal: 1.5,
  relaxed: 1.625,
  loose: 2,
} as const;

/**
 * Letter spacing
 */
export const letterSpacing = {
  tighter: '-0.05em',
  tight: '-0.025em',
  normal: '0',
  wide: '0.025em',
  wider: '0.05em',
  widest: '0.1em',
} as const;

/**
 * Typography presets for common use cases
 */
export const typographyPresets = {
  // Display headings
  displayLarge: {
    fontFamily: fontFamily.display,
    fontSize: fontSize['5xl'].size,
    lineHeight: fontSize['5xl'].lineHeight,
    fontWeight: fontWeight.bold,
    letterSpacing: letterSpacing.tight,
  },
  displayMedium: {
    fontFamily: fontFamily.display,
    fontSize: fontSize['4xl'].size,
    lineHeight: fontSize['4xl'].lineHeight,
    fontWeight: fontWeight.bold,
    letterSpacing: letterSpacing.tight,
  },
  displaySmall: {
    fontFamily: fontFamily.display,
    fontSize: fontSize['3xl'].size,
    lineHeight: fontSize['3xl'].lineHeight,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.normal,
  },

  // Headings
  h1: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize['3xl'].size,
    lineHeight: fontSize['3xl'].lineHeight,
    fontWeight: fontWeight.bold,
    letterSpacing: letterSpacing.tight,
  },
  h2: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize['2xl'].size,
    lineHeight: fontSize['2xl'].lineHeight,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.tight,
  },
  h3: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.xl.size,
    lineHeight: fontSize.xl.lineHeight,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.normal,
  },
  h4: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.lg.size,
    lineHeight: fontSize.lg.lineHeight,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.normal,
  },
  h5: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.base.size,
    lineHeight: fontSize.base.lineHeight,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.normal,
  },
  h6: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.sm.size,
    lineHeight: fontSize.sm.lineHeight,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.wide,
  },

  // Body text
  bodyLarge: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.lg.size,
    lineHeight: fontSize.lg.lineHeight,
    fontWeight: fontWeight.normal,
    letterSpacing: letterSpacing.normal,
  },
  body: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.base.size,
    lineHeight: fontSize.base.lineHeight,
    fontWeight: fontWeight.normal,
    letterSpacing: letterSpacing.normal,
  },
  bodySmall: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.sm.size,
    lineHeight: fontSize.sm.lineHeight,
    fontWeight: fontWeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  // Labels
  label: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.sm.size,
    lineHeight: fontSize.sm.lineHeight,
    fontWeight: fontWeight.medium,
    letterSpacing: letterSpacing.normal,
  },
  labelSmall: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.xs.size,
    lineHeight: fontSize.xs.lineHeight,
    fontWeight: fontWeight.medium,
    letterSpacing: letterSpacing.wide,
  },

  // Buttons
  button: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.base.size,
    lineHeight: fontSize.base.lineHeight,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.normal,
  },
  buttonSmall: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.sm.size,
    lineHeight: fontSize.sm.lineHeight,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.normal,
  },

  // Captions
  caption: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.sm.size,
    lineHeight: fontSize.sm.lineHeight,
    fontWeight: fontWeight.normal,
    letterSpacing: letterSpacing.normal,
  },
  captionSmall: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.xs.size,
    lineHeight: fontSize.xs.lineHeight,
    fontWeight: fontWeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  // Code
  code: {
    fontFamily: fontFamily.mono,
    fontSize: fontSize.sm.size,
    lineHeight: fontSize.sm.lineHeight,
    fontWeight: fontWeight.normal,
    letterSpacing: letterSpacing.normal,
  },
  codeSmall: {
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs.size,
    lineHeight: fontSize.xs.lineHeight,
    fontWeight: fontWeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  // Overline (uppercase labels)
  overline: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.xs.size,
    lineHeight: fontSize.xs.lineHeight,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.widest,
    textTransform: 'uppercase' as const,
  },
} as const;

/**
 * CSS class utilities for typography
 */
export const typographyClasses = {
  displayLarge: 'font-display text-5xl font-bold tracking-tight',
  displayMedium: 'font-display text-4xl font-bold tracking-tight',
  displaySmall: 'font-display text-3xl font-semibold',
  
  h1: 'text-3xl font-bold tracking-tight',
  h2: 'text-2xl font-semibold tracking-tight',
  h3: 'text-xl font-semibold',
  h4: 'text-lg font-semibold',
  h5: 'text-base font-semibold',
  h6: 'text-sm font-semibold tracking-wide',
  
  bodyLarge: 'text-lg',
  body: 'text-base',
  bodySmall: 'text-sm',
  
  label: 'text-sm font-medium',
  labelSmall: 'text-xs font-medium tracking-wide',
  
  button: 'text-base font-semibold',
  buttonSmall: 'text-sm font-semibold',
  
  caption: 'text-sm',
  captionSmall: 'text-xs',
  
  code: 'font-mono text-sm',
  codeSmall: 'font-mono text-xs',
  
  overline: 'text-xs font-semibold tracking-widest uppercase',
} as const;

/**
 * Type definitions
 */
export type FontFamily = keyof typeof fontFamily;
export type FontWeight = keyof typeof fontWeight;
export type FontSize = keyof typeof fontSize;
export type TypographyPreset = keyof typeof typographyPresets;

