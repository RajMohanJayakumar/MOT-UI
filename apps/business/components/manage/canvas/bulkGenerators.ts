/**
 * Bulk Seat/Table Generators
 * Pure functions for generating canvas objects in patterns (grid, line, arc)
 */

import type { CanvasObject, BulkSeatsConfig, GridConfig, LineConfig, ArcConfig } from './types';
import { OBJECT_TYPE_DEFAULTS } from './types';
import { SeatType } from '@mot/types';

// ============================================
// Helper Functions
// ============================================

function generateId(): string {
  return `obj-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

function getRowLabel(rowIndex: number, pattern: 'ALPHA' | 'NUMERIC', startRow: number): string {
  if (pattern === 'ALPHA') {
    // A, B, C, ... Z, AA, AB, ...
    const charCode = startRow + rowIndex;
    if (charCode < 26) {
      return String.fromCharCode(65 + charCode);
    }
    // Handle overflow: AA, AB, etc.
    const first = Math.floor(charCode / 26) - 1;
    const second = charCode % 26;
    return String.fromCharCode(65 + first) + String.fromCharCode(65 + second);
  }
  return String(startRow + rowIndex);
}

function getSeatNumber(
  colIndex: number, 
  totalCols: number,
  startSeat: number,
  direction: 'LTR' | 'RTL' | 'CENTER_OUT'
): number {
  switch (direction) {
    case 'RTL':
      return startSeat + (totalCols - 1 - colIndex);
    case 'CENTER_OUT': {
      const center = Math.floor(totalCols / 2);
      if (colIndex < center) {
        return startSeat + center - colIndex;
      } else if (colIndex > center) {
        return startSeat + colIndex;
      }
      return startSeat + center;
    }
    default: // LTR
      return startSeat + colIndex;
  }
}

// ============================================
// Grid Generator
// ============================================

export function generateGridSeats(
  config: BulkSeatsConfig,
  originX: number,
  originY: number
): CanvasObject[] {
  const { grid, objectType, objectShape, objectSize, fillColor, strokeColor, numbering, serviceAreaId } = config;
  if (!grid) return [];

  const objects: CanvasObject[] = [];
  const groupId = `bulk-grid-${Date.now()}`;
  const defaults = OBJECT_TYPE_DEFAULTS[objectType];

  const { rows, columns, rowSpacing, colSpacing, aisleAfterColumns = [], aisleAfterRows = [] } = grid;

  let currentY = originY;

  for (let row = 0; row < rows; row++) {
    // Check if we need aisle after previous row
    if (aisleAfterRows.includes(row - 1)) {
      currentY += (grid.aisleWidth ?? rowSpacing * 2);
    }

    const rowLabel = getRowLabel(row, numbering.rowPattern, numbering.startRow);
    let currentX = originX;
    let seatInRow = 0;

    for (let col = 0; col < columns; col++) {
      // Check if we need aisle after previous column
      if (aisleAfterColumns.includes(col - 1)) {
        currentX += (grid.aisleWidth ?? colSpacing * 2);
      }

      // Skip if this seat number should be skipped
      const seatNum = getSeatNumber(seatInRow, columns, numbering.startSeat, numbering.direction);
      if (numbering.skipNumbers?.includes(seatNum)) {
        seatInRow++;
        currentX += objectSize.width + colSpacing;
        continue;
      }

      const label = `${numbering.prefix}${rowLabel}${seatNum}`;

      objects.push({
        id: generateId(),
        type: objectType,
        x: currentX,
        y: currentY,
        width: objectSize.width,
        height: objectSize.height,
        rotation: 0,
        shape: objectShape,
        cornerRadius: defaults.cornerRadius,
        fillColor,
        strokeColor,
        strokeWidth: defaults.strokeWidth,
        label,
        zIndex: 10,
        locked: false,
        hidden: false,
        groupId,
        serviceAreaId,
        rowLabel,
        colNumber: seatNum,
        seatType: SeatType.STANDARD,
      });

      seatInRow++;
      currentX += objectSize.width + colSpacing;
    }

    currentY += objectSize.height + rowSpacing;
  }

  return objects;
}

// ============================================
// Line Generator
// ============================================

export function generateLineSeats(
  config: BulkSeatsConfig,
  _originX: number,
  _originY: number
): CanvasObject[] {
  const { line, objectType, objectShape, objectSize, fillColor, strokeColor, numbering, serviceAreaId } = config;
  if (!line) return [];

  const objects: CanvasObject[] = [];
  const groupId = `bulk-line-${Date.now()}`;
  const defaults = OBJECT_TYPE_DEFAULTS[objectType];

  const { count, startPoint, endPoint, autoRotate } = line;

  // Calculate direction vector
  const dx = endPoint.x - startPoint.x;
  const dy = endPoint.y - startPoint.y;
  const lineLength = Math.sqrt(dx * dx + dy * dy);
  const unitX = dx / lineLength;
  const unitY = dy / lineLength;

  // Calculate perpendicular angle for auto-rotation
  const angle = autoRotate ? (Math.atan2(dy, dx) * 180 / Math.PI) + 90 : 0;

  // Calculate spacing between seats
  const totalSpacing = lineLength - objectSize.width;
  const spacing = count > 1 ? totalSpacing / (count - 1) : 0;

  for (let i = 0; i < count; i++) {
    const seatNum = getSeatNumber(i, count, numbering.startSeat, numbering.direction);
    if (numbering.skipNumbers?.includes(seatNum)) continue;

    const distance = i * spacing;
    const x = startPoint.x + unitX * distance - objectSize.width / 2;
    const y = startPoint.y + unitY * distance - objectSize.height / 2;

    const rowLabel = getRowLabel(0, numbering.rowPattern, numbering.startRow);
    const label = `${numbering.prefix}${rowLabel}${seatNum}`;

    objects.push({
      id: generateId(),
      type: objectType,
      x,
      y,
      width: objectSize.width,
      height: objectSize.height,
      rotation: angle,
      shape: objectShape,
      cornerRadius: defaults.cornerRadius,
      fillColor,
      strokeColor,
      strokeWidth: defaults.strokeWidth,
      label,
      zIndex: 10,
      locked: false,
      hidden: false,
      groupId,
      serviceAreaId,
      rowLabel,
      colNumber: seatNum,
      seatType: SeatType.STANDARD,
    });
  }

  return objects;
}

// ============================================
// Arc Generator
// ============================================

export function generateArcSeats(
  config: BulkSeatsConfig,
  _originX: number,
  _originY: number
): CanvasObject[] {
  const { arc, objectType, objectShape, objectSize, fillColor, strokeColor, numbering, serviceAreaId } = config;
  if (!arc) return [];

  const objects: CanvasObject[] = [];
  const groupId = `bulk-arc-${Date.now()}`;
  const defaults = OBJECT_TYPE_DEFAULTS[objectType];

  const { count, centerX, centerY, radius, startAngle, endAngle, faceCenter } = arc;

  // Convert degrees to radians
  const startRad = (startAngle * Math.PI) / 180;
  const endRad = (endAngle * Math.PI) / 180;
  const totalAngle = endRad - startRad;
  const angleStep = count > 1 ? totalAngle / (count - 1) : 0;

  for (let i = 0; i < count; i++) {
    const seatNum = getSeatNumber(i, count, numbering.startSeat, numbering.direction);
    if (numbering.skipNumbers?.includes(seatNum)) continue;

    const angle = startRad + i * angleStep;
    const x = centerX + radius * Math.cos(angle) - objectSize.width / 2;
    const y = centerY + radius * Math.sin(angle) - objectSize.height / 2;

    // Calculate rotation to face center
    const rotationAngle = faceCenter ? (angle * 180 / Math.PI) + 90 : 0;

    const rowLabel = getRowLabel(0, numbering.rowPattern, numbering.startRow);
    const label = `${numbering.prefix}${rowLabel}${seatNum}`;

    objects.push({
      id: generateId(),
      type: objectType,
      x,
      y,
      width: objectSize.width,
      height: objectSize.height,
      rotation: rotationAngle,
      shape: objectShape,
      cornerRadius: defaults.cornerRadius,
      fillColor,
      strokeColor,
      strokeWidth: defaults.strokeWidth,
      label,
      zIndex: 10,
      locked: false,
      hidden: false,
      groupId,
      serviceAreaId,
      rowLabel,
      colNumber: seatNum,
      seatType: SeatType.STANDARD,
    });
  }

  return objects;
}

// ============================================
// Curved Row Generator (multiple arc rows)
// ============================================

export function generateCurvedRowSeats(
  config: BulkSeatsConfig,
  _originX: number,
  _originY: number
): CanvasObject[] {
  const { arc, grid, objectType, objectShape, objectSize, fillColor, strokeColor, numbering, serviceAreaId } = config;
  if (!arc || !grid) return [];

  const objects: CanvasObject[] = [];
  const groupId = `bulk-curved-${Date.now()}`;
  const defaults = OBJECT_TYPE_DEFAULTS[objectType];

  const { rows, rowSpacing } = grid;
  const { centerX, centerY, radius, startAngle, endAngle, faceCenter } = arc;

  for (let row = 0; row < rows; row++) {
    const rowRadius = radius + row * (objectSize.height + rowSpacing);
    const rowLabel = getRowLabel(row, numbering.rowPattern, numbering.startRow);

    // Calculate number of seats that fit in this row
    const circumference = 2 * Math.PI * rowRadius * ((endAngle - startAngle) / 360);
    const seatsInRow = Math.floor(circumference / (objectSize.width + grid.colSpacing));

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    const totalAngle = endRad - startRad;
    const angleStep = seatsInRow > 1 ? totalAngle / (seatsInRow - 1) : 0;

    for (let col = 0; col < seatsInRow; col++) {
      const seatNum = getSeatNumber(col, seatsInRow, numbering.startSeat, numbering.direction);
      if (numbering.skipNumbers?.includes(seatNum)) continue;

      const angle = startRad + col * angleStep;
      const x = centerX + rowRadius * Math.cos(angle) - objectSize.width / 2;
      const y = centerY + rowRadius * Math.sin(angle) - objectSize.height / 2;

      const rotationAngle = faceCenter ? (angle * 180 / Math.PI) + 90 : 0;
      const label = `${numbering.prefix}${rowLabel}${seatNum}`;

      objects.push({
        id: generateId(),
        type: objectType,
        x,
        y,
        width: objectSize.width,
        height: objectSize.height,
        rotation: rotationAngle,
        shape: objectShape,
        cornerRadius: defaults.cornerRadius,
        fillColor,
        strokeColor,
        strokeWidth: defaults.strokeWidth,
        label,
        zIndex: 10,
        locked: false,
        hidden: false,
        groupId,
        serviceAreaId,
        rowLabel,
        colNumber: seatNum,
        seatType: SeatType.STANDARD,
      });
    }
  }

  return objects;
}

// ============================================
// Main Export Function
// ============================================

export function generateBulkSeats(
  config: BulkSeatsConfig,
  originX: number,
  originY: number
): CanvasObject[] {
  switch (config.pattern) {
    case 'GRID':
      return generateGridSeats(config, originX, originY);
    case 'LINE':
      return generateLineSeats(config, originX, originY);
    case 'ARC':
      return generateArcSeats(config, originX, originY);
    case 'CURVED_ROW':
      return generateCurvedRowSeats(config, originX, originY);
    default:
      return [];
  }
}

// ============================================
// Default Configs
// ============================================

export const defaultGridConfig: GridConfig = {
  rows: 5,
  columns: 10,
  rowSpacing: 10,
  colSpacing: 5,
  aisleAfterColumns: [],
  aisleAfterRows: [],
  aisleWidth: 30,
};

export const defaultLineConfig: LineConfig = {
  count: 10,
  startPoint: { x: 100, y: 100 },
  endPoint: { x: 500, y: 100 },
  spacing: 40,
  autoRotate: false,
};

export const defaultArcConfig: ArcConfig = {
  count: 12,
  centerX: 400,
  centerY: 400,
  radius: 200,
  startAngle: 180,
  endAngle: 360,
  faceCenter: true,
};

export const defaultBulkSeatsConfig: BulkSeatsConfig = {
  pattern: 'GRID',
  objectType: 'SEAT',
  objectShape: 'CIRCLE',
  objectSize: { width: 36, height: 36 },
  fillColor: '#8b5cf6',
  strokeColor: '#6d28d9',
  grid: defaultGridConfig,
  numbering: {
    prefix: '',
    rowPattern: 'ALPHA',
    startRow: 0,
    startSeat: 1,
    direction: 'LTR',
  },
};

