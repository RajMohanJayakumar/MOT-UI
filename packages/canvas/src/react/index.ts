/**
 * @mot/canvas - React Module
 * Exports all React components and hooks
 */

// Hooks
export { useCanvasState, type CanvasActions, type UseCanvasStateResult } from './useCanvasState';
export { usePointerHandlers, type PointerHandlers, type PointerState, type UsePointerHandlersOptions } from './usePointerHandlers';

// Components
export { CanvasEditor, type CanvasEditorProps } from './CanvasEditor';
export { CanvasToolbar, type CanvasToolbarProps } from './CanvasToolbar';
export { CanvasObjectRenderer, type CanvasObjectRendererProps } from './CanvasObjectRenderer';
export { SelectionBoxOverlay, type SelectionBoxOverlayProps } from './SelectionBoxOverlay';
export { TransformHandles, type TransformHandlesProps } from './TransformHandles';
export { AlignmentGuides, type AlignmentGuidesProps } from './AlignmentGuides';
export { BulkSeatsPanel, type BulkSeatsPanelProps } from './BulkSeatsPanel';

