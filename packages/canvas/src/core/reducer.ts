/**
 * @mot/canvas - Canvas Reducer
 * Pure reducer for canvas state management with undo/redo
 */

import type {
  CanvasState,
  CanvasHistoryState,
  CanvasObject,
  CanvasObjectUpdate,
  ToolMode,
  CanvasViewport,
  CanvasSettings,
  SelectionBounds,
  BulkSeatsConfig,
} from './types';
import { DEFAULT_CANVAS_SETTINGS, DEFAULT_CANVAS_VIEWPORT } from './defaults';
import { cloneCanvasObject, generateObjectId } from '../utils/objectFactory';
import { findObjectsInRect } from '../utils/hitTesting';
import { generateBulkObjects } from '../utils/bulkGenerators';
import { findCollision } from '../utils/geometry';

// ============================================================================
// Action Types
// ============================================================================

export type CanvasAction =
  | { type: 'ADD_OBJECTS'; objects: CanvasObject[] }
  | { type: 'UPDATE_OBJECTS'; updates: Array<{ id: string; changes: CanvasObjectUpdate }> }
  | { type: 'REMOVE_OBJECTS'; ids: string[] }
  | { type: 'SELECT'; ids: string[]; additive?: boolean }
  | { type: 'SELECT_ALL' }
  | { type: 'DESELECT_ALL' }
  | { type: 'SELECT_IN_RECT'; rect: SelectionBounds }
  | { type: 'MOVE_OBJECTS'; ids: string[]; deltaX: number; deltaY: number }
  | { type: 'RESIZE_OBJECT'; id: string; width: number; height: number; x?: number; y?: number }
  | { type: 'ROTATE_OBJECTS'; ids: string[]; rotation: number }
  | { type: 'COPY' }
  | { type: 'PASTE'; offsetX?: number; offsetY?: number }
  | { type: 'DUPLICATE' }
  | { type: 'BRING_TO_FRONT'; ids: string[] }
  | { type: 'SEND_TO_BACK'; ids: string[] }
  | { type: 'SET_TOOL_MODE'; mode: ToolMode }
  | { type: 'SET_VIEWPORT'; viewport: Partial<CanvasViewport> }
  | { type: 'SET_SETTINGS'; settings: Partial<CanvasSettings> }
  | { type: 'TOGGLE_GRID' }
  | { type: 'TOGGLE_SNAP' }
  | { type: 'SET_BULK_PREVIEW'; objects: CanvasObject[] | null }
  | { type: 'APPLY_BULK_SEATS'; config: BulkSeatsConfig; originX: number; originY: number }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'RESET'; objects?: CanvasObject[] };

// ============================================================================
// Initial State
// ============================================================================

export function createInitialState(objects?: CanvasObject[]): CanvasState {
  const objectsMap: Record<string, CanvasObject> = {};
  if (objects) {
    for (const obj of objects) {
      objectsMap[obj.id] = obj;
    }
  }

  return {
    objects: objectsMap,
    selectedIds: [],
    toolMode: 'SELECT',
    viewport: { ...DEFAULT_CANVAS_VIEWPORT },
    settings: { ...DEFAULT_CANVAS_SETTINGS },
    clipboard: [],
    bulkPreview: null,
  };
}

export function createInitialHistoryState(objects?: CanvasObject[]): CanvasHistoryState {
  return {
    past: [],
    present: createInitialState(objects),
    future: [],
  };
}

// ============================================================================
// State Reducer (without history)
// ============================================================================

const MAX_HISTORY = 50;

