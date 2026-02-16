'use client';

/**
 * Selection Box Component
 * Handles marquee selection (click and drag to select multiple objects)
 */

import { useState, useCallback, useRef } from 'react';
import type { SelectionBounds } from './types';

interface SelectionBoxProps {
  isActive: boolean;
  zoom: number;
  panX: number;
  panY: number;
  onSelectionComplete: (_rect: SelectionBounds) => void;
}

interface DragState {
  isDragging: boolean;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

export function SelectionBox({
  isActive,
  zoom,
  panX,
  panY,
  onSelectionComplete,
}: SelectionBoxProps) {
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
  });

  const containerRef = useRef<SVGGElement>(null);

  const getCanvasCoords = useCallback((e: React.MouseEvent | MouseEvent) => {
    const svg = (e.target as SVGElement).ownerSVGElement;
    if (!svg) return { x: 0, y: 0 };

    const rect = svg.getBoundingClientRect();
    const x = (e.clientX - rect.left - panX) / zoom;
    const y = (e.clientY - rect.top - panY) / zoom;
    return { x, y };
  }, [zoom, panX, panY]);

  const handleMouseDown = useCallback((e: React.MouseEvent<SVGRectElement>) => {
    if (!isActive || e.button !== 0) return;
    
    const coords = getCanvasCoords(e);
    setDragState({
      isDragging: true,
      startX: coords.x,
      startY: coords.y,
      currentX: coords.x,
      currentY: coords.y,
    });
  }, [isActive, getCanvasCoords]);

  const handleMouseMove = useCallback((e: React.MouseEvent<SVGRectElement>) => {
    if (!dragState.isDragging) return;
    
    const coords = getCanvasCoords(e);
    setDragState(prev => ({
      ...prev,
      currentX: coords.x,
      currentY: coords.y,
    }));
  }, [dragState.isDragging, getCanvasCoords]);

  const handleMouseUp = useCallback(() => {
    if (!dragState.isDragging) return;

    const x = Math.min(dragState.startX, dragState.currentX);
    const y = Math.min(dragState.startY, dragState.currentY);
    const width = Math.abs(dragState.currentX - dragState.startX);
    const height = Math.abs(dragState.currentY - dragState.startY);

    // Only trigger selection if the box is large enough
    if (width > 5 && height > 5) {
      onSelectionComplete({ x, y, width, height });
    }

    setDragState({
      isDragging: false,
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
    });
  }, [dragState, onSelectionComplete]);

  const selectionRect = dragState.isDragging ? {
    x: Math.min(dragState.startX, dragState.currentX),
    y: Math.min(dragState.startY, dragState.currentY),
    width: Math.abs(dragState.currentX - dragState.startX),
    height: Math.abs(dragState.currentY - dragState.startY),
  } : null;

  return (
    <g ref={containerRef}>
      {/* Invisible overlay to capture mouse events */}
      {isActive && (
        <rect
          x={-10000}
          y={-10000}
          width={20000}
          height={20000}
          fill="transparent"
          style={{ cursor: 'crosshair' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      )}

      {/* Selection rectangle */}
      {selectionRect && (
        <rect
          x={selectionRect.x}
          y={selectionRect.y}
          width={selectionRect.width}
          height={selectionRect.height}
          fill="rgba(59, 130, 246, 0.1)"
          stroke="#3b82f6"
          strokeWidth={1 / zoom}
          strokeDasharray={`${4 / zoom} ${2 / zoom}`}
          pointerEvents="none"
        />
      )}
    </g>
  );
}

export default SelectionBox;

