'use client';

/**
 * @mot/station-layout - StationLayoutEditor Component
 * Full-featured station layout editor with canvas integration
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import {
  CanvasEditor,
  useCanvasState,
  type CanvasObject,
  type CanvasActions,
} from '@mot/canvas';
import type { Station, StationKind } from '@mot/types';
import type { StationLayoutEditorProps, StationCanvasObject } from './types';
import { DEFAULT_QUICK_ADD_BUTTONS } from './types';
import {
  stationsToCanvasObjects,
  createStationCanvasObject,
  canvasObjectToStationUpdate,
  extractStationIds,
} from './mapping';

export function StationLayoutEditor({
  branchId,
  areaId,
  stations = [],
  areas = [],
  mode = 'edit',
  width = 1200,
  height = 800,
  onStationsChange,
  onStationCreate,
  onStationUpdate,
  onStationDelete,
  onSelectionChange,
  className,
}: StationLayoutEditorProps) {
  const [isCreating, setIsCreating] = useState(false);

  // Convert stations to canvas objects
  const initialObjects = useMemo(
    () => stationsToCanvasObjects(stations),
    [stations]
  );

  // Generate unique label for new station
  const generateLabel = useCallback(
    (kind: StationKind): string => {
      const prefix = kind === 'seat' || kind === 'chair' ? 'S' :
                     kind === 'table' ? 'T' :
                     kind === 'counter' ? 'C' :
                     kind === 'room' ? 'R' : 'G';
      const existingCount = stations.filter(s => s.kind === kind).length;
      return `${prefix}${existingCount + 1}`;
    },
    [stations]
  );

  // Handle quick add button click
  const handleQuickAdd = useCallback(
    async (kind: StationKind, capacity: number = 1) => {
      if (!onStationCreate || isCreating) return;

      setIsCreating(true);
      try {
        const label = generateLabel(kind);
        const newStation = await onStationCreate({
          label,
          kind,
          capacity,
          area_id: areaId,
          is_bookable: true,
          is_active: true,
        });

        // Notify parent of change
        onStationsChange?.([...stations, newStation]);
      } catch (error) {
        console.error('Failed to create station:', error);
      } finally {
        setIsCreating(false);
      }
    },
    [onStationCreate, isCreating, generateLabel, areaId, stations, onStationsChange]
  );

  // Handle canvas objects change
  const handleObjectsChange = useCallback(
    (objects: CanvasObject[]) => {
      // This is called on every canvas change
      // We could debounce and sync back to stations here
    },
    []
  );

  // Handle selection change
  const handleSelectionChange = useCallback(
    (selectedObjects: CanvasObject[]) => {
      const stationIds = extractStationIds(selectedObjects.map(o => o.id));
      onSelectionChange?.(stationIds);
    },
    [onSelectionChange]
  );

  // Custom toolbar with quick add buttons
  const renderToolbar = useCallback(
    ({ actions, state }: { actions: CanvasActions; state: any }) => (
      <div className="flex items-center gap-1 px-2 py-1.5 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {/* Quick Add Buttons */}
        <div className="flex items-center gap-1 mr-2">
          <span className="text-xs text-gray-500 mr-1">Add:</span>
          {DEFAULT_QUICK_ADD_BUTTONS.map(({ kind, label, icon, defaultCapacity }) => (
            <button
              key={kind}
              onClick={() => handleQuickAdd(kind, defaultCapacity)}
              disabled={isCreating || mode !== 'edit'}
              className={clsx(
                'px-2 py-1.5 text-sm rounded-lg transition-all flex items-center gap-1',
                'hover:bg-gray-100 dark:hover:bg-gray-800',
                'disabled:opacity-50 disabled:cursor-not-allowed'
              )}
              title={`Add ${label}`}
            >
              <span>{icon}</span>
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1" />

        {/* Standard toolbar actions */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={actions.undo}
            disabled={mode !== 'edit'}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
            title="Undo"
          >
            ↩️
          </button>
          <button
            onClick={actions.redo}
            disabled={mode !== 'edit'}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
            title="Redo"
          >
            ↪️
          </button>
        </div>

        <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1" />

        <div className="flex items-center gap-0.5">
          <button
            onClick={() => actions.removeObjects(state.selectedIds)}
            disabled={state.selectedIds.length === 0 || mode !== 'edit'}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
            title="Delete"
          >
            🗑️
          </button>
          <button
            onClick={actions.duplicate}
            disabled={state.selectedIds.length === 0 || mode !== 'edit'}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
            title="Duplicate"
          >
            🔁
          </button>
        </div>

        <div className="flex-1" />

        {/* Zoom controls */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={actions.toggleGrid}
            className={clsx(
              'p-2 rounded-lg',
              state.settings.showGrid ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'
            )}
            title="Toggle Grid"
          >
            📐
          </button>
          <span className="text-xs text-gray-500 px-2">
            {Math.round(state.viewport.zoom * 100)}%
          </span>
        </div>

        {/* Selection info */}
        {state.selectedIds.length > 0 && (
          <span className="text-xs text-gray-500 px-2">
            {state.selectedIds.length} selected
          </span>
        )}
      </div>
    ),
    [handleQuickAdd, isCreating, mode]
  );

  return (
    <div className={clsx('flex flex-col h-full', className)}>
      <CanvasEditor
        initialObjects={initialObjects}
        width={width}
        height={height}
        onObjectsChange={handleObjectsChange}
        onSelectionChange={handleSelectionChange}
        readOnly={mode === 'view'}
        renderToolbar={renderToolbar}
        className="flex-1"
      />
    </div>
  );
}

export default StationLayoutEditor;

