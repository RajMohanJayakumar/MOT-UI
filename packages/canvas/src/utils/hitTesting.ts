/**
 * @mot/canvas - Hit Testing Utilities
 * Functions for detecting object selection and intersection
 */

import type { CanvasObject, SelectionBounds, Point } from '../core/types';
import { getObjectBounds, isPointInBounds, doBoundsIntersect } from './geometry';

/**
 * Check if a point hits an object (considering shape)
 */
export function hitTestObject(obj: CanvasObject, point: Point): boolean {
  if (obj.hidden || obj.locked) return false;

  const bounds = getObjectBounds(obj);

  // For circles/ellipses, use ellipse hit test
  if (obj.shape === 'CIRCLE' || obj.shape === 'ELLIPSE') {
    return hitTestEllipse(obj, point);
  }

  // For rectangles and polygons, use bounds
  return isPointInBounds(point, bounds);
}

/**
 * Hit test for ellipse/circle shapes
 */
function hitTestEllipse(obj: CanvasObject, point: Point): boolean {
  const cx = obj.x + obj.width / 2;
  const cy = obj.y + obj.height / 2;
  const rx = obj.width / 2;
  const ry = obj.height / 2;

  // Ellipse equation: (x-cx)²/rx² + (y-cy)²/ry² <= 1
  const dx = point.x - cx;
  const dy = point.y - cy;
  return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1;
}

/**
 * Find all objects at a given point
 */
export function findObjectsAtPoint(
  objects: CanvasObject[],
  point: Point
): CanvasObject[] {
  return objects
    .filter(obj => hitTestObject(obj, point))
    .sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0)); // Top-most first
}

/**
 * Find the topmost object at a given point
 */
export function findTopObjectAtPoint(
  objects: CanvasObject[],
  point: Point
): CanvasObject | null {
  const hits = findObjectsAtPoint(objects, point);
  return hits.length > 0 ? hits[0] : null;
}

/**
 * Find all objects within a selection rectangle
 */
export function findObjectsInRect(
  objects: CanvasObject[],
  rect: SelectionBounds,
  mode: 'intersect' | 'contain' = 'intersect'
): CanvasObject[] {
  return objects.filter(obj => {
    if (obj.hidden) return false;

    const objBounds = getObjectBounds(obj);

    if (mode === 'contain') {
      // Object must be fully contained within rect
      return (
        objBounds.x >= rect.x &&
        objBounds.y >= rect.y &&
        objBounds.x + objBounds.width <= rect.x + rect.width &&
        objBounds.y + objBounds.height <= rect.y + rect.height
      );
    }

    // Object must intersect with rect
    return doBoundsIntersect(objBounds, rect);
  });
}

/**
 * Check if an object is within a selection rectangle
 */
export function isObjectInRect(
  obj: CanvasObject,
  rect: SelectionBounds,
  mode: 'intersect' | 'contain' = 'intersect'
): boolean {
  if (obj.hidden) return false;

  const objBounds = getObjectBounds(obj);

  if (mode === 'contain') {
    return (
      objBounds.x >= rect.x &&
      objBounds.y >= rect.y &&
      objBounds.x + objBounds.width <= rect.x + rect.width &&
      objBounds.y + objBounds.height <= rect.y + rect.height
    );
  }

  return doBoundsIntersect(objBounds, rect);
}

/**
 * Get the resize handle at a point (if any)
 */
export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate';

export function getResizeHandleAtPoint(
  bounds: SelectionBounds,
  point: Point,
  handleSize: number = 8,
  zoom: number = 1
): ResizeHandle | null {
  const hs = handleSize / zoom;
  const { x, y, width, height } = bounds;

  // Corner handles
  if (isPointInBounds(point, { x: x - hs, y: y - hs, width: hs * 2, height: hs * 2 })) return 'nw';
  if (isPointInBounds(point, { x: x + width - hs, y: y - hs, width: hs * 2, height: hs * 2 })) return 'ne';
  if (isPointInBounds(point, { x: x + width - hs, y: y + height - hs, width: hs * 2, height: hs * 2 })) return 'se';
  if (isPointInBounds(point, { x: x - hs, y: y + height - hs, width: hs * 2, height: hs * 2 })) return 'sw';

  // Edge handles
  if (isPointInBounds(point, { x: x + width / 2 - hs, y: y - hs, width: hs * 2, height: hs * 2 })) return 'n';
  if (isPointInBounds(point, { x: x + width - hs, y: y + height / 2 - hs, width: hs * 2, height: hs * 2 })) return 'e';
  if (isPointInBounds(point, { x: x + width / 2 - hs, y: y + height - hs, width: hs * 2, height: hs * 2 })) return 's';
  if (isPointInBounds(point, { x: x - hs, y: y + height / 2 - hs, width: hs * 2, height: hs * 2 })) return 'w';

  // Rotation handle (above top center)
  const rotateY = y - 30 / zoom;
  if (isPointInBounds(point, { x: x + width / 2 - hs, y: rotateY - hs, width: hs * 2, height: hs * 2 })) return 'rotate';

  return null;
}

