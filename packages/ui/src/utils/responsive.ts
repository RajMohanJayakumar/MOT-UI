/**
 * Mobile-first responsive utilities
 */

/**
 * Breakpoint values (in pixels)
 */
export const BREAKPOINTS = {
  mobile: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

/**
 * Common mobile device widths
 */
export const DEVICE_WIDTHS = {
  'iphone-se': 320,
  'iphone-12': 390,
  'iphone-12-pro-max': 428,
  'ipad-mini': 768,
  'ipad-pro': 1024,
} as const;

/**
 * Minimum touch target size (44x44px - Apple HIG, 48x48px - Material Design)
 */
export const MIN_TOUCH_TARGET = 44;

/**
 * Check if current viewport is mobile
 */
export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < BREAKPOINTS.md;
}

/**
 * Check if current viewport is tablet
 */
export function isTabletViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= BREAKPOINTS.md && window.innerWidth < BREAKPOINTS.lg;
}

/**
 * Check if current viewport is desktop
 */
export function isDesktopViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= BREAKPOINTS.lg;
}

/**
 * Get current breakpoint name
 */
export function getCurrentBreakpoint(): keyof typeof BREAKPOINTS {
  if (typeof window === 'undefined') return 'mobile';
  
  const width = window.innerWidth;
  
  if (width >= BREAKPOINTS['2xl']) return '2xl';
  if (width >= BREAKPOINTS.xl) return 'xl';
  if (width >= BREAKPOINTS.lg) return 'lg';
  if (width >= BREAKPOINTS.md) return 'md';
  if (width >= BREAKPOINTS.sm) return 'sm';
  return 'mobile';
}

/**
 * Clamp a value for responsive sizing
 */
export function clampResponsive(
  min: number,
  preferred: number,
  max: number
): string {
  return `clamp(${min}px, ${preferred}vw, ${max}px)`;
}

/**
 * Generate responsive font size using clamp
 */
export function responsiveFontSize(
  minSize: number,
  maxSize: number,
  minViewport = BREAKPOINTS.mobile,
  maxViewport = BREAKPOINTS.xl
): string {
  const slope = (maxSize - minSize) / (maxViewport - minViewport);
  const yAxisIntersection = -minViewport * slope + minSize;
  
  return `clamp(${minSize}px, ${yAxisIntersection}px + ${slope * 100}vw, ${maxSize}px)`;
}

/**
 * Check if device supports touch
 */
export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    // @ts-ignore - for older browsers
    navigator.msMaxTouchPoints > 0
  );
}

/**
 * Check if device is in portrait mode
 */
export function isPortrait(): boolean {
  if (typeof window === 'undefined') return true;
  return window.innerHeight > window.innerWidth;
}

/**
 * Check if device is in landscape mode
 */
export function isLandscape(): boolean {
  return !isPortrait();
}

/**
 * Get safe area insets (for notched devices)
 */
export function getSafeAreaInsets() {
  if (typeof window === 'undefined' || typeof getComputedStyle === 'undefined') {
    return { top: 0, right: 0, bottom: 0, left: 0 };
  }

  const style = getComputedStyle(document.documentElement);
  
  return {
    top: parseInt(style.getPropertyValue('env(safe-area-inset-top)') || '0'),
    right: parseInt(style.getPropertyValue('env(safe-area-inset-right)') || '0'),
    bottom: parseInt(style.getPropertyValue('env(safe-area-inset-bottom)') || '0'),
    left: parseInt(style.getPropertyValue('env(safe-area-inset-left)') || '0'),
  };
}

/**
 * Conditionally apply classes based on breakpoint
 */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

