/**
 * @mot/canvas - useCanvasState Hook
 * React hook for canvas state management with actions
 */

import { useReducer, useCallback, useMemo } from 'react';
import type {
  CanvasObject,
  CanvasObjectUpdate,
  ToolMode,
  CanvasViewport,
  CanvasSettings,
  SelectionBounds,
  BulkSeatsConfig,
} from '../core/types';
import {
  historyReducer,
  createInitialHistoryState,
  getSelectedObjects,
  canUndo as checkCanUndo,
  canRedo as checkCanRedo,
} from '../core/reducer';

export interface CanvasActions {
  // Object operations
  addObjects: (objects: CanvasObject[]) => void;
  updateObjects: (updates: Array<{ id: string; changes: CanvasObjectUpdate }>) => void;
  removeObjects: (ids: string[]) => void;

  // Selection
  select: (ids: string[], additive?: boolean) => void;
  selectAll: () => void;
  deselectAll: () => void;
  selectInRect: (rect: SelectionBounds) => void;

  // Transform
  moveObjects: (ids: string[], deltaX: number, deltaY: number) => void;
  resizeObject: (id: string, width: number, height: number, x?: number, y?: number) => void;
  rotateObjects: (ids: string[], rotation: number) => void;

  // Clipboard
  copy: () => void;
  paste: (offsetX?: number, offsetY?: number) => void;
  duplicate: () => void;

  // Z-order
  bringToFront: (ids: string[]) => void;
  sendToBack: (ids: string[]) => void;

  // Tool & Settings
  setToolMode: (mode: ToolMode) => void;
  setViewport: (viewport: Partial<CanvasViewport>) => void;
  setSettings: (settings: Partial<CanvasSettings>) => void;
  toggleGrid: () => void;
  toggleSnap: () => void;

  // Bulk operations
  setBulkPreview: (objects: CanvasObject[] | null) => void;
  applyBulkSeats: (config: BulkSeatsConfig, originX: number, originY: number) => void;

  // History
  undo: () => void;
  redo: () => void;
  reset: (objects?: CanvasObject[]) => void;
}

export interface UseCanvasStateResult {
  state: ReturnType<typeof createInitialHistoryState>['present'];
  actions: CanvasActions;
  selectedObjects: CanvasObject[];
  canUndo: boolean;
  canRedo: boolean;
}

export function useCanvasState(initialObjects?: CanvasObject[]): UseCanvasStateResult {
  const [historyState, dispatch] = useReducer(
    historyReducer,
    initialObjects,
    createInitialHistoryState
  );

  const actions: CanvasActions = useMemo(() => ({
    // Object operations
    addObjects: (objects) => dispatch({ type: 'ADD_OBJECTS', objects }),
    updateObjects: (updates) => dispatch({ type: 'UPDATE_OBJECTS', updates }),
    removeObjects: (ids) => dispatch({ type: 'REMOVE_OBJECTS', ids }),

    // Selection
    select: (ids, additive) => dispatch({ type: 'SELECT', ids, additive }),
    selectAll: () => dispatch({ type: 'SELECT_ALL' }),
    deselectAll: () => dispatch({ type: 'DESELECT_ALL' }),
    selectInRect: (rect) => dispatch({ type: 'SELECT_IN_RECT', rect }),

    // Transform
    moveObjects: (ids, deltaX, deltaY) => dispatch({ type: 'MOVE_OBJECTS', ids, deltaX, deltaY }),
    resizeObject: (id, width, height, x, y) => dispatch({ type: 'RESIZE_OBJECT', id, width, height, x, y }),
    rotateObjects: (ids, rotation) => dispatch({ type: 'ROTATE_OBJECTS', ids, rotation }),

    // Clipboard
    copy: () => dispatch({ type: 'COPY' }),
    paste: (offsetX, offsetY) => dispatch({ type: 'PASTE', offsetX, offsetY }),
    duplicate: () => dispatch({ type: 'DUPLICATE' }),

    // Z-order
    bringToFront: (ids) => dispatch({ type: 'BRING_TO_FRONT', ids }),
    sendToBack: (ids) => dispatch({ type: 'SEND_TO_BACK', ids }),

    // Tool & Settings
    setToolMode: (mode) => dispatch({ type: 'SET_TOOL_MODE', mode }),
    setViewport: (viewport) => dispatch({ type: 'SET_VIEWPORT', viewport }),
    setSettings: (settings) => dispatch({ type: 'SET_SETTINGS', settings }),
    toggleGrid: () => dispatch({ type: 'TOGGLE_GRID' }),
    toggleSnap: () => dispatch({ type: 'TOGGLE_SNAP' }),

    // Bulk operations
    setBulkPreview: (objects) => dispatch({ type: 'SET_BULK_PREVIEW', objects }),
    applyBulkSeats: (config, originX, originY) => dispatch({ type: 'APPLY_BULK_SEATS', config, originX, originY }),

    // History
    undo: () => dispatch({ type: 'UNDO' }),
    redo: () => dispatch({ type: 'REDO' }),
    reset: (objects) => dispatch({ type: 'RESET', objects }),
  }), []);

  const selectedObjects = useMemo(
    () => getSelectedObjects(historyState.present),
    [historyState.present]
  );

  return {
    state: historyState.present,
    actions,
    selectedObjects,
    canUndo: checkCanUndo(historyState),
    canRedo: checkCanRedo(historyState),
  };
}

