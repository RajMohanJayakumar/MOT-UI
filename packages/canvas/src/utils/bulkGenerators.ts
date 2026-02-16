/**
 * @mot/canvas - Bulk Generation Utilities
 * Pure functions for generating multiple canvas objects in patterns
 */

import type {
  CanvasObject,
  BulkSeatsConfig,
  GridPatternConfig,
  LinePatternConfig,
  ArcPatternConfig,
  CurvedRowPatternConfig,
} from '../core/types';
import { createCanvasObject } from './objectFactory';

/**
 * Generate objects in a grid pattern
 */
export function generateGridObjects(
  config: BulkSeatsConfig,
  originX: number,
  originY: number
): CanvasObject[] {
  const objects: CanvasObject[] = [];
  const { grid, objectType, objectWidth, objectHeight, objectShape, fill, stroke } = config;
  const { rows, cols, spacingX, spacingY, startLabel, labelPrefix, rowLabels } = grid;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = originX + col * spacingX;
      const y = originY + row * spacingY;
      const labelNum = startLabel + row * cols + col;
      const rowLabel = rowLabels === 'ALPHA' ? String.fromCharCode(65 + row) : String(row + 1);
      const label = `${labelPrefix}${rowLabel}${col + 1}`;

      const obj = createCanvasObject(objectType, x, y, {
        width: objectWidth,
        height: objectHeight,
        shape: objectShape,
        fill,
        stroke,
        label,
        metadata: { gridRow: row, gridCol: col, labelNum },
      });
      objects.push(obj);
    }
  }

  return objects;
}

/**
 * Generate objects in a line pattern
 */
export function generateLineObjects(
  config: BulkSeatsConfig,
  originX: number,
  originY: number
): CanvasObject[] {
  const objects: CanvasObject[] = [];
  const { line, objectType, objectWidth, objectHeight, objectShape, fill, stroke } = config;
  const { count, spacing, angle, startLabel, labelPrefix } = line;

  const angleRad = (angle * Math.PI) / 180;
  const dx = Math.cos(angleRad) * spacing;
  const dy = Math.sin(angleRad) * spacing;

  for (let i = 0; i < count; i++) {
    const x = originX + i * dx;
    const y = originY + i * dy;
    const label = `${labelPrefix}${startLabel + i}`;

    const obj = createCanvasObject(objectType, x, y, {
      width: objectWidth,
      height: objectHeight,
      shape: objectShape,
      fill,
      stroke,
      label,
      metadata: { lineIndex: i },
    });
    objects.push(obj);
  }

  return objects;
}

/**
 * Generate objects in an arc pattern
 */
export function generateArcObjects(
  config: BulkSeatsConfig,
  originX: number,
  originY: number
): CanvasObject[] {
  const objects: CanvasObject[] = [];
  const { arc, objectType, objectWidth, objectHeight, objectShape, fill, stroke } = config;
  const { count, radius, startAngle, endAngle, startLabel, labelPrefix } = arc;

  if (count < 1) return objects;

  const startRad = (startAngle * Math.PI) / 180;
  const endRad = (endAngle * Math.PI) / 180;
  const angleStep = count > 1 ? (endRad - startRad) / (count - 1) : 0;

  for (let i = 0; i < count; i++) {
    const angle = startRad + i * angleStep;
    const x = originX + radius * Math.cos(angle) - objectWidth / 2;
    const y = originY + radius * Math.sin(angle) - objectHeight / 2;
    const label = `${labelPrefix}${startLabel + i}`;

    const obj = createCanvasObject(objectType, x, y, {
      width: objectWidth,
      height: objectHeight,
      shape: objectShape,
      fill,
      stroke,
      label,
      metadata: { arcIndex: i, arcAngle: (angle * 180) / Math.PI },
    });
    objects.push(obj);
  }

  return objects;
}

/**
 * Generate objects in a curved row pattern (theater-style)
 */
export function generateCurvedRowObjects(
  config: BulkSeatsConfig,
  originX: number,
  originY: number
): CanvasObject[] {
  const objects: CanvasObject[] = [];
  const { curvedRow, objectType, objectWidth, objectHeight, objectShape, fill, stroke } = config;
  const { count, curveRadius, spacing, startLabel, labelPrefix } = curvedRow;

  if (count < 1) return objects;

  // Calculate arc length and angle
  const totalWidth = (count - 1) * spacing;
  const arcAngle = totalWidth / curveRadius;
  const startAngle = Math.PI / 2 - arcAngle / 2;

  for (let i = 0; i < count; i++) {
    const angle = startAngle + (i * arcAngle) / (count - 1 || 1);
    const x = originX + curveRadius * Math.cos(angle) - objectWidth / 2;
    const y = originY - curveRadius * Math.sin(angle) + curveRadius - objectHeight / 2;
    const label = `${labelPrefix}${startLabel + i}`;

    const obj = createCanvasObject(objectType, x, y, {
      width: objectWidth,
      height: objectHeight,
      shape: objectShape,
      fill,
      stroke,
      label,
      metadata: { curvedRowIndex: i },
    });
    objects.push(obj);
  }

  return objects;
}

/**
 * Generate objects based on pattern type
 */
export function generateBulkObjects(
  config: BulkSeatsConfig,
  originX: number,
  originY: number
): CanvasObject[] {
  switch (config.pattern) {
    case 'GRID':
      return generateGridObjects(config, originX, originY);
    case 'LINE':
      return generateLineObjects(config, originX, originY);
    case 'ARC':
      return generateArcObjects(config, originX, originY);
    case 'CURVED_ROW':
      return generateCurvedRowObjects(config, originX, originY);
    default:
      return [];
  }
}

