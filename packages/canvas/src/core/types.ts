/**
 * @mot/canvas - Core Types
 * Domain-agnostic canvas types for the reusable canvas engine
 */

// ============================================================================
// Object Types
// ============================================================================

/** Supported canvas object types */
export type CanvasObjectType = 'SEAT' | 'TABLE' | 'ZONE' | 'COUNTER' | 'ROOM' | 'GENERIC' | 'TEXT' | 'IMAGE';

/** Canvas object shape */
export type CanvasObjectShape = 'RECTANGLE' | 'CIRCLE' | 'ELLIPSE' | 'POLYGON';

/** Base canvas object - domain-agnostic */
export interface CanvasObject {
  id: string;
  type: CanvasObjectType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  shape: CanvasObjectShape;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  zIndex: number;
  locked: boolean;
  hidden: boolean;
  label?: string;
  /** Custom metadata - domain-specific data can be stored here */
  metadata?: Record<string, unknown>;
}

/** Partial update for canvas object */
export type CanvasObjectUpdate = Partial<Omit<CanvasObject, 'id'>>;

// ============================================================================
// Selection & Bounds
// ============================================================================

/** Selection bounds rectangle */
export interface SelectionBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Point in 2D space */
export interface Point {
  x: number;
  y: number;
}

// ============================================================================
// Tool Modes
// ============================================================================

/** Available tool modes */
export type ToolMode =
  | 'SELECT'
  | 'PAN'
  | 'DRAW_SEAT'
  | 'DRAW_TABLE'
  | 'DRAW_ZONE'
  | 'DRAW_COUNTER'
  | 'DRAW_ROOM'
  | 'DRAW_GENERIC'
  | 'DRAW_TEXT'
  | 'BULK_SEATS';

// ============================================================================
// Viewport & Settings
// ============================================================================

/** Canvas viewport state */
export interface CanvasViewport {
  zoom: number;
  panX: number;
  panY: number;
}

/** Canvas settings */
export interface CanvasSettings {
  showGrid: boolean;
  gridSize: number;
  snapToGrid: boolean;
  snapThreshold: number;
  showAlignmentGuides: boolean;
  backgroundColor: string;
}

// ============================================================================
// Bulk Generation
// ============================================================================

/** Bulk generation pattern types */
export type BulkPattern = 'GRID' | 'LINE' | 'ARC' | 'CURVED_ROW';

/** Grid pattern configuration */
export interface GridPatternConfig {
  rows: number;
  cols: number;
  spacingX: number;
  spacingY: number;
  startLabel: number;
  labelPrefix: string;
  rowLabels: 'NUMERIC' | 'ALPHA';
}

/** Line pattern configuration */
export interface LinePatternConfig {
  count: number;
  spacing: number;
  angle: number;
  startLabel: number;
  labelPrefix: string;
}

/** Arc pattern configuration */
export interface ArcPatternConfig {
  count: number;
  radius: number;
  startAngle: number;
  endAngle: number;
  startLabel: number;
  labelPrefix: string;
}

/** Curved row pattern configuration */
export interface CurvedRowPatternConfig {
  count: number;
  curveRadius: number;
  spacing: number;
  startLabel: number;
  labelPrefix: string;
}

/** Bulk seats configuration */
export interface BulkSeatsConfig {
  pattern: BulkPattern;
  objectType: CanvasObjectType;
  objectWidth: number;
  objectHeight: number;
  objectShape: CanvasObjectShape;
  fill: string;
  stroke: string;
  grid: GridPatternConfig;
  line: LinePatternConfig;
  arc: ArcPatternConfig;
  curvedRow: CurvedRowPatternConfig;
}

// ============================================================================
// Canvas State
// ============================================================================

/** Canvas state */
export interface CanvasState {
  objects: Record<string, CanvasObject>;
  selectedIds: string[];
  toolMode: ToolMode;
  viewport: CanvasViewport;
  settings: CanvasSettings;
  clipboard: CanvasObject[];
  bulkPreview: CanvasObject[] | null;
}

/** Canvas history state with undo/redo */
export interface CanvasHistoryState {
  past: CanvasState[];
  present: CanvasState;
  future: CanvasState[];
}

