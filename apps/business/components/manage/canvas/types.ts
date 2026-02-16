/**
 * Canvas Editor Types
 * Unified data model for the service area layout canvas editor
 */

import type { SeatType, StationKind } from '@mot/types';

// ============================================
// Shape & Object Type Enums
// ============================================

// Match @mot/canvas types for compatibility
export type CanvasObjectShape = 'RECTANGLE' | 'CIRCLE' | 'ELLIPSE' | 'POLYGON';

export type CanvasObjectType =
  | 'SEAT'
  | 'TABLE'
  | 'ZONE'
  | 'COUNTER'
  | 'ROOM'
  | 'GENERIC'
  | 'TEXT'
  | 'IMAGE';

export type BulkPattern = 'GRID' | 'LINE' | 'ARC' | 'CURVED_ROW';

export type ResizeAnchor = 
  | 'nw' | 'n' | 'ne' 
  | 'w' | 'e' 
  | 'sw' | 's' | 'se';

export type ToolMode = 
  | 'SELECT' 
  | 'PAN' 
  | 'DRAW_SEAT' 
  | 'DRAW_TABLE' 
  | 'DRAW_ZONE'
  | 'DRAW_WALL'
  | 'BULK_SEATS';

// ============================================
// Canvas Object
// ============================================

export interface CanvasObject {
  id: string;
  type: CanvasObjectType;
  
  // Geometry
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  shape: CanvasObjectShape;
  cornerRadius?: number;       // For ROUNDED_RECT
  polygonPoints?: number[][];  // For POLYGON [[x,y], [x,y], ...]
  
  // Domain link
  stationId?: number;          // Link to Station record
  serviceAreaId?: number;      // Link to ServiceArea
  groupId?: string;            // For bulk-created groups
  
  // Visual
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  label?: string;
  fontSize?: number;
  zIndex: number;
  opacity?: number;
  
  // State
  locked: boolean;
  hidden: boolean;
  
  // Seat/Table specific
  rowLabel?: string;
  colNumber?: number;
  seatType?: SeatType;
  capacity?: number;
  stationKind?: StationKind;

  // Runtime status (for display purposes)
  status?: 'available' | 'occupied' | 'reserved' | 'blocked' | 'selected';
}

// ============================================
// Bulk Creation Config
// ============================================

export interface GridConfig {
  rows: number;
  columns: number;
  rowSpacing: number;
  colSpacing: number;
  aisleAfterColumns?: number[];  // Insert aisle after these column indices
  aisleAfterRows?: number[];     // Insert aisle after these row indices
  aisleWidth?: number;
}

export interface LineConfig {
  count: number;
  startPoint: { x: number; y: number };
  endPoint: { x: number; y: number };
  spacing: number;
  autoRotate: boolean;  // Rotate objects to face perpendicular to line
}

export interface ArcConfig {
  count: number;
  centerX: number;
  centerY: number;
  radius: number;
  startAngle: number;   // degrees
  endAngle: number;     // degrees
  faceCenter: boolean;  // Rotate objects to face the center
}

export interface NumberingConfig {
  prefix: string;
  rowPattern: 'ALPHA' | 'NUMERIC';
  startRow: number;
  startSeat: number;
  direction: 'LTR' | 'RTL' | 'CENTER_OUT';
  skipNumbers?: number[];  // Skip these seat numbers
}

export interface BulkSeatsConfig {
  pattern: BulkPattern;
  objectType: 'SEAT' | 'TABLE';
  objectShape: CanvasObjectShape;
  objectSize: { width: number; height: number };
  fillColor: string;
  strokeColor: string;
  
  // Pattern-specific configs
  grid?: GridConfig;
  line?: LineConfig;
  arc?: ArcConfig;
  
  // Numbering
  numbering: NumberingConfig;
  
  // Target service area (optional)
  serviceAreaId?: number;
}

// ============================================
// Viewport & Canvas Settings
// ============================================

export interface CanvasViewport {
  zoom: number;
  panX: number;
  panY: number;
}

export interface CanvasSettings {
  width: number;
  height: number;
  gridSize: number;
  snapToGrid: boolean;
  snapToObjects: boolean;
  showGrid: boolean;
  backgroundColor: string;
}

// ============================================
// Selection & Transform
// ============================================

export interface SelectionBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AlignmentGuide {
  type: 'vertical' | 'horizontal';
  position: number;
  start: number;
  end: number;
}

// ============================================
// Canvas State
// ============================================

export interface CanvasState {
  objects: Record<string, CanvasObject>;
  selectedIds: string[];
  viewport: CanvasViewport;
  settings: CanvasSettings;
  toolMode: ToolMode;

  // Clipboard for copy/paste
  clipboard: CanvasObject[];

  // Bulk creation preview
  bulkPreview: CanvasObject[] | null;
  bulkConfig: BulkSeatsConfig | null;

  // Dirty flag
  isDirty: boolean;
}

export interface CanvasHistoryState extends CanvasState {
  past: CanvasState[];
  future: CanvasState[];
}

// ============================================
// Canvas Actions
// ============================================

