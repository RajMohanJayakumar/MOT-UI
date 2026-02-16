'use client';

/**
 * @mot/canvas - CanvasObjectRenderer Component
 * Renders individual canvas objects based on their type and shape
 */

import { memo } from 'react';
import { clsx } from 'clsx';
import type { CanvasObject } from '../core/types';

export interface CanvasObjectRendererProps {
  object: CanvasObject;
  isSelected: boolean;
  zoom: number;
  isPreview?: boolean;
  onClick?: (id: string, e: React.MouseEvent) => void;
}

function renderShape(obj: CanvasObject, isSelected: boolean, zoom: number, isPreview: boolean) {
  const strokeWidth = obj.strokeWidth / zoom;
  const selectionStroke = isSelected ? 2 / zoom : 0;
  const opacity = isPreview ? 0.5 : obj.opacity;

  const commonProps = {
    fill: obj.fill,
    stroke: obj.stroke,
    strokeWidth,
    opacity,
    style: {
      filter: isSelected ? 'drop-shadow(0 0 3px rgba(59, 130, 246, 0.5))' : undefined,
    },
  };

  switch (obj.shape) {
    case 'CIRCLE':
      return (
        <ellipse
          cx={obj.x + obj.width / 2}
          cy={obj.y + obj.height / 2}
          rx={obj.width / 2}
          ry={obj.height / 2}
          {...commonProps}
        />
      );

    case 'ELLIPSE':
      return (
        <ellipse
          cx={obj.x + obj.width / 2}
          cy={obj.y + obj.height / 2}
          rx={obj.width / 2}
          ry={obj.height / 2}
          {...commonProps}
        />
      );

    case 'RECTANGLE':
    default:
      return (
        <rect
          x={obj.x}
          y={obj.y}
          width={obj.width}
          height={obj.height}
          rx={4}
          ry={4}
          {...commonProps}
        />
      );
  }
}

function CanvasObjectRendererInner({
  object,
  isSelected,
  zoom,
  isPreview = false,
  onClick,
}: CanvasObjectRendererProps) {
  if (object.hidden && !isPreview) return null;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClick?.(object.id, e);
  };

  const transform = object.rotation
    ? `rotate(${object.rotation} ${object.x + object.width / 2} ${object.y + object.height / 2})`
    : undefined;

  return (
    <g
      transform={transform}
      onClick={handleClick}
      className={clsx(
        'cursor-pointer transition-opacity',
        object.locked && 'cursor-not-allowed opacity-70'
      )}
      data-object-id={object.id}
      data-object-type={object.type}
    >
      {/* Main shape */}
      {renderShape(object, isSelected, zoom, isPreview)}

      {/* Label */}
      {object.label && (
        <text
          x={object.x + object.width / 2}
          y={object.y + object.height / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={Math.min(12, object.width / 3) / zoom}
          fill={isSelected ? '#1d4ed8' : '#374151'}
          fontWeight={isSelected ? 600 : 500}
          pointerEvents="none"
          className="select-none"
        >
          {object.label}
        </text>
      )}

      {/* Selection indicator */}
      {isSelected && (
        <rect
          x={object.x - 2 / zoom}
          y={object.y - 2 / zoom}
          width={object.width + 4 / zoom}
          height={object.height + 4 / zoom}
          fill="none"
          stroke="#3b82f6"
          strokeWidth={2 / zoom}
          strokeDasharray={`${4 / zoom} ${2 / zoom}`}
          rx={6}
          ry={6}
          pointerEvents="none"
        />
      )}

      {/* Lock indicator */}
      {object.locked && (
        <text
          x={object.x + object.width - 8 / zoom}
          y={object.y + 12 / zoom}
          fontSize={10 / zoom}
          fill="#6b7280"
          pointerEvents="none"
        >
          🔒
        </text>
      )}
    </g>
  );
}

export const CanvasObjectRenderer = memo(CanvasObjectRendererInner);
export default CanvasObjectRenderer;

