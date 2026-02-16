'use client';

/**
 * Canvas Editor
 * Main component that integrates all canvas functionality
 */

import { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import { cn } from '@mot/ui';
import type { CanvasObject, BulkSeatsConfig, SelectionBounds } from './types';
import { createCanvasObject, OBJECT_TYPE_DEFAULTS } from './types';
import { useCanvasState } from './canvasReducer';
import { CanvasToolbar } from './CanvasToolbar';
import { CanvasObjectRenderer, PreviewObjects } from './CanvasObjectRenderer';
import { SelectionBox } from './SelectionBox';
import { TransformHandles } from './TransformHandles';
import { AlignmentGuides } from './AlignmentGuides';
import { BulkSeatsPanel } from './BulkSeatsPanel';

interface CanvasEditorProps {
  initialObjects?: CanvasObject[];
  width?: number;
  height?: number;
  onSave?: (_objects: CanvasObject[]) => void | Promise<void>;
  onObjectSelect?: (_objects: CanvasObject[]) => void;
  className?: string;
  /** External key to force re-render when stations change */
  refreshKey?: number;
}

export function CanvasEditor({
  initialObjects,
  width = 1200,
  height = 800,
  onSave,
  onObjectSelect,
  className,
  refreshKey,
}: CanvasEditorProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { state, actions, selectedObjects, canUndo, canRedo } = useCanvasState(initialObjects);
  const [isBulkPanelOpen, setIsBulkPanelOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // Moving bounds for alignment guides (will be set during drag operations)
  const movingBounds: SelectionBounds | null = null;

  // Force sync when refreshKey changes (external stations update)
  useEffect(() => {
    if (refreshKey !== undefined && initialObjects) {
      actions.syncFromExternal(initialObjects);
    }
  }, [refreshKey, initialObjects, actions]);

  // Notify parent of selection changes
  useEffect(() => {
    onObjectSelect?.(selectedObjects);
  }, [selectedObjects, onObjectSelect]);

  // Save handler
  const handleSave = useCallback(async () => {
    if (!onSave || !state.isDirty) return;
    setIsSaving(true);
    try {
      await onSave(Object.values(state.objects));
      actions.markClean();
    } finally {
      setIsSaving(false);
    }
  }, [onSave, state.objects, state.isDirty, actions]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;

      // Tool shortcuts
      if (!ctrl && !shift) {
        switch (key) {
          case 'v': actions.setToolMode('SELECT'); break;
          case ' ': actions.setToolMode('PAN'); e.preventDefault(); break;
          case 's': actions.setToolMode('DRAW_SEAT'); break;
          case 't': actions.setToolMode('DRAW_TABLE'); break;
          case 'z': actions.setToolMode('DRAW_ZONE'); break;
          case 'b': setIsBulkPanelOpen(true); break;
          case 'g': actions.toggleGrid(); break;
          case 'escape': actions.deselectAll(); setIsBulkPanelOpen(false); break;
          case 'delete': case 'backspace': 
            if (state.selectedIds.length > 0) {
              actions.removeObjects(state.selectedIds);
            }
            break;
        }
      }

      // Ctrl shortcuts
      if (ctrl && !shift) {
        switch (key) {
          case 'z': actions.undo(); e.preventDefault(); break;
          case 'y': actions.redo(); e.preventDefault(); break;
          case 'c': actions.copy(); e.preventDefault(); break;
          case 'v': actions.paste(); e.preventDefault(); break;
          case 'd': actions.duplicate(); e.preventDefault(); break;
          case 'a': actions.selectAll(); e.preventDefault(); break;
          case 's': handleSave(); e.preventDefault(); break;
        }
      }

      // Ctrl+Shift shortcuts
      if (ctrl && shift) {
        if (key === 'g') { actions.toggleSnap(); e.preventDefault(); }
      }

      // Zoom shortcuts
      if (key === '=' || key === '+') handleZoomIn();
      if (key === '-') handleZoomOut();
      if (key === '0') handleZoomReset();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [actions, state.selectedIds]);

  // Zoom handlers
  const handleZoomIn = useCallback(() => {
    actions.setViewport({ zoom: Math.min(3, state.viewport.zoom * 1.2) });
  }, [actions, state.viewport.zoom]);

  const handleZoomOut = useCallback(() => {
    actions.setViewport({ zoom: Math.max(0.1, state.viewport.zoom / 1.2) });
  }, [actions, state.viewport.zoom]);

  const handleZoomReset = useCallback(() => {
    actions.setViewport({ zoom: 1, panX: 0, panY: 0 });
  }, [actions]);

  const handleFitToScreen = useCallback(() => {
    if (!containerRef.current) return;
    const { clientWidth, clientHeight } = containerRef.current;
    const scaleX = clientWidth / width;
    const scaleY = clientHeight / height;
    const zoom = Math.min(scaleX, scaleY, 1) * 0.9;
    actions.setViewport({ zoom, panX: 0, panY: 0 });
  }, [actions, width, height]);

  // Mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(0.1, Math.min(3, state.viewport.zoom * delta));
      actions.setViewport({ zoom: newZoom });
    }
  }, [actions, state.viewport.zoom]);

  // Canvas click handler
  const getCanvasCoords = useCallback((e: React.MouseEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - state.viewport.panX) / state.viewport.zoom;
    const y = (e.clientY - rect.top - state.viewport.panY) / state.viewport.zoom;
    return { x, y };
  }, [state.viewport]);

  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    if (e.target !== svgRef.current) return;

    const coords = getCanvasCoords(e);
    const { toolMode } = state;

    if (toolMode === 'SELECT') {
      actions.deselectAll();
    } else if (toolMode === 'DRAW_SEAT' || toolMode === 'DRAW_TABLE' || toolMode === 'DRAW_ZONE') {
      const typeMap: Record<string, 'SEAT' | 'TABLE' | 'ZONE'> = {
        'DRAW_SEAT': 'SEAT',
        'DRAW_TABLE': 'TABLE',
        'DRAW_ZONE': 'ZONE',
      };
      const objType = typeMap[toolMode];
      const defaults = OBJECT_TYPE_DEFAULTS[objType];
      const newObj = createCanvasObject(objType, coords.x - defaults.width / 2, coords.y - defaults.height / 2);
      actions.addObjects([newObj]);
      actions.select([newObj.id]);
    }
  }, [state, actions, getCanvasCoords]);

  // Object click handler
  const handleObjectClick = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      actions.select([id], true);
    } else {
      actions.select([id]);
    }
  }, [actions]);

  // Selection box handler
  const handleSelectionComplete = useCallback((rect: SelectionBounds) => {
    actions.selectInRect(rect);
  }, [actions]);

  // Bulk seats handlers
  const handleBulkPreviewChange = useCallback((objects: CanvasObject[] | null) => {
    actions.setBulkPreview(objects);
  }, [actions]);

  const handleBulkApply = useCallback((config: BulkSeatsConfig, originX: number, originY: number) => {
    actions.applyBulkSeats(config, originX, originY);
  }, [actions]);

  // Toggle lock/visibility for selected objects
  const handleToggleLock = useCallback(() => {
    const updates = state.selectedIds.map(id => ({
      id,
      changes: { locked: !state.objects[id]?.locked },
    }));
    actions.updateObjects(updates);
  }, [actions, state.selectedIds, state.objects]);

  const handleToggleVisibility = useCallback(() => {
    const updates = state.selectedIds.map(id => ({
      id,
      changes: { hidden: !state.objects[id]?.hidden },
    }));
    actions.updateObjects(updates);
  }, [actions, state.selectedIds, state.objects]);

  // Grid pattern
  const gridPattern = useMemo(() => {
    if (!state.settings.showGrid) return null;
    const { gridSize } = state.settings;
    return (
      <pattern id="grid" width={gridSize} height={gridSize} patternUnits="userSpaceOnUse">
        <path
          d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={0.5}
        />
      </pattern>
    );
  }, [state.settings.showGrid, state.settings.gridSize]);

  // Objects sorted by zIndex
  const sortedObjects = useMemo(() => {
    return Object.values(state.objects).sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
  }, [state.objects]);

  const { zoom, panX, panY } = state.viewport;

  return (
    <div className={cn('flex flex-col h-full bg-gray-100 dark:bg-gray-950', className)}>
      {/* Toolbar */}
      <CanvasToolbar
        toolMode={state.toolMode}
        settings={state.settings}
        viewport={state.viewport}
        selectedCount={state.selectedIds.length}
        canUndo={canUndo}
        canRedo={canRedo}
        isDirty={state.isDirty}
        isSaving={isSaving}
        onToolModeChange={actions.setToolMode}
        onUndo={actions.undo}
        onRedo={actions.redo}
        onCopy={actions.copy}
        onPaste={actions.paste}
        onDuplicate={actions.duplicate}
        onDelete={() => actions.removeObjects(state.selectedIds)}
        onToggleLock={handleToggleLock}
        onToggleVisibility={handleToggleVisibility}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onZoomReset={handleZoomReset}
        onFitToScreen={handleFitToScreen}
        onToggleGrid={actions.toggleGrid}
        onToggleSnap={actions.toggleSnap}
        onOpenBulkPanel={() => setIsBulkPanelOpen(true)}
        onSave={onSave ? handleSave : undefined}
      />

      {/* Canvas Container */}
      <div ref={containerRef} className="flex-1 relative overflow-hidden">
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          className="cursor-crosshair"
          style={{ backgroundColor: state.settings.backgroundColor }}
          onClick={handleCanvasClick}
          onWheel={handleWheel}
        >
          <defs>
            {gridPattern}
          </defs>

          {/* Transform group for zoom/pan */}
          <g transform={`translate(${panX}, ${panY}) scale(${zoom})`}>
            {/* Grid background */}
            {state.settings.showGrid && (
              <rect x={0} y={0} width={width} height={height} fill="url(#grid)" />
            )}

            {/* Canvas boundary */}
            <rect
              x={0}
              y={0}
              width={width}
              height={height}
              fill="none"
              stroke="#d1d5db"
              strokeWidth={1 / zoom}
            />

            {/* Objects */}
            {sortedObjects.map(obj => (
              <CanvasObjectRenderer
                key={obj.id}
                object={obj}
                isSelected={state.selectedIds.includes(obj.id)}
                zoom={zoom}
                onClick={handleObjectClick}
              />
            ))}

            {/* Bulk preview */}
            {state.bulkPreview && (
              <PreviewObjects objects={state.bulkPreview} zoom={zoom} />
            )}

            {/* Alignment guides */}
            <AlignmentGuides
              objects={sortedObjects}
              selectedIds={state.selectedIds}
              movingBounds={movingBounds}
              zoom={zoom}
            />

            {/* Selection box */}
            <SelectionBox
              isActive={state.toolMode === 'SELECT' && state.selectedIds.length === 0}
              zoom={zoom}
              panX={panX}
              panY={panY}
              onSelectionComplete={handleSelectionComplete}
            />

            {/* Transform handles */}
            <TransformHandles
              selectedObjects={selectedObjects}
              zoom={zoom}
              panX={panX}
              panY={panY}
              onMove={actions.moveObjects}
              onResize={actions.resizeObject}
              onRotate={actions.rotateObjects}
              snapToGrid={state.settings.snapToGrid}
              gridSize={state.settings.gridSize}
            />
          </g>
        </svg>

        {/* Bulk Seats Panel */}
        <BulkSeatsPanel
          isOpen={isBulkPanelOpen}
          onClose={() => setIsBulkPanelOpen(false)}
          onPreviewChange={handleBulkPreviewChange}
          onApply={handleBulkApply}
          canvasWidth={width}
          canvasHeight={height}
        />
      </div>
    </div>
  );
}

export default CanvasEditor;

