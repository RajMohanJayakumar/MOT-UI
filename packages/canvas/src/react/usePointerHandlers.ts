/**
 * @mot/canvas - usePointerHandlers Hook
 * Unified pointer handling for mouse and touch with mobile support
 */

import { useCallback, useRef, useState } from 'react';
import type { Point, SelectionBounds, CanvasViewport } from '../core/types';

export interface PointerState {
  isPointerDown: boolean;
  startPoint: Point | null;
  currentPoint: Point | null;
  isDragging: boolean;
  isPinching: boolean;
  pinchDistance: number | null;
}

export interface PointerHandlers {
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onPointerCancel: (e: React.PointerEvent) => void;
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: (e: React.TouchEvent) => void;
}

export interface UsePointerHandlersOptions {
  viewport: CanvasViewport;
  containerRef: React.RefObject<HTMLElement | SVGSVGElement | null>;
  onDragStart?: (point: Point) => void;
  onDrag?: (point: Point, delta: Point) => void;
  onDragEnd?: (point: Point) => void;
  onClick?: (point: Point, e: React.PointerEvent) => void;
  onSelectionBox?: (bounds: SelectionBounds) => void;
  onPinchZoom?: (scale: number, center: Point) => void;
  onPan?: (delta: Point) => void;
  dragThreshold?: number;
}

/**
 * Get canvas coordinates from a pointer event
 */
function getCanvasPoint(
  e: React.PointerEvent | React.Touch,
  container: HTMLElement | SVGSVGElement,
  viewport: CanvasViewport
): Point {
  const rect = container.getBoundingClientRect();
  const clientX = e.clientX;
  const clientY = e.clientY;
  return {
    x: (clientX - rect.left - viewport.panX) / viewport.zoom,
    y: (clientY - rect.top - viewport.panY) / viewport.zoom,
  };
}

/**
 * Get screen coordinates from a pointer event
 */
function getScreenPoint(e: React.PointerEvent | React.Touch, container: HTMLElement | SVGSVGElement): Point {
  const rect = container.getBoundingClientRect();
  const clientX = e.clientX;
  const clientY = e.clientY;
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
  };
}

/**
 * Calculate distance between two touch points
 */
