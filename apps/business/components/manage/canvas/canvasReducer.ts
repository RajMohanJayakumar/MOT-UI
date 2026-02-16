/**
 * Canvas Reducer
 * State management for the canvas editor with undo/redo support
 */

import type {
  CanvasState,
  CanvasHistoryState,
  CanvasAction,
  CanvasObject,
  SelectionBounds,
  BulkSeatsConfig,
} from './types';
import { doBoundsIntersect, getObjectBounds } from './types';
import { generateBulkSeats } from './bulkGenerators';

// ============================================
// Initial State
// ============================================

export const initialCanvasSettings = {
  width: 1200,
  height: 800,
  gridSize: 20,
  snapToGrid: true,
  snapToObjects: true,
  showGrid: true,
  backgroundColor: '#f9fafb',
};

export const initialCanvasState: CanvasState = {
  objects: {},
  selectedIds: [],
  viewport: { zoom: 1, panX: 0, panY: 0 },
  settings: initialCanvasSettings,
  toolMode: 'SELECT',
  clipboard: [],
  bulkPreview: null,
  bulkConfig: null,
  isDirty: false,
};

export const initialHistoryState: CanvasHistoryState = {
  ...initialCanvasState,
  past: [],
  future: [],
};

// ============================================
// Helper Functions
// ============================================

function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}

