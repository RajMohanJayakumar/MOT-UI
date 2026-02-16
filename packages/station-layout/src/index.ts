/**
 * @mot/station-layout
 * Station layout adapter package for the MOT canvas
 *
 * This package provides station-specific components and utilities
 * that wrap the generic @mot/canvas package for station management.
 *
 * @example
 * ```tsx
 * import { StationLayoutEditor, StationLayoutViewer } from '@mot/station-layout';
 *
 * // Editor for business/admin
 * function ManageStations() {
 *   return (
 *     <StationLayoutEditor
 *       branchId={1}
 *       stations={stations}
 *       onStationCreate={handleCreate}
 *       onStationUpdate={handleUpdate}
 *       onStationDelete={handleDelete}
 *     />
 *   );
 * }
 *
 * // Viewer for customers
 * function ViewLayout() {
 *   return (
 *     <StationLayoutViewer
 *       stations={stations}
 *       onStationClick={handleSelect}
 *     />
 *   );
 * }
 * ```
 */

// Types
export * from './types';

// Mapping utilities
export * from './mapping';

// Components
export { StationLayoutEditor } from './StationLayoutEditor';
export { StationLayoutViewer } from './StationLayoutViewer';

// Konva Canvas Components
export {
  FlexibleCanvas,
  StructuredCanvas,
  useCanvasHistory,
  getStationColor,
  SEAT_STYLES,
  DEFAULT_PRICING_ZONES,
} from './KonvaCanvas';
export type {
  SeatStyle,
  SeatStyleConfig,
  FlexibleCanvasProps,
  FlexibleCanvasRef,
  StructuredCanvasProps,
  StationPosition,
  ExtendedPositionMap,
} from './KonvaCanvas';

// Cinema Layout Editor
export { CinemaLayoutEditor, generateDefaultLayout } from './CinemaLayoutEditor';
export type {
  CinemaLayoutEditorProps,
  CinemaLayoutData,
  CinemaSection,
  CinemaRow,
  CinemaSeat,
  SeatType,
  ColumnGroup,
  ColumnGroupConfig,
} from './CinemaLayoutEditor';