function stateReducer(state: CanvasState, action: CanvasAction): CanvasState {
  switch (action.type) {
    case 'ADD_OBJECTS': {
      const newObjects = { ...state.objects };
      const existingObjects = Object.values(state.objects);

      for (const obj of action.objects) {
        // Check for collision with existing objects
        const collision = findCollision(obj, existingObjects);
        if (!collision) {
          newObjects[obj.id] = obj;
          existingObjects.push(obj); // Add to list for subsequent collision checks
        }
        // Skip objects that would cause collisions
      }
      return { ...state, objects: newObjects };
    }

    case 'UPDATE_OBJECTS': {
      const newObjects = { ...state.objects };
      for (const { id, changes } of action.updates) {
        if (newObjects[id]) {
          newObjects[id] = { ...newObjects[id], ...changes };
        }
      }
      return { ...state, objects: newObjects };
    }

    case 'REMOVE_OBJECTS': {
      const newObjects = { ...state.objects };
      for (const id of action.ids) {
        delete newObjects[id];
      }
      return {
        ...state,
        objects: newObjects,
        selectedIds: state.selectedIds.filter(id => !action.ids.includes(id)),
      };
    }

    case 'SELECT': {
      if (action.additive) {
        const newIds = new Set(state.selectedIds);
        for (const id of action.ids) {
          if (newIds.has(id)) {
            newIds.delete(id);
          } else {
            newIds.add(id);
          }
        }
        return { ...state, selectedIds: Array.from(newIds) };
      }
      return { ...state, selectedIds: action.ids };
    }

    case 'SELECT_ALL': {
      const allIds = Object.keys(state.objects).filter(
        id => !state.objects[id].hidden && !state.objects[id].locked
      );
      return { ...state, selectedIds: allIds };
    }

    case 'DESELECT_ALL':
      return { ...state, selectedIds: [] };

    case 'SELECT_IN_RECT': {
      const allObjects = Object.values(state.objects);
      const selected = findObjectsInRect(allObjects, action.rect);
      return { ...state, selectedIds: selected.map(o => o.id) };
    }

    case 'MOVE_OBJECTS': {
      const newObjects = { ...state.objects };
      const allOtherObjects = Object.values(state.objects).filter(o => !action.ids.includes(o.id));

      for (const id of action.ids) {
        if (newObjects[id] && !newObjects[id].locked) {
          const movedObj = {
            ...newObjects[id],
            x: newObjects[id].x + action.deltaX,
            y: newObjects[id].y + action.deltaY,
          };

          // Check for collision with objects NOT being moved
          const collision = findCollision(movedObj, allOtherObjects);
          if (!collision) {
            // No collision, apply the move
            newObjects[id] = movedObj;
          }
          // If there's a collision, don't move this object (keep original position)
        }
      }
      return { ...state, objects: newObjects };
    }

    case 'RESIZE_OBJECT': {
      const obj = state.objects[action.id];
      if (!obj || obj.locked) return state;

      const resizedObj = {
        ...obj,
        width: action.width,
        height: action.height,
        x: action.x ?? obj.x,
        y: action.y ?? obj.y,
      };

      // Check for collision with other objects
      const otherObjects = Object.values(state.objects).filter(o => o.id !== action.id);
      const collision = findCollision(resizedObj, otherObjects);
      if (collision) {
        // Don't allow resize that causes collision
        return state;
      }

      return {
        ...state,
        objects: {
          ...state.objects,
          [action.id]: resizedObj,
        },
      };
    }

    case 'ROTATE_OBJECTS': {
      const newObjects = { ...state.objects };
      for (const id of action.ids) {
        if (newObjects[id] && !newObjects[id].locked) {
          newObjects[id] = {
            ...newObjects[id],
            rotation: action.rotation,
          };
        }
      }
      return { ...state, objects: newObjects };
    }

    case 'COPY':
      return {
        ...state,
        clipboard: state.selectedIds.map(id => state.objects[id]).filter(Boolean),
      };

    case 'PASTE': {
      if (state.clipboard.length === 0) return state;
      const offsetX = action.offsetX ?? 20;
      const offsetY = action.offsetY ?? 20;
      const newObjects = { ...state.objects };
      const newIds: string[] = [];
      for (const obj of state.clipboard) {
        const cloned = cloneCanvasObject(obj, offsetX, offsetY);
        newObjects[cloned.id] = cloned;
        newIds.push(cloned.id);
      }
      return { ...state, objects: newObjects, selectedIds: newIds };
    }

    case 'DUPLICATE': {
      if (state.selectedIds.length === 0) return state;
      const newObjects = { ...state.objects };
      const newIds: string[] = [];
      for (const id of state.selectedIds) {
        const obj = state.objects[id];
        if (obj) {
          const cloned = cloneCanvasObject(obj, 20, 20);
          newObjects[cloned.id] = cloned;
          newIds.push(cloned.id);
        }
      }
      return { ...state, objects: newObjects, selectedIds: newIds };
    }

    case 'BRING_TO_FRONT': {
      const maxZ = Math.max(...Object.values(state.objects).map(o => o.zIndex || 0), 0);
      const newObjects = { ...state.objects };
      let z = maxZ + 1;
      for (const id of action.ids) {
        if (newObjects[id]) {
          newObjects[id] = { ...newObjects[id], zIndex: z++ };
        }
      }
      return { ...state, objects: newObjects };
    }

    case 'SEND_TO_BACK': {
      const minZ = Math.min(...Object.values(state.objects).map(o => o.zIndex || 0), 0);
      const newObjects = { ...state.objects };
      let z = minZ - action.ids.length;
      for (const id of action.ids) {
        if (newObjects[id]) {
          newObjects[id] = { ...newObjects[id], zIndex: z++ };
        }
      }
      return { ...state, objects: newObjects };
    }

    case 'SET_TOOL_MODE':
      return { ...state, toolMode: action.mode };

    case 'SET_VIEWPORT':
      return { ...state, viewport: { ...state.viewport, ...action.viewport } };

    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.settings } };

    case 'TOGGLE_GRID':
      return { ...state, settings: { ...state.settings, showGrid: !state.settings.showGrid } };

    case 'TOGGLE_SNAP':
      return { ...state, settings: { ...state.settings, snapToGrid: !state.settings.snapToGrid } };

    case 'SET_BULK_PREVIEW':
      return { ...state, bulkPreview: action.objects };

    case 'APPLY_BULK_SEATS': {
      const generated = generateBulkObjects(action.config, action.originX, action.originY);
      const newObjects = { ...state.objects };
      for (const obj of generated) {
        newObjects[obj.id] = obj;
      }
      return { ...state, objects: newObjects, bulkPreview: null };
    }

    case 'RESET':
      return createInitialState(action.objects);

    default:
      return state;
  }
}

