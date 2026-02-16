/**
 * @mot/canvas - Default Values
 * Default configurations for canvas objects and settings
 */

import type {
  CanvasObjectType,
  CanvasObject,
  CanvasSettings,
  CanvasViewport,
  BulkSeatsConfig,
  GridPatternConfig,
  LinePatternConfig,
  ArcPatternConfig,
  CurvedRowPatternConfig,
} from './types';

// ============================================================================
// Object Type Defaults
// ============================================================================

export interface ObjectTypeDefaults {
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  shape: CanvasObject['shape'];
}

export const OBJECT_TYPE_DEFAULTS: Record<CanvasObjectType, ObjectTypeDefaults> = {
  SEAT: {
    width: 40,
    height: 40,
    fill: '#3b82f6',
    stroke: '#1d4ed8',
    strokeWidth: 2,
    shape: 'CIRCLE',
  },
  TABLE: {
    width: 120,
    height: 80,
    fill: '#8b5cf6',
    stroke: '#6d28d9',
    strokeWidth: 2,
    shape: 'RECTANGLE',
  },
  ZONE: {
    width: 200,
    height: 150,
    fill: 'rgba(34, 197, 94, 0.2)',
    stroke: '#16a34a',
    strokeWidth: 2,
    shape: 'RECTANGLE',
  },
  COUNTER: {
    width: 160,
    height: 60,
    fill: '#f59e0b',
    stroke: '#d97706',
    strokeWidth: 2,
    shape: 'RECTANGLE',
  },
  ROOM: {
    width: 250,
    height: 200,
    fill: 'rgba(99, 102, 241, 0.1)',
    stroke: '#4f46e5',
    strokeWidth: 2,
    shape: 'RECTANGLE',
  },
  GENERIC: {
    width: 60,
    height: 60,
    fill: '#6b7280',
    stroke: '#4b5563',
    strokeWidth: 2,
    shape: 'RECTANGLE',
  },
  TEXT: {
    width: 100,
    height: 30,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    shape: 'RECTANGLE',
  },
  IMAGE: {
    width: 100,
    height: 100,
    fill: 'transparent',
    stroke: '#d1d5db',
    strokeWidth: 1,
    shape: 'RECTANGLE',
  },
};

// ============================================================================
// Canvas Settings Defaults
// ============================================================================

export const DEFAULT_CANVAS_SETTINGS: CanvasSettings = {
  showGrid: true,
  gridSize: 20,
  snapToGrid: true,
  snapThreshold: 10,
  showAlignmentGuides: true,
  backgroundColor: '#ffffff',
};

export const DEFAULT_CANVAS_VIEWPORT: CanvasViewport = {
  zoom: 1,
  panX: 0,
  panY: 0,
};

// ============================================================================
// Bulk Generation Defaults
// ============================================================================

export const DEFAULT_GRID_CONFIG: GridPatternConfig = {
  rows: 3,
  cols: 4,
  spacingX: 60,
  spacingY: 60,
  startLabel: 1,
  labelPrefix: 'S',
  rowLabels: 'ALPHA',
};

export const DEFAULT_LINE_CONFIG: LinePatternConfig = {
  count: 5,
  spacing: 50,
  angle: 0,
  startLabel: 1,
  labelPrefix: 'S',
};

export const DEFAULT_ARC_CONFIG: ArcPatternConfig = {
  count: 8,
  radius: 150,
  startAngle: 0,
  endAngle: 180,
  startLabel: 1,
  labelPrefix: 'S',
};

export const DEFAULT_CURVED_ROW_CONFIG: CurvedRowPatternConfig = {
  count: 6,
  curveRadius: 200,
  spacing: 50,
  startLabel: 1,
  labelPrefix: 'S',
};

export const DEFAULT_BULK_SEATS_CONFIG: BulkSeatsConfig = {
  pattern: 'GRID',
  objectType: 'SEAT',
  objectWidth: OBJECT_TYPE_DEFAULTS.SEAT.width,
  objectHeight: OBJECT_TYPE_DEFAULTS.SEAT.height,
  objectShape: OBJECT_TYPE_DEFAULTS.SEAT.shape,
  fill: OBJECT_TYPE_DEFAULTS.SEAT.fill,
  stroke: OBJECT_TYPE_DEFAULTS.SEAT.stroke,
  grid: DEFAULT_GRID_CONFIG,
  line: DEFAULT_LINE_CONFIG,
  arc: DEFAULT_ARC_CONFIG,
  curvedRow: DEFAULT_CURVED_ROW_CONFIG,
};