function getTouchDistance(touch1: React.Touch, touch2: React.Touch): number {
  const dx = touch2.clientX - touch1.clientX;
  const dy = touch2.clientY - touch1.clientY;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Get center point between two touches
 */
function getTouchCenter(touch1: React.Touch, touch2: React.Touch, container: HTMLElement | SVGSVGElement): Point {
  const rect = container.getBoundingClientRect();
  return {
    x: (touch1.clientX + touch2.clientX) / 2 - rect.left,
    y: (touch1.clientY + touch2.clientY) / 2 - rect.top,
  };
}

export function usePointerHandlers(options: UsePointerHandlersOptions): {
  handlers: PointerHandlers;
  state: PointerState;
  selectionBox: SelectionBounds | null;
} {
  const {
    viewport,
    containerRef,
    onDragStart,
    onDrag,
    onDragEnd,
    onClick,
    onSelectionBox,
    onPinchZoom,
    onPan,
    dragThreshold = 5,
  } = options;

  const [state, setState] = useState<PointerState>({
    isPointerDown: false,
    startPoint: null,
    currentPoint: null,
    isDragging: false,
    isPinching: false,
    pinchDistance: null,
  });

  const [selectionBox, setSelectionBox] = useState<SelectionBounds | null>(null);
  const lastPanPoint = useRef<Point | null>(null);
  const activePointers = useRef<Map<number, Point>>(new Map());

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (!containerRef.current) return;

    const canvasPoint = getCanvasPoint(e, containerRef.current, viewport);
    const screenPoint = getScreenPoint(e, containerRef.current);

    activePointers.current.set(e.pointerId, screenPoint);

    setState(prev => ({
      ...prev,
      isPointerDown: true,
      startPoint: canvasPoint,
      currentPoint: canvasPoint,
      isDragging: false,
    }));

    lastPanPoint.current = screenPoint;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }, [containerRef, viewport]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!containerRef.current) return;

    const canvasPoint = getCanvasPoint(e, containerRef.current, viewport);
    const screenPoint = getScreenPoint(e, containerRef.current);

    activePointers.current.set(e.pointerId, screenPoint);

    setState(prev => {
      if (!prev.isPointerDown || !prev.startPoint) {
        return { ...prev, currentPoint: canvasPoint };
      }

      const dx = canvasPoint.x - prev.startPoint.x;
      const dy = canvasPoint.y - prev.startPoint.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const shouldDrag = distance > dragThreshold;

      if (shouldDrag && !prev.isDragging) {
        onDragStart?.(prev.startPoint);
      }

      if (prev.isDragging || shouldDrag) {
        const delta = {
          x: canvasPoint.x - (prev.currentPoint?.x ?? canvasPoint.x),
          y: canvasPoint.y - (prev.currentPoint?.y ?? canvasPoint.y),
        };
        onDrag?.(canvasPoint, delta);

        // Update selection box
        if (onSelectionBox && prev.startPoint) {
          const box: SelectionBounds = {
            x: Math.min(prev.startPoint.x, canvasPoint.x),
            y: Math.min(prev.startPoint.y, canvasPoint.y),
            width: Math.abs(canvasPoint.x - prev.startPoint.x),
            height: Math.abs(canvasPoint.y - prev.startPoint.y),
          };
          setSelectionBox(box);
        }
      }

      // Handle panning
      if (lastPanPoint.current && onPan) {
        const panDelta = {
          x: screenPoint.x - lastPanPoint.current.x,
          y: screenPoint.y - lastPanPoint.current.y,
        };
        onPan(panDelta);
        lastPanPoint.current = screenPoint;
      }

      return {
        ...prev,
        currentPoint: canvasPoint,
        isDragging: prev.isDragging || shouldDrag,
      };
    });
  }, [containerRef, viewport, dragThreshold, onDragStart, onDrag, onSelectionBox, onPan]);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    if (!containerRef.current) return;

    const canvasPoint = getCanvasPoint(e, containerRef.current, viewport);
    activePointers.current.delete(e.pointerId);

    setState(prev => {
      if (prev.isDragging) {
        onDragEnd?.(canvasPoint);
        if (selectionBox) {
          onSelectionBox?.(selectionBox);
          setSelectionBox(null);
        }
      } else if (prev.isPointerDown && prev.startPoint) {
        onClick?.(canvasPoint, e);
      }

      return {
        ...prev,
        isPointerDown: false,
        isDragging: false,
        startPoint: null,
      };
    });

    lastPanPoint.current = null;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
  }, [containerRef, viewport, onClick, onDragEnd, onSelectionBox, selectionBox]);

  const onPointerCancel = useCallback((e: React.PointerEvent) => {
    activePointers.current.delete(e.pointerId);
    setState(prev => ({
      ...prev,
      isPointerDown: false,
      isDragging: false,
      isPinching: false,
      startPoint: null,
    }));
    setSelectionBox(null);
    lastPanPoint.current = null;
  }, []);

  // Touch handlers for pinch-to-zoom
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && containerRef.current) {
      const distance = getTouchDistance(e.touches[0], e.touches[1]);
      setState(prev => ({
        ...prev,
        isPinching: true,
        pinchDistance: distance,
      }));
    }
  }, [containerRef]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && state.isPinching && state.pinchDistance && containerRef.current) {
      const newDistance = getTouchDistance(e.touches[0], e.touches[1]);
      const scale = newDistance / state.pinchDistance;
      const center = getTouchCenter(e.touches[0], e.touches[1], containerRef.current);
      onPinchZoom?.(scale, center);
      setState(prev => ({ ...prev, pinchDistance: newDistance }));
    }
  }, [containerRef, state.isPinching, state.pinchDistance, onPinchZoom]);

  const onTouchEnd = useCallback(() => {
    setState(prev => ({
      ...prev,
      isPinching: false,
      pinchDistance: null,
    }));
  }, []);

  return {
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onTouchStart,
      onTouchMove,
      onTouchEnd,
    },
    state,
    selectionBox,
  };
}

