'use client';

/**
 * @mot/canvas - TransformHandles Component
 * Renders resize and rotation handles for selected objects with touch support
 */

import { memo, useCallback, useRef, useState } from 'react';
import type { CanvasObject, Point } from '../core/types';
import { getSelectionBounds } from '../utils/geometry';
import { snapToGrid } from '../utils/geometry';

export interface TransformHandlesProps {
  selectedObjects: CanvasObject[];
  zoom: number;
  onMove: (deltaX: number, deltaY: number) => void;
  onResize: (id: string, width: number, height: number, x?: number, y?: number) => void;
  onRotate: (rotation: number) => void;
  snapToGrid?: boolean;
  gridSize?: number;
}

type HandleType = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate' | 'move';

const HANDLE_SIZE = 10;
const ROTATION_HANDLE_OFFSET = 25;

function TransformHandlesInner({
  selectedObjects,
  zoom,
  onMove,
  onResize,
  onRotate,
  snapToGrid: shouldSnap = false,
  gridSize = 20,
}: TransformHandlesProps) {
  const bounds = getSelectionBounds(selectedObjects);
  const [activeHandle, setActiveHandle] = useState<HandleType | null>(null);
  const startRef = useRef<{ x: number; y: number; bounds: typeof bounds } | null>(null);

  if (!bounds || selectedObjects.length === 0) return null;

  const hs = HANDLE_SIZE / zoom;
  const { x, y, width, height } = bounds;

  const handlePointerDown = (handle: HandleType) => (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveHandle(handle);
    startRef.current = { x: e.clientX, y: e.clientY, bounds: { ...bounds } };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activeHandle || !startRef.current) return;

    const dx = (e.clientX - startRef.current.x) / zoom;
    const dy = (e.clientY - startRef.current.y) / zoom;

    if (activeHandle === 'move') {
      const snapDx = shouldSnap ? snapToGrid(dx, gridSize) : dx;
      const snapDy = shouldSnap ? snapToGrid(dy, gridSize) : dy;
      onMove(snapDx, snapDy);
      startRef.current.x = e.clientX;
      startRef.current.y = e.clientY;
    } else if (activeHandle === 'rotate') {
      const centerX = x + width / 2;
      const centerY = y + height / 2;
      const angle = Math.atan2(e.clientY / zoom - centerY, e.clientX / zoom - centerX);
      const degrees = (angle * 180) / Math.PI + 90;
      onRotate(degrees);
    } else if (selectedObjects.length === 1) {
      const obj = selectedObjects[0];
      let newWidth = obj.width;
      let newHeight = obj.height;
      let newX = obj.x;
      let newY = obj.y;

      switch (activeHandle) {
        case 'e':
          newWidth = Math.max(20, obj.width + dx);
          break;
        case 'w':
          newWidth = Math.max(20, obj.width - dx);
          newX = obj.x + dx;
          break;
        case 's':
          newHeight = Math.max(20, obj.height + dy);
          break;
        case 'n':
          newHeight = Math.max(20, obj.height - dy);
          newY = obj.y + dy;
          break;
        case 'se':
          newWidth = Math.max(20, obj.width + dx);
          newHeight = Math.max(20, obj.height + dy);
          break;
        case 'sw':
          newWidth = Math.max(20, obj.width - dx);
          newHeight = Math.max(20, obj.height + dy);
          newX = obj.x + dx;
          break;
        case 'ne':
          newWidth = Math.max(20, obj.width + dx);
          newHeight = Math.max(20, obj.height - dy);
          newY = obj.y + dy;
          break;
        case 'nw':
          newWidth = Math.max(20, obj.width - dx);
          newHeight = Math.max(20, obj.height - dy);
          newX = obj.x + dx;
          newY = obj.y + dy;
          break;
      }

      if (shouldSnap) {
        newWidth = snapToGrid(newWidth, gridSize);
        newHeight = snapToGrid(newHeight, gridSize);
        newX = snapToGrid(newX, gridSize);
        newY = snapToGrid(newY, gridSize);
      }

      onResize(obj.id, newWidth, newHeight, newX, newY);
      startRef.current.x = e.clientX;
      startRef.current.y = e.clientY;
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setActiveHandle(null);
    startRef.current = null;
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  };

  const handleStyle = {
    fill: '#ffffff',
    stroke: '#3b82f6',
    strokeWidth: 1.5 / zoom,
    cursor: 'pointer',
  };

  const handles: Array<{ type: HandleType; cx: number; cy: number; cursor: string }> = [
    { type: 'nw', cx: x, cy: y, cursor: 'nwse-resize' },
    { type: 'n', cx: x + width / 2, cy: y, cursor: 'ns-resize' },
    { type: 'ne', cx: x + width, cy: y, cursor: 'nesw-resize' },
    { type: 'e', cx: x + width, cy: y + height / 2, cursor: 'ew-resize' },
    { type: 'se', cx: x + width, cy: y + height, cursor: 'nwse-resize' },
    { type: 's', cx: x + width / 2, cy: y + height, cursor: 'ns-resize' },
    { type: 'sw', cx: x, cy: y + height, cursor: 'nesw-resize' },
    { type: 'w', cx: x, cy: y + height / 2, cursor: 'ew-resize' },
  ];

  return (
    <g onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}>
      {/* Bounding box */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="none"
        stroke="#3b82f6"
        strokeWidth={1 / zoom}
        pointerEvents="none"
      />

      {/* Move handle (center) */}
      <rect
        x={x + width / 2 - hs}
        y={y + height / 2 - hs}
        width={hs * 2}
        height={hs * 2}
        {...handleStyle}
        cursor="move"
        onPointerDown={handlePointerDown('move')}
      />

      {/* Resize handles */}
      {handles.map(({ type, cx, cy, cursor }) => (
        <rect
          key={type}
          x={cx - hs / 2}
          y={cy - hs / 2}
          width={hs}
          height={hs}
          {...handleStyle}
          cursor={cursor}
          onPointerDown={handlePointerDown(type)}
        />
      ))}

      {/* Rotation handle */}
      <g>
        <line
          x1={x + width / 2}
          y1={y}
          x2={x + width / 2}
          y2={y - ROTATION_HANDLE_OFFSET / zoom}
          stroke="#3b82f6"
          strokeWidth={1 / zoom}
        />
        <circle
          cx={x + width / 2}
          cy={y - ROTATION_HANDLE_OFFSET / zoom}
          r={hs / 2}
          {...handleStyle}
          cursor="grab"
          onPointerDown={handlePointerDown('rotate')}
        />
      </g>
    </g>
  );
}

export const TransformHandles = memo(TransformHandlesInner);
export default TransformHandles;

