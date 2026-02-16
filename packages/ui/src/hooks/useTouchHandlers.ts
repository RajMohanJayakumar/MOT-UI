'use client';

import { useRef, useCallback } from 'react';

interface SwipeHandlers {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
}

interface TouchPosition {
  x: number;
  y: number;
  time: number;
}

/**
 * Hook for handling touch gestures (swipe, tap, long press)
 * Mobile-friendly touch interactions
 */
export function useSwipe(handlers: SwipeHandlers, threshold = 50) {
  const touchStart = useRef<TouchPosition | null>(null);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStart.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
  }, []);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStart.current) return;

    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStart.current.x;
    const deltaY = touch.clientY - touchStart.current.y;
    const deltaTime = Date.now() - touchStart.current.time;

    // Only trigger if swipe is fast enough (< 300ms)
    if (deltaTime > 300) {
      touchStart.current = null;
      return;
    }

    // Determine swipe direction
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      // Horizontal swipe
      if (Math.abs(deltaX) > threshold) {
        if (deltaX > 0) {
          handlers.onSwipeRight?.();
        } else {
          handlers.onSwipeLeft?.();
        }
      }
    } else {
      // Vertical swipe
      if (Math.abs(deltaY) > threshold) {
        if (deltaY > 0) {
          handlers.onSwipeDown?.();
        } else {
          handlers.onSwipeUp?.();
        }
      }
    }

    touchStart.current = null;
  }, [handlers, threshold]);

  return {
    onTouchStart,
    onTouchEnd,
  };
}

/**
 * Hook for handling long press on mobile
 */
export function useLongPress(
  onLongPress: () => void,
  { delay = 500 }: { delay?: number } = {}
) {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const start = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    timeoutRef.current = setTimeout(() => {
      onLongPress();
    }, delay);
  }, [onLongPress, delay]);

  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  return {
    onMouseDown: start,
    onMouseUp: cancel,
    onMouseLeave: cancel,
    onTouchStart: start,
    onTouchEnd: cancel,
  };
}

/**
 * Hook for preventing pull-to-refresh on mobile
 */
export function usePreventPullToRefresh() {
  const preventPullToRefresh = useCallback((e: TouchEvent) => {
    const target = e.target as HTMLElement;
    const scrollableParent = target.closest('[data-scrollable]');
    
    if (!scrollableParent) {
      // Prevent pull-to-refresh if not in a scrollable container
      if (window.scrollY === 0) {
        e.preventDefault();
      }
    }
  }, []);

  return {
    onTouchMove: preventPullToRefresh,
  };
}

/**
 * Hook for handling tap (click) with touch feedback
 */
export function useTap(onTap: () => void, { delay = 200 }: { delay?: number } = {}) {
  const touchStart = useRef<number>(0);

  const onTouchStart = useCallback(() => {
    touchStart.current = Date.now();
  }, []);

  const onTouchEnd = useCallback(() => {
    const touchDuration = Date.now() - touchStart.current;
    
    // Only trigger if touch is quick (< delay ms)
    if (touchDuration < delay) {
      onTap();
    }
  }, [onTap, delay]);

  return {
    onTouchStart,
    onTouchEnd,
  };
}

