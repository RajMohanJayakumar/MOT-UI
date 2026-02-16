// Animation Utilities for MOT Platform
// Simple, interesting animations for enhanced UX

// ============================================
// FADE ANIMATIONS
// ============================================

export const fadeIn = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.3 },
};

export const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 },
  transition: { duration: 0.4 },
};

export const fadeInDown = {
  initial: { opacity: 0, y: -20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.4 },
};

export const fadeInLeft = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
  transition: { duration: 0.4 },
};

export const fadeInRight = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 20 },
  transition: { duration: 0.4 },
};

// ============================================
// SCALE ANIMATIONS
// ============================================

export const scaleIn = {
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.9 },
  transition: { duration: 0.3 },
};

export const scaleUp = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.8 },
  transition: { duration: 0.4, type: 'spring', stiffness: 300 },
};

export const scalePop = {
  initial: { scale: 0 },
  animate: { scale: 1 },
  exit: { scale: 0 },
  transition: { duration: 0.3, type: 'spring', stiffness: 400, damping: 15 },
};

// ============================================
// SLIDE ANIMATIONS
// ============================================

export const slideInLeft = {
  initial: { x: -100, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: -100, opacity: 0 },
  transition: { duration: 0.4, type: 'spring', stiffness: 300 },
};

export const slideInRight = {
  initial: { x: 100, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: 100, opacity: 0 },
  transition: { duration: 0.4, type: 'spring', stiffness: 300 },
};

export const slideInUp = {
  initial: { y: 100, opacity: 0 },
  animate: { y: 0, opacity: 1 },
  exit: { y: 100, opacity: 0 },
  transition: { duration: 0.4, type: 'spring', stiffness: 300 },
};

export const slideInDown = {
  initial: { y: -100, opacity: 0 },
  animate: { y: 0, opacity: 1 },
  exit: { y: -100, opacity: 0 },
  transition: { duration: 0.4, type: 'spring', stiffness: 300 },
};

// ============================================
// STAGGER ANIMATIONS (for lists)
// ============================================

export const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export const staggerItem = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4 },
};

// ============================================
// BOUNCE ANIMATIONS
// ============================================

export const bounceIn = {
  initial: { opacity: 0, scale: 0.3 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.3 },
  transition: { duration: 0.5, type: 'spring', stiffness: 500, damping: 20 },
};

export const bounceScale = {
  initial: { scale: 1 },
  animate: { scale: [1, 1.1, 1] },
  transition: { duration: 0.3 },
};

// ============================================
// ROTATE ANIMATIONS
// ============================================

export const rotateIn = {
  initial: { opacity: 0, rotate: -180 },
  animate: { opacity: 1, rotate: 0 },
  exit: { opacity: 0, rotate: 180 },
  transition: { duration: 0.5 },
};

export const spin = {
  animate: { rotate: 360 },
  transition: { duration: 1, repeat: Infinity, ease: 'linear' },
};

// ============================================
// FLIP ANIMATIONS
// ============================================

export const flipIn = {
  initial: { opacity: 0, rotateY: -90 },
  animate: { opacity: 1, rotateY: 0 },
  exit: { opacity: 0, rotateY: 90 },
  transition: { duration: 0.5 },
};

// ============================================
// PULSE ANIMATIONS
// ============================================

export const pulse = {
  animate: {
    scale: [1, 1.05, 1],
    opacity: [1, 0.8, 1],
  },
  transition: {
    duration: 2,
    repeat: Infinity,
    ease: 'easeInOut',
  },
};

export const pulseGlow = {
  animate: {
    boxShadow: [
      '0 0 0 0 rgba(37, 99, 235, 0.4)',
      '0 0 0 10px rgba(37, 99, 235, 0)',
      '0 0 0 0 rgba(37, 99, 235, 0)',
    ],
  },
  transition: {
    duration: 2,
    repeat: Infinity,
  },
};

// ============================================
// SHAKE ANIMATIONS
// ============================================

export const shake = {
  animate: {
    x: [0, -10, 10, -10, 10, 0],
  },
  transition: {
    duration: 0.5,
  },
};

// ============================================
// HOVER ANIMATIONS
// ============================================

export const hoverScale = {
  whileHover: { scale: 1.05 },
  whileTap: { scale: 0.95 },
  transition: { duration: 0.2 },
};

export const hoverLift = {
  whileHover: { y: -5, boxShadow: '0 10px 30px rgba(0,0,0,0.15)' },
  whileTap: { y: 0 },
  transition: { duration: 0.2 },
};

export const hoverGlow = {
  whileHover: { boxShadow: '0 0 20px rgba(37, 99, 235, 0.5)' },
  transition: { duration: 0.3 },
};

// ============================================
// LOADING ANIMATIONS
// ============================================

export const loadingDots = {
  animate: {
    opacity: [0.3, 1, 0.3],
  },
  transition: {
    duration: 1.5,
    repeat: Infinity,
    ease: 'easeInOut',
  },
};

export const loadingSpinner = {
  animate: {
    rotate: 360,
  },
  transition: {
    duration: 1,
    repeat: Infinity,
    ease: 'linear',
  },
};

// ============================================
// SUCCESS/ERROR ANIMATIONS
// ============================================

export const successPop = {
  initial: { scale: 0, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  transition: { duration: 0.4, type: 'spring', stiffness: 500, damping: 25 },
};

export const errorShake = {
  animate: {
    x: [0, -10, 10, -10, 10, 0],
    backgroundColor: ['#ffffff', '#fee2e2', '#ffffff'],
  },
  transition: {
    duration: 0.5,
  },
};

// ============================================
// CARD ANIMATIONS
// ============================================

export const cardHover = {
  whileHover: {
    y: -8,
    boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
    transition: { duration: 0.3 },
  },
};

export const cardTap = {
  whileTap: { scale: 0.98 },
};

// ============================================
// NOTIFICATION ANIMATIONS
// ============================================

export const notificationSlideIn = {
  initial: { x: 400, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: 400, opacity: 0 },
  transition: { duration: 0.4, type: 'spring', stiffness: 300 },
};

// ============================================
// MODAL ANIMATIONS
// ============================================

export const modalBackdrop = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2 },
};

export const modalContent = {
  initial: { opacity: 0, scale: 0.9, y: 20 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.9, y: 20 },
  transition: { duration: 0.3, type: 'spring', stiffness: 300 },
};

// ============================================
// PAGE TRANSITION ANIMATIONS
// ============================================

export const pageTransition = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.4 },
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

// Delay animation by index (for stagger effect)
export const delayByIndex = (index: number, baseDelay: number = 0.1) => ({
  transition: { delay: index * baseDelay },
});

// Create custom animation
export const createAnimation = (
  initial: any,
  animate: any,
  exit?: any,
  transition?: any
) => ({
  initial,
  animate,
  exit: exit || initial,
  transition: transition || { duration: 0.3 },
});