// ============================================================================
// History Reducer (with undo/redo)
// ============================================================================

/** Actions that should be recorded in history */
const HISTORY_ACTIONS = new Set([
  'ADD_OBJECTS',
  'UPDATE_OBJECTS',
  'REMOVE_OBJECTS',
  'MOVE_OBJECTS',
  'RESIZE_OBJECT',
  'ROTATE_OBJECTS',
  'PASTE',
  'DUPLICATE',
  'BRING_TO_FRONT',
  'SEND_TO_BACK',
  'APPLY_BULK_SEATS',
]);

export function historyReducer(
  historyState: CanvasHistoryState,
  action: CanvasAction
): CanvasHistoryState {
  const { past, present, future } = historyState;

  switch (action.type) {
    case 'UNDO': {
      if (past.length === 0) return historyState;
      const previous = past[past.length - 1];
      const newPast = past.slice(0, -1);
      return {
        past: newPast,
        present: previous,
        future: [present, ...future],
      };
    }

    case 'REDO': {
      if (future.length === 0) return historyState;
      const next = future[0];
      const newFuture = future.slice(1);
      return {
        past: [...past, present],
        present: next,
        future: newFuture,
      };
    }

    case 'RESET': {
      return createInitialHistoryState(action.objects);
    }

    default: {
      const newPresent = stateReducer(present, action);

      // If state didn't change, return same history
      if (newPresent === present) return historyState;

      // If this action should be recorded in history
      if (HISTORY_ACTIONS.has(action.type)) {
        const newPast = [...past, present].slice(-MAX_HISTORY);
        return {
          past: newPast,
          present: newPresent,
          future: [], // Clear future on new action
        };
      }

      // Non-history action (selection, viewport, etc.)
      return {
        ...historyState,
        present: newPresent,
      };
    }
  }
}

// ============================================================================
// Convenience Selectors
// ============================================================================

export function getSelectedObjects(state: CanvasState): CanvasObject[] {
  return state.selectedIds.map(id => state.objects[id]).filter(Boolean);
}

export function getAllObjects(state: CanvasState): CanvasObject[] {
  return Object.values(state.objects);
}

export function getSortedObjects(state: CanvasState): CanvasObject[] {
  return getAllObjects(state).sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
}

export function canUndo(historyState: CanvasHistoryState): boolean {
  return historyState.past.length > 0;
}

export function canRedo(historyState: CanvasHistoryState): boolean {
  return historyState.future.length > 0;
}

