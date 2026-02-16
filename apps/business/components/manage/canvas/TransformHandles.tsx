'use client';

/**
 * Transform Handles Component
 * Provides resize and rotate handles for selected objects
 */

import { useState, useRef, useEffect } from 'react';
import type { CanvasObject, ResizeAnchor, SelectionBounds } from './types';
import { getSelectionBounds } from './types';

interface TransformHandlesProps {
  selectedObjects: CanvasObject[];
  zoom: number;
  panX: number;
  panY: number;
  onMove: (_ids: string[], _deltaX: number, _deltaY: number) => void;
  onResize: (_id: string, _width: number, _height: number, _x: number, _y: number) => void;
  onRotate?: (_ids: string[], _angle: number) => void;
  snapToGrid?: boolean;
  gridSize?: number;
}

interface DragState {
  type: 'move' | 'resize' | 'rotate' | null;
  anchor?: ResizeAnchor;
  startX: number;
  startY: number;
  startBounds: SelectionBounds | null;
  startRotation?: number;
}

const HANDLE_SIZE = 8;
const ROTATION_HANDLE_OFFSET = 24;

const RESIZE_ANCHORS: { anchor: ResizeAnchor; cursor: string }[] = [
  { anchor: 'nw', cursor: 'nwse-resize' },
  { anchor: 'n', cursor: 'ns-resize' },
  { anchor: 'ne', cursor: 'nesw-resize' },
  { anchor: 'e', cursor: 'ew-resize' },
  { anchor: 'se', cursor: 'nwse-resize' },
  { anchor: 's', cursor: 'ns-resize' },
  { anchor: 'sw', cursor: 'nesw-resize' },
  { anchor: 'w', cursor: 'ew-resize' },
];

function getAnchorPosition(bounds: SelectionBounds, anchor: ResizeAnchor, handleSize: number) {
  const { x, y, width, height } = bounds;
  const half = handleSize / 2;

  switch (anchor) {
    case 'nw': return { x: x - half, y: y - half };
    case 'n': return { x: x + width / 2 - half, y: y - half };
    case 'ne': return { x: x + width - half, y: y - half };
    case 'e': return { x: x + width - half, y: y + height / 2 - half };
    case 'se': return { x: x + width - half, y: y + height - half };
    case 's': return { x: x + width / 2 - half, y: y + height - half };
    case 'sw': return { x: x - half, y: y + height - half };
    case 'w': return { x: x - half, y: y + height / 2 - half };
  }
}

