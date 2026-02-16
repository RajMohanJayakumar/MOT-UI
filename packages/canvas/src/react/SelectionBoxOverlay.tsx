'use client';

/**
 * @mot/canvas - SelectionBoxOverlay Component
 * Renders the selection rectangle during drag selection
 */

import { memo } from 'react';
import type { SelectionBounds } from '../core/types';

export interface SelectionBoxOverlayProps {
  bounds: SelectionBounds;
  zoom: number;
}

function SelectionBoxOverlayInner({ bounds, zoom }: SelectionBoxOverlayProps) {
  return (
    <rect
      x={bounds.x}
      y={bounds.y}
      width={bounds.width}
      height={bounds.height}
      fill="rgba(59, 130, 246, 0.1)"
      stroke="#3b82f6"
      strokeWidth={1 / zoom}
      strokeDasharray={`${4 / zoom} ${2 / zoom}`}
      pointerEvents="none"
    />
  );
}

export const SelectionBoxOverlay = memo(SelectionBoxOverlayInner);
export default SelectionBoxOverlay;

