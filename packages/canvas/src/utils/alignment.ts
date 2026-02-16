/**
 * @mot/canvas - Alignment Utilities
 * Functions for snapping and alignment guides
 */

import type { CanvasObject, SelectionBounds, Point } from '../core/types';
import { getObjectBounds, getSelectionBounds } from './geometry';

/** Alignment guide line */
export interface AlignmentGuide {
  type: 'horizontal' | 'vertical';
  position: number;
  start: number;
  end: number;
}

/** Snap result */
export interface SnapResult {
  x: number;
  y: number;
  guides: AlignmentGuide[];
}

/**
 * Get alignment guides for moving objects
 */
export function getAlignmentGuides(
  movingBounds: SelectionBounds,
  staticObjects: CanvasObject[],
  threshold: number = 10
): AlignmentGuide[] {
  const guides: AlignmentGuide[] = [];

  // Key positions of moving bounds
  const movingLeft = movingBounds.x;
  const movingRight = movingBounds.x + movingBounds.width;
  const movingCenterX = movingBounds.x + movingBounds.width / 2;
  const movingTop = movingBounds.y;
  const movingBottom = movingBounds.y + movingBounds.height;
  const movingCenterY = movingBounds.y + movingBounds.height / 2;

  for (const obj of staticObjects) {
    const bounds = getObjectBounds(obj);
    const left = bounds.x;
    const right = bounds.x + bounds.width;
    const centerX = bounds.x + bounds.width / 2;
    const top = bounds.y;
    const bottom = bounds.y + bounds.height;
    const centerY = bounds.y + bounds.height / 2;

    // Vertical guides (x-axis alignment)
    const verticalChecks = [
      { moving: movingLeft, static: left },
      { moving: movingLeft, static: right },
      { moving: movingLeft, static: centerX },
      { moving: movingRight, static: left },
      { moving: movingRight, static: right },
      { moving: movingRight, static: centerX },
      { moving: movingCenterX, static: left },
      { moving: movingCenterX, static: right },
      { moving: movingCenterX, static: centerX },
    ];

    for (const check of verticalChecks) {
      if (Math.abs(check.moving - check.static) <= threshold) {
        guides.push({
          type: 'vertical',
          position: check.static,
          start: Math.min(movingTop, top),
          end: Math.max(movingBottom, bottom),
        });
      }
    }

    // Horizontal guides (y-axis alignment)
    const horizontalChecks = [
      { moving: movingTop, static: top },
      { moving: movingTop, static: bottom },
      { moving: movingTop, static: centerY },
      { moving: movingBottom, static: top },
      { moving: movingBottom, static: bottom },
      { moving: movingBottom, static: centerY },
      { moving: movingCenterY, static: top },
      { moving: movingCenterY, static: bottom },
      { moving: movingCenterY, static: centerY },
    ];

    for (const check of horizontalChecks) {
      if (Math.abs(check.moving - check.static) <= threshold) {
        guides.push({
          type: 'horizontal',
          position: check.static,
          start: Math.min(movingLeft, left),
          end: Math.max(movingRight, right),
        });
      }
    }
  }

  return guides;
}

/**
 * Snap position to alignment guides
 */
