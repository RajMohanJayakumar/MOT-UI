/**
 * MOT Platform - Design Tokens
 * Premium Enterprise SaaS Design System
 * 
 * Central export for all design tokens
 * 
 * @version 1.0.0
 */

export * from './colors';
export * from './typography';
export * from './spacing';

import { colors, lightTheme, darkTheme, gradients } from './colors';
import { fontFamily, fontWeight, fontSize, typographyPresets } from './typography';
import { spacing, borderRadius, boxShadow, zIndex, opacity } from './spacing';

/**
 * Complete design token system
 */
export const tokens = {
  colors,
  lightTheme,
  darkTheme,
  gradients,
  fontFamily,
  fontWeight,
  fontSize,
  typographyPresets,
  spacing,
  borderRadius,
  boxShadow,
  zIndex,
  opacity,
} as const;

/**
 * Default export for convenience
 */
export default tokens;