function generateId(): string {
  return `obj-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

function cloneObject(obj: CanvasObject, offsetX = 20, offsetY = 20): CanvasObject {
  return {
    ...obj,
    id: generateId(),
    x: obj.x + offsetX,
    y: obj.y + offsetY,
  };
}

// ============================================
// Core Reducer (without history)
// ============================================

function coreReducer(state: CanvasState, action: CanvasAction): CanvasState {
  switch (action.type) {
    // ===== Object CRUD =====
    case 'ADD_OBJECTS': {
      const newObjects = { ...state.objects };
      for (const obj of action.objects) {
        newObjects[obj.id] = obj;
      }
      return { ...state, objects: newObjects, isDirty: true };
    }

    case 'UPDATE_OBJECTS': {
      const newObjects = { ...state.objects };
      for (const { id, changes } of action.updates) {
        if (newObjects[id]) {
          newObjects[id] = { ...newObjects[id], ...changes };
        }
      }
      return { ...state, objects: newObjects, isDirty: true };
    }

    case 'REMOVE_OBJECTS': {
      const newObjects = { ...state.objects };
      const newSelectedIds = state.selectedIds.filter(id => !action.ids.includes(id));
      for (const id of action.ids) {
        delete newObjects[id];
      }
      return { ...state, objects: newObjects, selectedIds: newSelectedIds, isDirty: true };
    }

    case 'SET_OBJECTS': {
      return { ...state, objects: action.objects, selectedIds: [], isDirty: true };
    }

    case 'SYNC_EXTERNAL_OBJECTS': {
      // Sync from external source (e.g., database) - don't mark as dirty
      return { ...state, objects: action.objects, selectedIds: [] };
    }

    // ===== Selection =====
    case 'SELECT': {
      if (action.additive) {
        const newIds = [...state.selectedIds];
        for (const id of action.ids) {
          if (!newIds.includes(id)) newIds.push(id);
        }
        return { ...state, selectedIds: newIds };
      }
      return { ...state, selectedIds: action.ids };
    }

    case 'DESELECT': {
      return { ...state, selectedIds: state.selectedIds.filter(id => !action.ids.includes(id)) };
    }

    case 'DESELECT_ALL': {
      return { ...state, selectedIds: [] };
    }

    case 'SELECT_ALL': {
      const allIds = Object.keys(state.objects).filter(id => !state.objects[id].locked && !state.objects[id].hidden);
      return { ...state, selectedIds: allIds };
    }

    case 'SELECT_IN_RECT': {
      const ids = Object.values(state.objects)
        .filter(obj => !obj.locked && !obj.hidden && doBoundsIntersect(getObjectBounds(obj), action.rect))
        .map(obj => obj.id);
      return { ...state, selectedIds: ids };
    }

    // ===== Transform =====
    case 'MOVE_OBJECTS': {
      const { ids, deltaX, deltaY } = action;
      const newObjects = { ...state.objects };
      const gridSize = state.settings.snapToGrid ? state.settings.gridSize : 1;
      
      for (const id of ids) {
        const obj = newObjects[id];
        if (obj && !obj.locked) {
          newObjects[id] = {
            ...obj,
            x: snapToGrid(obj.x + deltaX, gridSize),
            y: snapToGrid(obj.y + deltaY, gridSize),
          };
        }
      }
      return { ...state, objects: newObjects, isDirty: true };
    }

    case 'SET_OBJECT_POSITION': {
      const obj = state.objects[action.id];
      if (!obj || obj.locked) return state;
      
      const gridSize = state.settings.snapToGrid ? state.settings.gridSize : 1;
      return {
        ...state,
        objects: {
          ...state.objects,
          [action.id]: {
            ...obj,
            x: snapToGrid(action.x, gridSize),
            y: snapToGrid(action.y, gridSize),
          },
        },
        isDirty: true,
      };
    }

    case 'RESIZE_OBJECT': {
      const obj = state.objects[action.id];
      if (!obj || obj.locked) return state;

      const gridSize = state.settings.snapToGrid ? state.settings.gridSize : 1;
      return {
        ...state,
        objects: {
          ...state.objects,
          [action.id]: {
            ...obj,
            x: snapToGrid(action.x, gridSize),
            y: snapToGrid(action.y, gridSize),
            width: Math.max(10, snapToGrid(action.width, gridSize)),
            height: Math.max(10, snapToGrid(action.height, gridSize)),
          },
        },
        isDirty: true,
      };
    }

    case 'ROTATE_OBJECTS': {
      const newObjects = { ...state.objects };
      for (const id of action.ids) {
        const obj = newObjects[id];
        if (obj && !obj.locked) {
          newObjects[id] = { ...obj, rotation: (obj.rotation + action.angle) % 360 };
        }
      }
      return { ...state, objects: newObjects, isDirty: true };
    }

    // ===== Bulk Creation =====
    case 'SET_BULK_CONFIG': {
      return { ...state, bulkConfig: action.config };
    }

    case 'SET_BULK_PREVIEW': {
      return { ...state, bulkPreview: action.objects };
    }

    case 'APPLY_BULK_SEATS': {
      const seats = generateBulkSeats(action.config, action.originX, action.originY);
      const newObjects = { ...state.objects };
      for (const seat of seats) {
        newObjects[seat.id] = seat;
      }
      return {
        ...state,
        objects: newObjects,
        bulkPreview: null,
        bulkConfig: null,
        isDirty: true,
      };
    }

    case 'COMMIT_BULK_PREVIEW': {
      if (!state.bulkPreview) return state;
      const newObjects = { ...state.objects };
      for (const obj of state.bulkPreview) {
        newObjects[obj.id] = obj;
      }
      return {
        ...state,
        objects: newObjects,
        bulkPreview: null,
        bulkConfig: null,
        isDirty: true,
      };
    }

    // ===== Clipboard =====
    case 'COPY': {
      const clipboard = state.selectedIds
        .map(id => state.objects[id])
        .filter(Boolean);
      return { ...state, clipboard };
    }

    case 'PASTE': {
      if (state.clipboard.length === 0) return state;
      const offsetX = action.offsetX ?? 20;
      const offsetY = action.offsetY ?? 20;
      const newObjects = { ...state.objects };
      const newIds: string[] = [];

      for (const obj of state.clipboard) {
        const cloned = cloneObject(obj, offsetX, offsetY);
        newObjects[cloned.id] = cloned;
        newIds.push(cloned.id);
      }
      return { ...state, objects: newObjects, selectedIds: newIds, isDirty: true };
    }

    case 'DUPLICATE': {
      const newObjects = { ...state.objects };
      const newIds: string[] = [];

      for (const id of state.selectedIds) {
        const obj = state.objects[id];
        if (obj) {
          const cloned = cloneObject(obj);
          newObjects[cloned.id] = cloned;
          newIds.push(cloned.id);
        }
      }
      return { ...state, objects: newObjects, selectedIds: newIds, isDirty: true };
    }

    // ===== Tool & Settings =====
    case 'SET_TOOL_MODE': {
      return { ...state, toolMode: action.mode, selectedIds: [] };
    }

    case 'SET_VIEWPORT': {
      return { ...state, viewport: { ...state.viewport, ...action.viewport } };
    }

    case 'SET_SETTINGS': {
      return { ...state, settings: { ...state.settings, ...action.settings } };
    }

    case 'TOGGLE_GRID': {
      return { ...state, settings: { ...state.settings, showGrid: !state.settings.showGrid } };
    }

    case 'TOGGLE_SNAP': {
      return { ...state, settings: { ...state.settings, snapToGrid: !state.settings.snapToGrid } };
    }

    case 'MARK_CLEAN': {
      return { ...state, isDirty: false };
    }

    case 'RESET': {
      return { ...initialCanvasState, ...action.state };
    }

    default:
      return state;
  }
}

// ============================================
// History Wrapper
// ============================================

// Actions that should NOT be recorded in history
const NON_HISTORY_ACTIONS: CanvasAction['type'][] = [
  'SELECT', 'DESELECT', 'DESELECT_ALL', 'SELECT_ALL', 'SELECT_IN_RECT',
  'SET_TOOL_MODE', 'SET_VIEWPORT', 'SET_SETTINGS', 'TOGGLE_GRID', 'TOGGLE_SNAP',
  'COPY', 'SET_BULK_CONFIG', 'SET_BULK_PREVIEW', 'MARK_CLEAN',
  'UNDO', 'REDO', 'CLEAR_HISTORY', 'SYNC_EXTERNAL_OBJECTS',
];

function extractStateForHistory(state: CanvasHistoryState): CanvasState {
  // Extract only the core state properties, excluding history arrays
  return {
    objects: state.objects,
    selectedIds: state.selectedIds,
    viewport: state.viewport,
    settings: state.settings,
    toolMode: state.toolMode,
    clipboard: state.clipboard,
    bulkPreview: state.bulkPreview,
    bulkConfig: state.bulkConfig,
    isDirty: state.isDirty,
  };
}

export function canvasReducer(state: CanvasHistoryState, action: CanvasAction): CanvasHistoryState {
  // Handle history actions
  if (action.type === 'UNDO') {
    if (state.past.length === 0) return state;
    const previous = state.past[state.past.length - 1];
    return {
      ...previous,
      past: state.past.slice(0, -1),
      future: [extractStateForHistory(state), ...state.future],
    };
  }

  if (action.type === 'REDO') {
    if (state.future.length === 0) return state;
    const next = state.future[0];
    return {
      ...next,
      past: [...state.past, extractStateForHistory(state)],
      future: state.future.slice(1),
    };
  }

  if (action.type === 'CLEAR_HISTORY') {
    return { ...state, past: [], future: [] };
  }

  if (action.type === 'RESET') {
    return { ...initialHistoryState, ...action.state };
  }

  // Apply core reducer
  const newState = coreReducer(state, action);

  // If state changed and action should be recorded, push to history
  if (newState !== state && !NON_HISTORY_ACTIONS.includes(action.type)) {
    return {
      ...newState,
      past: [...state.past.slice(-49), extractStateForHistory(state)], // Keep last 50 states
      future: [], // Clear redo stack on new action
    };
  }

  return { ...newState, past: state.past, future: state.future };
}

// ============================================
// React Hook
// ============================================

import { useReducer, useMemo, useEffect, useRef } from 'react';

export function useCanvasState(initialObjects?: CanvasObject[]) {
  const initialState = useMemo(() => {
    if (initialObjects && initialObjects.length > 0) {
      const objects: Record<string, CanvasObject> = {};
      for (const obj of initialObjects) {
        objects[obj.id] = obj;
      }
      return { ...initialHistoryState, objects };
    }
    return initialHistoryState;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [state, dispatch] = useReducer(canvasReducer, initialState);

  // Track if this is the first render to avoid syncing on mount
  const isFirstRender = useRef(true);

  // Sync with external objects when they change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    // Convert array to record
    const objects: Record<string, CanvasObject> = {};
    if (initialObjects) {
      for (const obj of initialObjects) {
        objects[obj.id] = obj;
      }
    }
    dispatch({ type: 'SYNC_EXTERNAL_OBJECTS', objects });
  }, [initialObjects]);

  // Convenience action dispatchers
  const actions = useMemo(() => ({
    addObjects: (objects: CanvasObject[]) => dispatch({ type: 'ADD_OBJECTS', objects }),
    updateObjects: (updates: { id: string; changes: Partial<CanvasObject> }[]) =>
      dispatch({ type: 'UPDATE_OBJECTS', updates }),
    removeObjects: (ids: string[]) => dispatch({ type: 'REMOVE_OBJECTS', ids }),
    setObjects: (objects: Record<string, CanvasObject>) => dispatch({ type: 'SET_OBJECTS', objects }),
    syncFromExternal: (objects: CanvasObject[]) => {
      const objRecord: Record<string, CanvasObject> = {};
      for (const obj of objects) {
        objRecord[obj.id] = obj;
      }
      dispatch({ type: 'SYNC_EXTERNAL_OBJECTS', objects: objRecord });
    },

    select: (ids: string[], additive = false) => dispatch({ type: 'SELECT', ids, additive }),
    deselect: (ids: string[]) => dispatch({ type: 'DESELECT', ids }),
    deselectAll: () => dispatch({ type: 'DESELECT_ALL' }),
    selectAll: () => dispatch({ type: 'SELECT_ALL' }),
    selectInRect: (rect: SelectionBounds) => dispatch({ type: 'SELECT_IN_RECT', rect }),

    moveObjects: (ids: string[], deltaX: number, deltaY: number) =>
      dispatch({ type: 'MOVE_OBJECTS', ids, deltaX, deltaY }),
    setObjectPosition: (id: string, x: number, y: number) =>
      dispatch({ type: 'SET_OBJECT_POSITION', id, x, y }),
    resizeObject: (id: string, width: number, height: number, x: number, y: number) =>
      dispatch({ type: 'RESIZE_OBJECT', id, width, height, x, y }),
    rotateObjects: (ids: string[], angle: number) =>
      dispatch({ type: 'ROTATE_OBJECTS', ids, angle }),

    setBulkConfig: (config: BulkSeatsConfig | null) => dispatch({ type: 'SET_BULK_CONFIG', config }),
    setBulkPreview: (objects: CanvasObject[] | null) => dispatch({ type: 'SET_BULK_PREVIEW', objects }),
    applyBulkSeats: (config: BulkSeatsConfig, originX: number, originY: number) =>
      dispatch({ type: 'APPLY_BULK_SEATS', config, originX, originY }),
    commitBulkPreview: () => dispatch({ type: 'COMMIT_BULK_PREVIEW' }),

    copy: () => dispatch({ type: 'COPY' }),
    paste: (offsetX?: number, offsetY?: number) => dispatch({ type: 'PASTE', offsetX, offsetY }),
    duplicate: () => dispatch({ type: 'DUPLICATE' }),

    setToolMode: (mode: CanvasState['toolMode']) => dispatch({ type: 'SET_TOOL_MODE', mode }),
    setViewport: (viewport: Partial<CanvasState['viewport']>) => dispatch({ type: 'SET_VIEWPORT', viewport }),
    setSettings: (settings: Partial<CanvasState['settings']>) => dispatch({ type: 'SET_SETTINGS', settings }),
    toggleGrid: () => dispatch({ type: 'TOGGLE_GRID' }),
    toggleSnap: () => dispatch({ type: 'TOGGLE_SNAP' }),

    undo: () => dispatch({ type: 'UNDO' }),
    redo: () => dispatch({ type: 'REDO' }),
    clearHistory: () => dispatch({ type: 'CLEAR_HISTORY' }),
    markClean: () => dispatch({ type: 'MARK_CLEAN' }),
    reset: (newState?: Partial<CanvasState>) => dispatch({ type: 'RESET', state: newState }),
  }), []);

  // Selected objects
  const selectedObjects = useMemo(() =>
    state.selectedIds.map(id => state.objects[id]).filter(Boolean),
    [state.selectedIds, state.objects]
  );

  // Can undo/redo
  const canUndo = state.past.length > 0;
  const canRedo = state.future.length > 0;

  return {
    state,
    dispatch,
    actions,
    selectedObjects,
    canUndo,
    canRedo,
  };
}