export type CanvasAction =
  // Object CRUD
  | { type: 'ADD_OBJECTS'; objects: CanvasObject[] }
  | { type: 'UPDATE_OBJECTS'; updates: { id: string; changes: Partial<CanvasObject> }[] }
  | { type: 'REMOVE_OBJECTS'; ids: string[] }
  | { type: 'SET_OBJECTS'; objects: Record<string, CanvasObject> }
  | { type: 'SYNC_EXTERNAL_OBJECTS'; objects: Record<string, CanvasObject> }

  // Selection
  | { type: 'SELECT'; ids: string[]; additive?: boolean }
  | { type: 'DESELECT'; ids: string[] }
  | { type: 'DESELECT_ALL' }
  | { type: 'SELECT_ALL' }
  | { type: 'SELECT_IN_RECT'; rect: SelectionBounds }

  // Transform
  | { type: 'MOVE_OBJECTS'; ids: string[]; deltaX: number; deltaY: number }
  | { type: 'RESIZE_OBJECT'; id: string; width: number; height: number; x: number; y: number }
  | { type: 'ROTATE_OBJECTS'; ids: string[]; angle: number }
  | { type: 'SET_OBJECT_POSITION'; id: string; x: number; y: number }

  // Bulk creation
  | { type: 'SET_BULK_CONFIG'; config: BulkSeatsConfig | null }
  | { type: 'SET_BULK_PREVIEW'; objects: CanvasObject[] | null }
  | { type: 'APPLY_BULK_SEATS'; config: BulkSeatsConfig; originX: number; originY: number }
  | { type: 'COMMIT_BULK_PREVIEW' }

  // Clipboard
  | { type: 'COPY' }
  | { type: 'PASTE'; offsetX?: number; offsetY?: number }
  | { type: 'DUPLICATE' }

  // Tool & Settings
  | { type: 'SET_TOOL_MODE'; mode: ToolMode }
  | { type: 'SET_VIEWPORT'; viewport: Partial<CanvasViewport> }
  | { type: 'SET_SETTINGS'; settings: Partial<CanvasSettings> }
  | { type: 'TOGGLE_GRID' }
  | { type: 'TOGGLE_SNAP' }

  // History
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'CLEAR_HISTORY' }

  // State
  | { type: 'MARK_CLEAN' }
  | { type: 'RESET'; state?: Partial<CanvasState> };

// ============================================
// Object Type Defaults
// ============================================

export interface ObjectTypeDefaults {
  shape: CanvasObjectShape;
  width: number;
  height: number;
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  cornerRadius?: number;
}

export const OBJECT_TYPE_DEFAULTS: Record<CanvasObjectType, ObjectTypeDefaults> = {
  SEAT: {
    shape: 'CIRCLE',
    width: 36,
    height: 36,
    fillColor: '#8b5cf6',
    strokeColor: '#6d28d9',
    strokeWidth: 2,
  },
  TABLE: {
    shape: 'RECTANGLE',
    width: 80,
    height: 80,
    fillColor: '#3b82f6',
    strokeColor: '#1d4ed8',
    strokeWidth: 2,
    cornerRadius: 8,
  },
  COUNTER: {
    shape: 'RECTANGLE',
    width: 120,
    height: 40,
    fillColor: '#f59e0b',
    strokeColor: '#d97706',
    strokeWidth: 2,
  },
  ZONE: {
    shape: 'RECTANGLE',
    width: 200,
    height: 150,
    fillColor: 'rgba(16, 185, 129, 0.2)',
    strokeColor: '#10b981',
    strokeWidth: 2,
  },
  ROOM: {
    shape: 'RECTANGLE',
    width: 200,
    height: 150,
    fillColor: 'rgba(239, 68, 68, 0.2)',
    strokeColor: '#ef4444',
    strokeWidth: 2,
  },
  GENERIC: {
    shape: 'CIRCLE',
    width: 50,
    height: 50,
    fillColor: '#6b7280',
    strokeColor: '#4b5563',
    strokeWidth: 1,
  },
  TEXT: {
    shape: 'RECTANGLE',
    width: 100,
    height: 30,
    fillColor: 'transparent',
    strokeColor: 'transparent',
    strokeWidth: 0,
  },
  IMAGE: {
    shape: 'RECTANGLE',
    width: 100,
    height: 100,
    fillColor: '#e5e7eb',
    strokeColor: '#9ca3af',
    strokeWidth: 1,
  },
};

// ============================================
// Helper Functions
// ============================================

export function createCanvasObject(
  type: CanvasObjectType,
  x: number,
  y: number,
  overrides?: Partial<CanvasObject>
): CanvasObject {
  const defaults = OBJECT_TYPE_DEFAULTS[type];
  return {
    id: `obj-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    type,
    x,
    y,
    width: defaults.width,
    height: defaults.height,
    rotation: 0,
    shape: defaults.shape,
    cornerRadius: defaults.cornerRadius,
    fillColor: defaults.fillColor,
    strokeColor: defaults.strokeColor,
    strokeWidth: defaults.strokeWidth,
    zIndex: 10,
    locked: false,
    hidden: false,
    ...overrides,
  };
}

export function getObjectBounds(obj: CanvasObject): SelectionBounds {
  return {
    x: obj.x,
    y: obj.y,
    width: obj.width,
    height: obj.height,
  };
}

export function getSelectionBounds(objects: CanvasObject[]): SelectionBounds | null {
  if (objects.length === 0) return null;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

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

export function isPointInBounds(x: number, y: number, bounds: SelectionBounds): boolean {
  return (
    x >= bounds.x &&
    x <= bounds.x + bounds.width &&
    y >= bounds.y &&
    y <= bounds.y + bounds.height
  );
}

export function doBoundsIntersect(a: SelectionBounds, b: SelectionBounds): boolean {
  return !(
    a.x + a.width < b.x ||
    b.x + b.width < a.x ||
    a.y + a.height < b.y ||
    b.y + b.height < a.y
  );
}