export function TransformHandles({
  selectedObjects,
  zoom,
  panX,
  panY,
  onMove,
  onResize,
  onRotate,
  snapToGrid = true,
  gridSize = 20,
}: TransformHandlesProps) {
  const [dragState, setDragState] = useState<DragState>({
    type: null,
    startX: 0,
    startY: 0,
    startBounds: null,
  });

  const containerRef = useRef<SVGGElement>(null);
  const bounds = getSelectionBounds(selectedObjects);

  const handleSize = bounds ? HANDLE_SIZE / zoom : 0;
  const strokeWidth = bounds ? 1 / zoom : 0;

  const getCanvasCoords = (e: MouseEvent | React.MouseEvent) => {
    const svg = containerRef.current?.ownerSVGElement;
    if (!svg) return { x: 0, y: 0 };

    const rect = svg.getBoundingClientRect();
    const x = (e.clientX - rect.left - panX) / zoom;
    const y = (e.clientY - rect.top - panY) / zoom;
    return { x, y };
  };

  const snap = (value: number) => {
    if (!snapToGrid) return value;
    return Math.round(value / gridSize) * gridSize;
  };

  // Effect for drag handling - must be before any early returns
  useEffect(() => {
    if (!dragState.type || !bounds) return;

    const handleMouseMove = (e: MouseEvent) => {
      const coords = getCanvasCoords(e);
      const { startX, startY, startBounds, anchor } = dragState;
      if (!startBounds) return;

      if (dragState.type === 'move') {
        const deltaX = snap(coords.x - startX);
        const deltaY = snap(coords.y - startY);
        if (deltaX !== 0 || deltaY !== 0) {
          onMove(selectedObjects.map(o => o.id), deltaX, deltaY);
          setDragState(prev => ({ ...prev, startX: startX + deltaX, startY: startY + deltaY }));
        }
      } else if (dragState.type === 'resize' && anchor && selectedObjects.length === 1) {
        const obj = selectedObjects[0];
        let newX = obj.x, newY = obj.y, newWidth = obj.width, newHeight = obj.height;
        const dx = coords.x - startX;
        const dy = coords.y - startY;

        // Calculate new dimensions based on anchor
        if (anchor.includes('e')) { newWidth = snap(startBounds.width + dx); }
        if (anchor.includes('w')) { newWidth = snap(startBounds.width - dx); newX = snap(startBounds.x + dx); }
        if (anchor.includes('s')) { newHeight = snap(startBounds.height + dy); }
        if (anchor.includes('n')) { newHeight = snap(startBounds.height - dy); newY = snap(startBounds.y + dy); }

        // Ensure minimum size
        newWidth = Math.max(20, newWidth);
        newHeight = Math.max(20, newHeight);

        onResize(obj.id, newWidth, newHeight, newX, newY);
      }
    };

    const handleMouseUp = () => {
      setDragState({ type: null, startX: 0, startY: 0, startBounds: null });
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragState, selectedObjects, onMove, onResize, onRotate, snapToGrid, gridSize, zoom, panX, panY]);

  // Early return after all hooks
  if (!bounds || selectedObjects.length === 0) return null;

  const handleMoveStart = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    const coords = getCanvasCoords(e);
    setDragState({
      type: 'move',
      startX: coords.x,
      startY: coords.y,
      startBounds: { ...bounds },
    });
  };

  const handleResizeStart = (e: React.MouseEvent, anchor: ResizeAnchor) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    const coords = getCanvasCoords(e);
    setDragState({
      type: 'resize',
      anchor,
      startX: coords.x,
      startY: coords.y,
      startBounds: { ...bounds },
    });
  };

  const handleRotateStart = (e: React.MouseEvent) => {
    if (e.button !== 0 || !onRotate) return;
    e.stopPropagation();

    const coords = getCanvasCoords(e);
    const centerX = bounds.x + bounds.width / 2;
    const centerY = bounds.y + bounds.height / 2;
    const startAngle = Math.atan2(coords.y - centerY, coords.x - centerX);

    setDragState({
      type: 'rotate',
      startX: coords.x,
      startY: coords.y,
      startBounds: { ...bounds },
      startRotation: startAngle,
    });
  };

  const canResize = selectedObjects.length === 1;

  return (
    <g ref={containerRef}>
      {/* Selection bounding box */}
      <rect
        x={bounds.x}
        y={bounds.y}
        width={bounds.width}
        height={bounds.height}
        fill="transparent"
        stroke="#3b82f6"
        strokeWidth={strokeWidth}
        strokeDasharray={selectedObjects.length > 1 ? `${4 / zoom} ${2 / zoom}` : 'none'}
        style={{ cursor: 'move' }}
        onMouseDown={handleMoveStart}
      />

      {/* Resize handles (only for single selection) */}
      {canResize && RESIZE_ANCHORS.map(({ anchor, cursor }) => {
        const pos = getAnchorPosition(bounds, anchor, handleSize);
        return (
          <rect
            key={anchor}
            x={pos.x}
            y={pos.y}
            width={handleSize}
            height={handleSize}
            fill="white"
            stroke="#3b82f6"
            strokeWidth={strokeWidth}
            style={{ cursor }}
            onMouseDown={(e) => handleResizeStart(e, anchor)}
          />
        );
      })}

      {/* Rotation handle */}
      {onRotate && canResize && (
        <>
          <line
            x1={bounds.x + bounds.width / 2}
            y1={bounds.y}
            x2={bounds.x + bounds.width / 2}
            y2={bounds.y - ROTATION_HANDLE_OFFSET / zoom}
            stroke="#3b82f6"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={bounds.x + bounds.width / 2}
            cy={bounds.y - ROTATION_HANDLE_OFFSET / zoom}
            r={handleSize / 2}
            fill="white"
            stroke="#3b82f6"
            strokeWidth={strokeWidth}
            style={{ cursor: 'grab' }}
            onMouseDown={handleRotateStart}
          />
        </>
      )}

      {/* Multi-selection info */}
      {selectedObjects.length > 1 && (
        <text
          x={bounds.x + bounds.width / 2}
          y={bounds.y - 8 / zoom}
          textAnchor="middle"
          fontSize={12 / zoom}
          fill="#3b82f6"
          fontWeight="500"
        >
          {selectedObjects.length} selected
        </text>
      )}
    </g>
  );
}

export default TransformHandles;

