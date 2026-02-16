'use client';

/**
 * @mot/canvas - AlignmentGuides Component
 * Renders alignment guide lines during object movement
 */

import { memo, useMemo } from 'react';
import type { CanvasObject, SelectionBounds } from '../core/types';
import { getAlignmentGuides } from '../utils/alignment';

export interface AlignmentGuidesProps {
  objects: CanvasObject[];
  selectedIds: string[];
  movingBounds: SelectionBounds | null;
  zoom: number;
}

function AlignmentGuidesInner({
  objects,
  selectedIds,
  movingBounds,
  zoom,
}: AlignmentGuidesProps) {
  const guides = useMemo(() => {
    if (!movingBounds) return [];

    const staticObjects = objects.filter(obj => !selectedIds.includes(obj.id));
    return getAlignmentGuides(movingBounds, staticObjects, 10);
  }, [objects, selectedIds, movingBounds]);

  if (guides.length === 0) return null;

  return (
    <g pointerEvents="none">
      {guides.map((guide, index) => (
        <line
          key={`${guide.type}-${guide.position}-${index}`}
          x1={guide.type === 'vertical' ? guide.position : guide.start}
          y1={guide.type === 'horizontal' ? guide.position : guide.start}
          x2={guide.type === 'vertical' ? guide.position : guide.end}
          y2={guide.type === 'horizontal' ? guide.position : guide.end}
          stroke="#f43f5e"
          strokeWidth={1 / zoom}
          strokeDasharray={`${4 / zoom} ${2 / zoom}`}
        />
      ))}
    </g>
  );
}

export const AlignmentGuides = memo(AlignmentGuidesInner);
export default AlignmentGuides;

