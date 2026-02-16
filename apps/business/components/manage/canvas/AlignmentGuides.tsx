'use client';

/**
 * Alignment Guides Component
 * Shows snap guides when moving/resizing objects
 */

import { useMemo } from 'react';
import type { CanvasObject, AlignmentGuide, SelectionBounds } from './types';
import { getObjectBounds } from './types';

interface AlignmentGuidesProps {
  objects: CanvasObject[];
  selectedIds: string[];
  movingBounds: SelectionBounds | null;
  zoom: number;
  snapThreshold?: number;
}

interface SnapResult {
  guides: AlignmentGuide[];
  snapX: number | null;
  snapY: number | null;
}

export function calculateSnapGuides(
  objects: CanvasObject[],
  selectedIds: string[],
  movingBounds: SelectionBounds,
  threshold: number = 5
): SnapResult {
  const guides: AlignmentGuide[] = [];
  let snapX: number | null = null;
  let snapY: number | null = null;

  // Get bounds of non-selected objects
  const otherObjects = objects.filter(obj => !selectedIds.includes(obj.id) && !obj.hidden);
  
  // Key positions of the moving object
  const movingLeft = movingBounds.x;
  const movingRight = movingBounds.x + movingBounds.width;
  const movingCenterX = movingBounds.x + movingBounds.width / 2;
  const movingTop = movingBounds.y;
  const movingBottom = movingBounds.y + movingBounds.height;
  const movingCenterY = movingBounds.y + movingBounds.height / 2;

  for (const obj of otherObjects) {
    const bounds = getObjectBounds(obj);
    const objLeft = bounds.x;
    const objRight = bounds.x + bounds.width;
    const objCenterX = bounds.x + bounds.width / 2;
    const objTop = bounds.y;
    const objBottom = bounds.y + bounds.height;
    const objCenterY = bounds.y + bounds.height / 2;

    // Vertical guides (X alignment)
    const xChecks = [
      { moving: movingLeft, target: objLeft },
      { moving: movingLeft, target: objRight },
      { moving: movingRight, target: objLeft },
      { moving: movingRight, target: objRight },
      { moving: movingCenterX, target: objCenterX },
    ];

    for (const { moving, target } of xChecks) {
      if (Math.abs(moving - target) < threshold) {
        if (snapX === null || Math.abs(moving - target) < Math.abs(moving - snapX)) {
          snapX = target;
        }
        guides.push({
          type: 'vertical',
          position: target,
          start: Math.min(movingTop, objTop) - 20,
          end: Math.max(movingBottom, objBottom) + 20,
        });
      }
    }

    // Horizontal guides (Y alignment)
    const yChecks = [
      { moving: movingTop, target: objTop },
      { moving: movingTop, target: objBottom },
      { moving: movingBottom, target: objTop },
      { moving: movingBottom, target: objBottom },
      { moving: movingCenterY, target: objCenterY },
    ];

    for (const { moving, target } of yChecks) {
      if (Math.abs(moving - target) < threshold) {
        if (snapY === null || Math.abs(moving - target) < Math.abs(moving - snapY)) {
          snapY = target;
        }
        guides.push({
          type: 'horizontal',
          position: target,
          start: Math.min(movingLeft, objLeft) - 20,
          end: Math.max(movingRight, objRight) + 20,
        });
      }
    }
  }

  // Deduplicate guides
  const uniqueGuides = guides.filter((guide, index, self) =>
    index === self.findIndex(g => 
      g.type === guide.type && 
      Math.abs(g.position - guide.position) < 1
    )
  );

  return { guides: uniqueGuides, snapX, snapY };
}

export function AlignmentGuides({
  objects,
  selectedIds,
  movingBounds,
  zoom,
  snapThreshold = 5,
}: AlignmentGuidesProps) {
  const { guides } = useMemo(() => {
    if (!movingBounds) return { guides: [], snapX: null, snapY: null };
    return calculateSnapGuides(objects, selectedIds, movingBounds, snapThreshold);
  }, [objects, selectedIds, movingBounds, snapThreshold]);

  if (!movingBounds || guides.length === 0) return null;

  const strokeWidth = 1 / zoom;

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
          strokeWidth={strokeWidth}
          strokeDasharray={`${4 / zoom} ${2 / zoom}`}
        />
      ))}
    </g>
  );
}

export default AlignmentGuides;