export function snapToAlignmentGuides(
  movingBounds: SelectionBounds,
  staticObjects: CanvasObject[],
  threshold: number = 10
): SnapResult {
  let snapX = movingBounds.x;
  let snapY = movingBounds.y;
  const guides: AlignmentGuide[] = [];

  const movingCenterX = movingBounds.x + movingBounds.width / 2;
  const movingCenterY = movingBounds.y + movingBounds.height / 2;
  const movingRight = movingBounds.x + movingBounds.width;
  const movingBottom = movingBounds.y + movingBounds.height;

  let closestVertical = threshold + 1;
  let closestHorizontal = threshold + 1;

  for (const obj of staticObjects) {
    const bounds = getObjectBounds(obj);
    const left = bounds.x;
    const right = bounds.x + bounds.width;
    const centerX = bounds.x + bounds.width / 2;
    const top = bounds.y;
    const bottom = bounds.y + bounds.height;
    const centerY = bounds.y + bounds.height / 2;

    // Snap X
    const xSnaps = [
      { moving: movingBounds.x, static: left, offset: 0 },
      { moving: movingBounds.x, static: right, offset: 0 },
      { moving: movingRight, static: left, offset: -movingBounds.width },
      { moving: movingRight, static: right, offset: -movingBounds.width },
      { moving: movingCenterX, static: centerX, offset: -movingBounds.width / 2 },
    ];

    for (const snap of xSnaps) {
      const dist = Math.abs(snap.moving - snap.static);
      if (dist < closestVertical) {
        closestVertical = dist;
        snapX = snap.static + snap.offset;
      }
    }

    // Snap Y
    const ySnaps = [
      { moving: movingBounds.y, static: top, offset: 0 },
      { moving: movingBounds.y, static: bottom, offset: 0 },
      { moving: movingBottom, static: top, offset: -movingBounds.height },
      { moving: movingBottom, static: bottom, offset: -movingBounds.height },
      { moving: movingCenterY, static: centerY, offset: -movingBounds.height / 2 },
    ];

    for (const snap of ySnaps) {
      const dist = Math.abs(snap.moving - snap.static);
      if (dist < closestHorizontal) {
        closestHorizontal = dist;
        snapY = snap.static + snap.offset;
      }
    }
  }

  // Generate guides for snapped positions
  const snappedBounds = { ...movingBounds, x: snapX, y: snapY };
  const allGuides = getAlignmentGuides(snappedBounds, staticObjects, 1);

  return { x: snapX, y: snapY, guides: allGuides };
}

/**
 * Align objects to a specific alignment
 */
export type AlignmentType = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

export function alignObjects(
  objects: CanvasObject[],
  alignment: AlignmentType
): Array<{ id: string; x: number; y: number }> {
  if (objects.length < 2) return [];

  const bounds = getSelectionBounds(objects);
  if (!bounds) return [];

  return objects.map(obj => {
    let x = obj.x;
    let y = obj.y;

    switch (alignment) {
      case 'left':
        x = bounds.x;
        break;
      case 'center':
        x = bounds.x + bounds.width / 2 - obj.width / 2;
        break;
      case 'right':
        x = bounds.x + bounds.width - obj.width;
        break;
      case 'top':
        y = bounds.y;
        break;
      case 'middle':
        y = bounds.y + bounds.height / 2 - obj.height / 2;
        break;
      case 'bottom':
        y = bounds.y + bounds.height - obj.height;
        break;
    }

    return { id: obj.id, x, y };
  });
}

/**
 * Distribute objects evenly
 */
export type DistributionType = 'horizontal' | 'vertical';

export function distributeObjects(
  objects: CanvasObject[],
  distribution: DistributionType
): Array<{ id: string; x: number; y: number }> {
  if (objects.length < 3) return [];

  const sorted = [...objects].sort((a, b) =>
    distribution === 'horizontal' ? a.x - b.x : a.y - b.y
  );

  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  if (distribution === 'horizontal') {
    const totalWidth = sorted.reduce((sum, obj) => sum + obj.width, 0);
    const totalSpace = last.x + last.width - first.x - totalWidth;
    const gap = totalSpace / (sorted.length - 1);

    let currentX = first.x;
    return sorted.map(obj => {
      const result = { id: obj.id, x: currentX, y: obj.y };
      currentX += obj.width + gap;
      return result;
    });
  } else {
    const totalHeight = sorted.reduce((sum, obj) => sum + obj.height, 0);
    const totalSpace = last.y + last.height - first.y - totalHeight;
    const gap = totalSpace / (sorted.length - 1);

    let currentY = first.y;
    return sorted.map(obj => {
      const result = { id: obj.id, x: obj.x, y: currentY };
      currentY += obj.height + gap;
      return result;
    });
  }
}

