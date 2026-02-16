/**
 * @mot/canvas - Object Factory
 * Functions for creating and manipulating canvas objects
 */

import type { CanvasObject, CanvasObjectType, CanvasObjectUpdate } from '../core/types';
import { OBJECT_TYPE_DEFAULTS } from '../core/defaults';

let objectIdCounter = 0;

/**
 * Generate a unique object ID
 */
export function generateObjectId(): string {
  objectIdCounter += 1;
  return `obj_${Date.now()}_${objectIdCounter}`;
}

/**
 * Reset the object ID counter (useful for testing)
 */
export function resetObjectIdCounter(): void {
  objectIdCounter = 0;
}

/**
 * Create a new canvas object with defaults
 */
export function createCanvasObject(
  type: CanvasObjectType,
  x: number,
  y: number,
  overrides?: Partial<CanvasObject>
): CanvasObject {
  const defaults = OBJECT_TYPE_DEFAULTS[type];

  return {
    id: generateObjectId(),
    type,
    x,
    y,
    width: defaults.width,
    height: defaults.height,
    rotation: 0,
    shape: defaults.shape,
    fill: defaults.fill,
    stroke: defaults.stroke,
    strokeWidth: defaults.strokeWidth,
    opacity: 1,
    zIndex: 0,
    locked: false,
    hidden: false,
    ...overrides,
  };
}

/**
 * Clone a canvas object with a new ID
 */
export function cloneCanvasObject(
  obj: CanvasObject,
  offsetX: number = 20,
  offsetY: number = 20
): CanvasObject {
  return {
    ...obj,
    id: generateObjectId(),
    x: obj.x + offsetX,
    y: obj.y + offsetY,
  };
}

/**
 * Apply updates to a canvas object
 */
export function updateCanvasObject(
  obj: CanvasObject,
  updates: CanvasObjectUpdate
): CanvasObject {
  return { ...obj, ...updates };
}

/**
 * Move a canvas object by delta
 */
export function moveCanvasObject(
  obj: CanvasObject,
  deltaX: number,
  deltaY: number
): CanvasObject {
  return {
    ...obj,
    x: obj.x + deltaX,
    y: obj.y + deltaY,
  };
}

/**
 * Resize a canvas object
 */
export function resizeCanvasObject(
  obj: CanvasObject,
  width: number,
  height: number,
  anchorX?: number,
  anchorY?: number
): CanvasObject {
  const newObj = { ...obj, width, height };

  // Adjust position if anchor is provided
  if (anchorX !== undefined && anchorY !== undefined) {
    const scaleX = width / obj.width;
    const scaleY = height / obj.height;
    newObj.x = anchorX + (obj.x - anchorX) * scaleX;
    newObj.y = anchorY + (obj.y - anchorY) * scaleY;
  }

  return newObj;
}

/**
 * Rotate a canvas object
 */
export function rotateCanvasObject(
  obj: CanvasObject,
  rotation: number
): CanvasObject {
  return {
    ...obj,
    rotation: ((rotation % 360) + 360) % 360,
  };
}

/**
 * Set z-index for a canvas object
 */
export function setObjectZIndex(
  obj: CanvasObject,
  zIndex: number
): CanvasObject {
  return { ...obj, zIndex };
}

/**
 * Bring object to front (highest z-index)
 */
export function bringToFront(
  obj: CanvasObject,
  allObjects: CanvasObject[]
): CanvasObject {
  const maxZ = Math.max(...allObjects.map(o => o.zIndex || 0), 0);
  return { ...obj, zIndex: maxZ + 1 };
}

/**
 * Send object to back (lowest z-index)
 */
export function sendToBack(
  obj: CanvasObject,
  allObjects: CanvasObject[]
): CanvasObject {
  const minZ = Math.min(...allObjects.map(o => o.zIndex || 0), 0);
  return { ...obj, zIndex: minZ - 1 };
}

/**
 * Toggle object lock state
 */
export function toggleObjectLock(obj: CanvasObject): CanvasObject {
  return { ...obj, locked: !obj.locked };
}

/**
 * Toggle object visibility
 */
export function toggleObjectVisibility(obj: CanvasObject): CanvasObject {
  return { ...obj, hidden: !obj.hidden };
}

