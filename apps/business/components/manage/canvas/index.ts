/**
 * Canvas Editor Module
 *
 * Local canvas implementation with station-specific extensions.
 * Uses local types that include fillColor/strokeColor and stationId.
 */

// Export local types (these take precedence over @mot/canvas types)
export * from './types';

// Local components
export { CanvasEditor, default as CanvasEditorDefault } from './CanvasEditor';
export { CanvasToolbar } from './CanvasToolbar';
export { CanvasObjectRenderer, PreviewObjects } from './CanvasObjectRenderer';
export { SelectionBox } from './SelectionBox';
export { TransformHandles } from './TransformHandles';
export { AlignmentGuides, calculateSnapGuides } from './AlignmentGuides';
export { BulkSeatsPanel } from './BulkSeatsPanel';

// Local state management
export {
  useCanvasState,
  canvasReducer,
  initialCanvasState,
  initialHistoryState,
  initialCanvasSettings,
} from './canvasReducer';

// Local bulk generators
export {
  generateBulkSeats,
  generateGridSeats,
  generateLineSeats,
  generateArcSeats,
  generateCurvedRowSeats,
  defaultBulkSeatsConfig,
  defaultGridConfig,
  defaultLineConfig,
  defaultArcConfig,
} from './bulkGenerators';

// Re-export station-specific components from @mot/station-layout (optional)
export {
  StationLayoutEditor,
  StationLayoutViewer,
  stationToCanvasObject,
  stationsToCanvasObjects,
  canvasObjectToStationUpdate,
  createStationCanvasObject,
  extractStationIds,
  stationKindToCanvasType,
  canvasTypeToStationKind,
  DEFAULT_QUICK_ADD_BUTTONS,
} from '@mot/station-layout';

export type {
  StationCanvasObject,
  StationLayoutMode,
  StationLayoutEditorProps,
  StationLayoutViewerProps,
  QuickAddButton,
} from '@mot/station-layout';

