/**
 * @mot/canvas - Geometry Utilities
 * Pure functions for geometric calculations
 */

import type { CanvasObject, SelectionBounds, Point } from '../core/types';

/**
 * Get the bounding box of a canvas object
 */
export function getObjectBounds(obj: CanvasObject): SelectionBounds {
  return {
    x: obj.x,
    y: obj.y,
    width: obj.width,
    height: obj.height,
  };
}

/**
 * Get the combined bounding box of multiple objects
 */
export function getSelectionBounds(objects: CanvasObject[]): SelectionBounds | null {
  if (objects.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const obj of objects) {
    minX = Math.min(minX, obj.x);
    minY = Math.min(minY, obj.y);
    maxX = Math.max(maxX, obj.x + obj.width);
    maxY = Math.max(maxY, obj.y + obj.height);
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/**
 * Check if a point is inside bounds
 */
export function isPointInBounds(point: Point, bounds: SelectionBounds): boolean {
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
}

/**
 * Check if two bounds intersect
 */
export function doBoundsIntersect(a: SelectionBounds, b: SelectionBounds): boolean {
  return !(
    a.x + a.width < b.x ||
    b.x + b.width < a.x ||
    a.y + a.height < b.y ||
    b.y + b.height < a.y
  );
}

/**
 * Get the center point of bounds
 */
export function getBoundsCenter(bounds: SelectionBounds): Point {
  return {
    x: bounds.x + bounds.width / 2,
    y: bounds.y + bounds.height / 2,
  };
}

/**
 * Get the center point of an object
 */
export function getObjectCenter(obj: CanvasObject): Point {
  return {
    x: obj.x + obj.width / 2,
    y: obj.y + obj.height / 2,
  };
}

/**
 * Calculate distance between two points
 */
export function distance(a: Point, b: Point): number {
  return Math.sqrt(Math.pow(b.x - a.x, 2) + Math.pow(b.y - a.y, 2));
}

/**
 * Rotate a point around an origin
 */
export function rotatePoint(point: Point, origin: Point, angleDegrees: number): Point {
  const angleRad = (angleDegrees * Math.PI) / 180;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}

/**
 * Normalize angle to 0-360 range
 */
export function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

/**
 * Snap value to grid
 */
export function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}

/**
 * Snap point to grid
 */
export function snapPointToGrid(point: Point, gridSize: number): Point {
  return {
    x: snapToGrid(point.x, gridSize),
    y: snapToGrid(point.y, gridSize),
  };
}

/**
 * Expand bounds by a margin
 */
export function expandBounds(bounds: SelectionBounds, margin: number): SelectionBounds {
  return {
    x: bounds.x - margin,
    y: bounds.y - margin,
    width: bounds.width + margin * 2,
    height: bounds.height + margin * 2,
  };
}

/**
 * Check if an object is within canvas bounds
 */
export function isWithinCanvas(obj: CanvasObject, canvasWidth: number, canvasHeight: number): boolean {
  return (
    obj.x >= 0 &&
    obj.y >= 0 &&
    obj.x + obj.width <= canvasWidth &&
    obj.y + obj.height <= canvasHeight
  );
}

/**
 * Clamp object position to canvas bounds
 */
export function clampToCanvas(
  obj: CanvasObject,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(canvasWidth - obj.width, obj.x)),
    y: Math.max(0, Math.min(canvasHeight - obj.height, obj.y)),
  };
}

/**
 * Check if an object collides with any other objects in a list
 * @returns The first object that collides with the target, or null if no collision
 */
export function findCollision(
  target: CanvasObject,
  others: CanvasObject[],
  excludeIds?: string[]
): CanvasObject | null {
  const targetBounds = getObjectBounds(target);
  for (const other of others) {
    if (other.id === target.id) continue;
    if (excludeIds?.includes(other.id)) continue;
    if (other.hidden) continue;

    const otherBounds = getObjectBounds(other);
    if (doBoundsIntersect(targetBounds, otherBounds)) {
      return other;
    }
  }
  return null;
}

/**
 * Check if any objects in a set collide with others
 * @returns Array of collision pairs
 */
export function findAllCollisions(
  objects: CanvasObject[]
): Array<{ a: CanvasObject; b: CanvasObject }> {
  const collisions: Array<{ a: CanvasObject; b: CanvasObject }> = [];
  const visibleObjects = objects.filter(o => !o.hidden);

  for (let i = 0; i < visibleObjects.length; i++) {
    for (let j = i + 1; j < visibleObjects.length; j++) {
      const a = visibleObjects[i];
      const b = visibleObjects[j];
      const aBounds = getObjectBounds(a);
      const bBounds = getObjectBounds(b);
      if (doBoundsIntersect(aBounds, bBounds)) {
        collisions.push({ a, b });
      }
    }
  }
  return collisions;
}

/**
 * Find a non-colliding position for an object by shifting it
 * Tries to find the nearest valid position
 */
export function findNonCollidingPosition(
  target: CanvasObject,
  others: CanvasObject[],
  gridSize: number = 10
): { x: number; y: number } | null {
  const maxAttempts = 50;
  let offsetX = 0;
  let offsetY = 0;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const testObj = { ...target, x: target.x + offsetX, y: target.y + offsetY };
    if (!findCollision(testObj, others)) {
      return { x: testObj.x, y: testObj.y };
    }

    // Spiral outward
    if (attempt % 4 === 0) offsetX += gridSize;
    else if (attempt % 4 === 1) offsetY += gridSize;
    else if (attempt % 4 === 2) offsetX -= gridSize * 2;
    else offsetY -= gridSize * 2;
  }

  return null; // No valid position found
}

