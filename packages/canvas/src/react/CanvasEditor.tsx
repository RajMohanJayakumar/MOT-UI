'use client';

/**
 * @mot/canvas - CanvasEditor Component
 * Main canvas editor with full touch/mobile support
 */

import { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import { clsx } from 'clsx';
import type { CanvasObject, SelectionBounds, Point, ToolMode } from '../core/types';
import { OBJECT_TYPE_DEFAULTS } from '../core/defaults';
import { createCanvasObject } from '../utils/objectFactory';
import { findTopObjectAtPoint } from '../utils/hitTesting';
import { getSortedObjects } from '../core/reducer';
import { useCanvasState, type CanvasActions } from './useCanvasState';
import { usePointerHandlers } from './usePointerHandlers';
import { CanvasToolbar } from './CanvasToolbar';
import { CanvasObjectRenderer } from './CanvasObjectRenderer';
import { SelectionBoxOverlay } from './SelectionBoxOverlay';
import { TransformHandles } from './TransformHandles';
import { AlignmentGuides } from './AlignmentGuides';

export interface CanvasEditorProps {
  /** Initial objects to render */
  initialObjects?: CanvasObject[];
  /** Canvas width in pixels */
  width?: number;
  /** Canvas height in pixels */
  height?: number;
  /** Callback when objects change */
  onObjectsChange?: (objects: CanvasObject[]) => void;
  /** Callback when selection changes */
  onSelectionChange?: (objects: CanvasObject[]) => void;
  /** Additional CSS classes */
  className?: string;
  /** Whether to show the toolbar */
  showToolbar?: boolean;
  /** Whether the canvas is read-only */
  readOnly?: boolean;
  /** Custom toolbar render */
  renderToolbar?: (props: { actions: CanvasActions; state: ReturnType<typeof useCanvasState>['state'] }) => React.ReactNode;
}

export function CanvasEditor({
  initialObjects,
  width = 1200,
  height = 800,
  onObjectsChange,
  onSelectionChange,
  className,
  showToolbar = true,
  readOnly = false,
  renderToolbar,
}: CanvasEditorProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { state, actions, selectedObjects, canUndo, canRedo } = useCanvasState(initialObjects);
  const [movingBounds, setMovingBounds] = useState<SelectionBounds | null>(null);

  // Notify parent of changes
  useEffect(() => {
    onObjectsChange?.(Object.values(state.objects));
  }, [state.objects, onObjectsChange]);

  useEffect(() => {
    onSelectionChange?.(selectedObjects);
  }, [selectedObjects, onSelectionChange]);

  // Get canvas coordinates from screen coordinates
  const getCanvasPoint = useCallback((screenX: number, screenY: number): Point => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: (screenX - rect.left - state.viewport.panX) / state.viewport.zoom,
      y: (screenY - rect.top - state.viewport.panY) / state.viewport.zoom,
    };
  }, [state.viewport]);

  // Handle object creation on canvas click
  const handleCanvasClick = useCallback((point: Point, e: React.PointerEvent) => {
    if (readOnly) return;

    const allObjects = Object.values(state.objects);
    const hitObject = findTopObjectAtPoint(allObjects, point);

    if (hitObject) {
      // Select the clicked object
      const additive = e.shiftKey || e.ctrlKey || e.metaKey;
      actions.select([hitObject.id], additive);
      return;
    }

    // Click on empty canvas
    if (state.toolMode === 'SELECT') {
      actions.deselectAll();
    } else if (state.toolMode.startsWith('DRAW_')) {
      const typeMap: Record<string, CanvasObject['type']> = {
        'DRAW_SEAT': 'SEAT',
        'DRAW_TABLE': 'TABLE',
        'DRAW_ZONE': 'ZONE',
        'DRAW_COUNTER': 'COUNTER',
        'DRAW_ROOM': 'ROOM',
        'DRAW_GENERIC': 'GENERIC',
      };
      const objType = typeMap[state.toolMode];
      if (objType) {
        const defaults = OBJECT_TYPE_DEFAULTS[objType];
        const newObj = createCanvasObject(objType, point.x - defaults.width / 2, point.y - defaults.height / 2);
        actions.addObjects([newObj]);
        actions.select([newObj.id]);
      }
    }
  }, [state.objects, state.toolMode, actions, readOnly]);

  // Handle drag for moving objects
  const handleDrag = useCallback((point: Point, delta: Point) => {
    if (readOnly || state.selectedIds.length === 0) return;
    actions.moveObjects(state.selectedIds, delta.x, delta.y);
  }, [state.selectedIds, actions, readOnly]);

  // Handle selection box
  const handleSelectionBox = useCallback((bounds: SelectionBounds) => {
    if (readOnly) return;
    actions.selectInRect(bounds);
  }, [actions, readOnly]);

  // Handle pinch zoom
  const handlePinchZoom = useCallback((scale: number, center: Point) => {
    const newZoom = Math.max(0.1, Math.min(3, state.viewport.zoom * scale));
    actions.setViewport({ zoom: newZoom });
  }, [state.viewport.zoom, actions]);

  // Pointer handlers
  const { handlers, selectionBox } = usePointerHandlers({
    viewport: state.viewport,
    containerRef: svgRef,
    onClick: handleCanvasClick,
    onDrag: state.toolMode === 'SELECT' && state.selectedIds.length > 0 ? handleDrag : undefined,
    onSelectionBox: state.toolMode === 'SELECT' && state.selectedIds.length === 0 ? handleSelectionBox : undefined,
    onPinchZoom: handlePinchZoom,
  });

  // Keyboard shortcuts
  useEffect(() => {
    if (readOnly) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;

      if (!ctrl) {
        switch (key) {
          case 'v': actions.setToolMode('SELECT'); break;
          case ' ': actions.setToolMode('PAN'); e.preventDefault(); break;
          case 's': actions.setToolMode('DRAW_SEAT'); break;
          case 't': actions.setToolMode('DRAW_TABLE'); break;
          case 'escape': actions.deselectAll(); break;
          case 'delete': case 'backspace':
            if (state.selectedIds.length > 0) actions.removeObjects(state.selectedIds);
            break;
          case 'g': actions.toggleGrid(); break;
        }
      } else {
        switch (key) {
          case 'z': actions.undo(); e.preventDefault(); break;
          case 'y': actions.redo(); e.preventDefault(); break;
          case 'c': actions.copy(); e.preventDefault(); break;
          case 'v': actions.paste(); e.preventDefault(); break;
          case 'd': actions.duplicate(); e.preventDefault(); break;
          case 'a': actions.selectAll(); e.preventDefault(); break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [actions, state.selectedIds, readOnly]);

  // Mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(0.1, Math.min(3, state.viewport.zoom * delta));
      actions.setViewport({ zoom: newZoom });
    }
  }, [state.viewport.zoom, actions]);

  // Sorted objects for rendering
  const sortedObjects = useMemo(() => getSortedObjects(state), [state]);

  const { zoom, panX, panY } = state.viewport;

  return (
    <div className={clsx('flex flex-col h-full bg-gray-100 dark:bg-gray-950', className)}>
      {/* Toolbar */}
      {showToolbar && (
        renderToolbar ? (
          renderToolbar({ actions, state })
        ) : (
          <CanvasToolbar
            toolMode={state.toolMode}
            settings={state.settings}
            viewport={state.viewport}
            selectedCount={state.selectedIds.length}
            canUndo={canUndo}
            canRedo={canRedo}
            readOnly={readOnly}
            onToolModeChange={actions.setToolMode}
            onUndo={actions.undo}
            onRedo={actions.redo}
            onCopy={actions.copy}
            onPaste={actions.paste}
            onDuplicate={actions.duplicate}
            onDelete={() => actions.removeObjects(state.selectedIds)}
            onZoomIn={() => actions.setViewport({ zoom: Math.min(3, zoom * 1.2) })}
            onZoomOut={() => actions.setViewport({ zoom: Math.max(0.1, zoom / 1.2) })}
            onZoomReset={() => actions.setViewport({ zoom: 1, panX: 0, panY: 0 })}
            onToggleGrid={actions.toggleGrid}
            onToggleSnap={actions.toggleSnap}
          />
        )
      )}

      {/* Canvas Container */}
      <div ref={containerRef} className="flex-1 relative overflow-hidden touch-none">
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          className={clsx(
            'select-none',
            state.toolMode === 'PAN' ? 'cursor-grab' : 'cursor-crosshair'
          )}
          style={{ backgroundColor: state.settings.backgroundColor }}
          onWheel={handleWheel}
          {...handlers}
        >
          <defs>
            {state.settings.showGrid && (
              <pattern id="canvas-grid" width={state.settings.gridSize} height={state.settings.gridSize} patternUnits="userSpaceOnUse">
                <path
                  d={`M ${state.settings.gridSize} 0 L 0 0 0 ${state.settings.gridSize}`}
                  fill="none"
                  stroke="#e5e7eb"
                  strokeWidth={0.5}
                />
              </pattern>
            )}
          </defs>

          {/* Transform group for zoom/pan */}
          <g transform={`translate(${panX}, ${panY}) scale(${zoom})`}>
            {/* Grid background */}
            {state.settings.showGrid && (
              <rect x={0} y={0} width={width} height={height} fill="url(#canvas-grid)" />
            )}

            {/* Canvas boundary */}
            <rect x={0} y={0} width={width} height={height} fill="none" stroke="#d1d5db" strokeWidth={1 / zoom} />

            {/* Objects */}
            {sortedObjects.map(obj => (
              <CanvasObjectRenderer
                key={obj.id}
                object={obj}
                isSelected={state.selectedIds.includes(obj.id)}
                zoom={zoom}
              />
            ))}

            {/* Bulk preview */}
            {state.bulkPreview?.map(obj => (
              <CanvasObjectRenderer key={obj.id} object={obj} isSelected={false} zoom={zoom} isPreview />
            ))}

            {/* Alignment guides */}
            <AlignmentGuides
              objects={sortedObjects}
              selectedIds={state.selectedIds}
              movingBounds={movingBounds}
              zoom={zoom}
            />

            {/* Selection box */}
            {selectionBox && (
              <SelectionBoxOverlay bounds={selectionBox} zoom={zoom} />
            )}

            {/* Transform handles */}
            {!readOnly && selectedObjects.length > 0 && (
              <TransformHandles
                selectedObjects={selectedObjects}
                zoom={zoom}
                onMove={(dx, dy) => actions.moveObjects(state.selectedIds, dx, dy)}
                onResize={(id, w, h, x, y) => actions.resizeObject(id, w, h, x, y)}
                onRotate={(rotation) => actions.rotateObjects(state.selectedIds, rotation)}
                snapToGrid={state.settings.snapToGrid}
                gridSize={state.settings.gridSize}
              />
            )}
          </g>
        </svg>
      </div>
    </div>
  );
}

export default CanvasEditor;

