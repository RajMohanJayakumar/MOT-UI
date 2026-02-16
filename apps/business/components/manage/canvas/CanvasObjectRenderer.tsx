'use client';

/**
 * Canvas Object Renderer
 * Renders different shapes for different object types with proper visual styling
 */

import { memo, useCallback } from 'react';
import type { CanvasObject } from './types';

interface CanvasObjectRendererProps {
  object: CanvasObject;
  isSelected: boolean;
  isPreview?: boolean;
  zoom: number;
  onClick?: (_id: string, _e: React.MouseEvent) => void;
  onDoubleClick?: (_id: string) => void;
}

interface ShapeProps {
  object: CanvasObject;
  isSelected: boolean;
  isPreview: boolean;
  zoom: number;
}

// ============================================
// Type-specific Shape Components
// ============================================

/** Seat Shape: Circle with chair-like styling */
function SeatShape({ object, isSelected, isPreview, zoom }: ShapeProps) {
  const { x, y, width, height, fillColor, strokeColor, strokeWidth } = object;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const r = Math.min(width, height) / 2;

  return (
    <g>
      {/* Chair back (arc) */}
      <path
        d={`M ${cx - r * 0.7} ${cy - r * 0.3}
            A ${r * 0.9} ${r * 0.9} 0 0 1 ${cx + r * 0.7} ${cy - r * 0.3}`}
        fill="none"
        stroke={isSelected ? '#3b82f6' : strokeColor}
        strokeWidth={(strokeWidth + 2) / zoom}
        strokeLinecap="round"
      />
      {/* Seat cushion */}
      <ellipse
        cx={cx}
        cy={cy + r * 0.1}
        rx={r * 0.8}
        ry={r * 0.7}
        fill={isPreview ? `${fillColor}80` : fillColor}
        stroke={isSelected ? '#3b82f6' : strokeColor}
        strokeWidth={isSelected ? 2 / zoom : strokeWidth}
      />
    </g>
  );
}

/** Table Shape: Rounded rectangle with surface effect */
function TableShape({ object, isSelected, isPreview, zoom }: ShapeProps) {
  const { x, y, width, height, fillColor, strokeColor, strokeWidth } = object;
  const rx = Math.min(8, width / 6);

  return (
    <g>
      {/* Table shadow */}
      <rect
        x={x + 2}
        y={y + 2}
        width={width}
        height={height}
        rx={rx}
        fill="rgba(0,0,0,0.15)"
      />
      {/* Table surface */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={rx}
        fill={isPreview ? `${fillColor}80` : fillColor}
        stroke={isSelected ? '#3b82f6' : strokeColor}
        strokeWidth={isSelected ? 2.5 / zoom : strokeWidth}
      />
      {/* Table highlight */}
      <rect
        x={x + 3}
        y={y + 3}
        width={width - 6}
        height={height / 3}
        rx={rx - 1}
        fill="rgba(255,255,255,0.2)"
      />
    </g>
  );
}

/** Counter Shape: Long rectangle with counter styling */
function CounterShape({ object, isSelected, isPreview, zoom }: ShapeProps) {
  const { x, y, width, height, fillColor, strokeColor, strokeWidth } = object;

  return (
    <g>
      {/* Counter base */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={2}
        fill={isPreview ? `${fillColor}80` : fillColor}
        stroke={isSelected ? '#3b82f6' : strokeColor}
        strokeWidth={isSelected ? 2 / zoom : strokeWidth}
      />
      {/* Counter top edge */}
      <rect
        x={x}
        y={y}
        width={width}
        height={4}
        rx={2}
        fill="rgba(255,255,255,0.3)"
      />
      {/* Seat indicator lines */}
      {Array.from({ length: Math.floor(width / 25) }).map((_, i) => (
        <line
          key={i}
          x1={x + 15 + i * 25}
          y1={y + height - 4}
          x2={x + 15 + i * 25}
          y2={y + height + 8}
          stroke={strokeColor}
          strokeWidth={2 / zoom}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

/** Room Shape: Rectangle with door indicator */
function RoomShape({ object, isSelected, isPreview, zoom }: ShapeProps) {
  const { x, y, width, height, fillColor, strokeColor, strokeWidth } = object;

  return (
    <g>
      {/* Room walls */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={0}
        fill={isPreview ? `${fillColor}80` : fillColor}
        stroke={isSelected ? '#3b82f6' : strokeColor}
        strokeWidth={isSelected ? 3 / zoom : strokeWidth + 1}
      />
      {/* Door indicator */}
      <rect
        x={x + width / 2 - 10}
        y={y + height - 3}
        width={20}
        height={6}
        fill={strokeColor}
        rx={1}
      />
      {/* Room number circle */}
      <circle
        cx={x + width / 2}
        cy={y + height / 2}
        r={Math.min(width, height) / 4}
        fill="rgba(255,255,255,0.3)"
        stroke="rgba(255,255,255,0.5)"
        strokeWidth={1}
      />
    </g>
  );
}

/** Chair Shape: Simple circle like a stool */
function ChairShape({ object, isSelected, isPreview, zoom }: ShapeProps) {
  const { x, y, width, height, fillColor, strokeColor, strokeWidth } = object;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const r = Math.min(width, height) / 2;

  return (
    <g>
      {/* Stool shadow */}
      <ellipse
        cx={cx + 1}
        cy={cy + r + 3}
        rx={r * 0.6}
        ry={r * 0.2}
        fill="rgba(0,0,0,0.2)"
      />
      {/* Stool seat */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={isPreview ? `${fillColor}80` : fillColor}
        stroke={isSelected ? '#3b82f6' : strokeColor}
        strokeWidth={isSelected ? 2 / zoom : strokeWidth}
      />
      {/* Highlight */}
      <circle
        cx={cx - r * 0.3}
        cy={cy - r * 0.3}
        r={r * 0.25}
        fill="rgba(255,255,255,0.3)"
      />
    </g>
  );
}

/** Generic Shape: Basic circle */
function GenericShape({ object, isSelected, isPreview, zoom }: ShapeProps) {
  const { x, y, width, height, fillColor, strokeColor, strokeWidth } = object;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const r = Math.min(width, height) / 2;

  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill={isPreview ? `${fillColor}80` : fillColor}
      stroke={isSelected ? '#3b82f6' : strokeColor}
      strokeWidth={isSelected ? 2 / zoom : strokeWidth}
      strokeDasharray={isSelected ? undefined : '3,2'}
    />
  );
}

// ============================================
// Fallback Shape Renderers
// ============================================

function RectShape({ object, isSelected, isPreview, zoom }: ShapeProps) {
  const { x, y, width, height, fillColor, strokeColor, strokeWidth, cornerRadius } = object;

  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      rx={cornerRadius || 4}
      ry={cornerRadius || 4}
      fill={isPreview ? `${fillColor}80` : fillColor}
      stroke={isSelected ? '#3b82f6' : strokeColor}
      strokeWidth={isSelected ? 2 / zoom : strokeWidth}
      style={{ transition: 'stroke 0.15s, stroke-width 0.15s' }}
    />
  );
}

function CircleShape({ object, isSelected, isPreview, zoom }: ShapeProps) {
  const { x, y, width, height, fillColor, strokeColor, strokeWidth } = object;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const rx = width / 2;
  const ry = height / 2;

  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      fill={isPreview ? `${fillColor}80` : fillColor}
      stroke={isSelected ? '#3b82f6' : strokeColor}
      strokeWidth={isSelected ? 2 / zoom : strokeWidth}
      style={{ transition: 'stroke 0.15s, stroke-width 0.15s' }}
    />
  );
}

function PolygonShape({ object, isSelected, isPreview, zoom }: ShapeProps) {
  const { x, y, width, height, fillColor, strokeColor, strokeWidth, polygonPoints } = object;

  const points = polygonPoints || generateHexagonPoints(x, y, width, height);
  const pointsStr = points.map(p => `${p[0]},${p[1]}`).join(' ');

  return (
    <polygon
      points={pointsStr}
      fill={isPreview ? `${fillColor}80` : fillColor}
      stroke={isSelected ? '#3b82f6' : strokeColor}
      strokeWidth={isSelected ? 2 / zoom : strokeWidth}
      style={{ transition: 'stroke 0.15s, stroke-width 0.15s' }}
    />
  );
}

function generateHexagonPoints(x: number, y: number, width: number, height: number): number[][] {
  const cx = x + width / 2;
  const cy = y + height / 2;
  const rx = width / 2;
  const ry = height / 2;

  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
  });
}

// ============================================
// Label Renderer
// ============================================

function ObjectLabel({ object, zoom }: { object: CanvasObject; zoom: number }) {
  const { x, y, width, height, label, type } = object;
  if (!label) return null;

  const fontSize = Math.min(12, Math.max(8, Math.min(width, height) * 0.4)) / zoom;
  const cx = x + width / 2;
  const cy = y + height / 2;

  // For seats, show just the number/label
  // For tables/zones, show type + label
  const displayLabel = type === 'SEAT' ? label : label;

  return (
    <text
      x={cx}
      y={cy}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={fontSize * zoom}
      fontWeight="500"
      fill="white"
      style={{ 
        pointerEvents: 'none',
        textShadow: '0 1px 2px rgba(0,0,0,0.3)',
        userSelect: 'none',
      }}
    >
      {displayLabel}
    </text>
  );
}

// ============================================
// Status Indicator
// ============================================

function StatusIndicator({ object, zoom }: { object: CanvasObject; zoom: number }) {
  const { x, y, width, status } = object;
  if (!status || status === 'available') return null;

  const indicatorSize = 8 / zoom;
  const colors: Record<string, string> = {
    occupied: '#ef4444',
    reserved: '#f59e0b',
    disabled: '#6b7280',
    maintenance: '#8b5cf6',
  };

  return (
    <circle
      cx={x + width - indicatorSize / 2}
      cy={y + indicatorSize / 2}
      r={indicatorSize / 2}
      fill={colors[status] || '#6b7280'}
      stroke="white"
      strokeWidth={1 / zoom}
    />
  );
}

// ============================================
// Main Component
// ============================================

/**
 * Get the appropriate shape component based on object type and station kind
 * Uses type-specific shapes for better visual distinction
 */
function getShapeComponent(object: CanvasObject) {
  const { type, stationKind, shape } = object;

  // First check by station kind (more specific)
  if (stationKind) {
    switch (stationKind) {
      case 'seat': return SeatShape;
      case 'chair': return ChairShape;
      case 'table': return TableShape;
      case 'counter': return CounterShape;
      case 'room': return RoomShape;
      case 'generic': return GenericShape;
    }
  }

  // Then check by object type
  switch (type) {
    case 'SEAT': return SeatShape;
    case 'TABLE': return TableShape;
    case 'COUNTER': return CounterShape;
    case 'ZONE': return RoomShape;
    case 'ROOM': return RoomShape;
    case 'GENERIC': return GenericShape;
    default:
      // Fall back to shape-based rendering
      switch (shape) {
        case 'CIRCLE': return CircleShape;
        case 'ELLIPSE': return CircleShape;
        case 'POLYGON': return PolygonShape;
        case 'RECTANGLE':
        default: return RectShape;
      }
  }
}

export const CanvasObjectRenderer = memo(function CanvasObjectRenderer({
  object,
  isSelected,
  isPreview = false,
  zoom,
  onClick,
  onDoubleClick,
}: CanvasObjectRendererProps) {
  const { id, x, y, width, height, rotation, hidden, locked } = object;

  const handleClick = useCallback((e: React.MouseEvent) => {
    if (locked) return;
    onClick?.(id, e);
  }, [id, locked, onClick]);

  const handleDoubleClick = useCallback(() => {
    if (locked) return;
    onDoubleClick?.(id);
  }, [id, locked, onDoubleClick]);

  if (hidden) return null;

  const ShapeComponent = getShapeComponent(object);
  const transform = rotation ? `rotate(${rotation} ${x + width / 2} ${y + height / 2})` : undefined;

  return (
    <g
      transform={transform}
      style={{
        cursor: locked ? 'not-allowed' : 'pointer',
        opacity: locked ? 0.6 : 1,
      }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      <ShapeComponent
        object={object}
        isSelected={isSelected}
        isPreview={isPreview}
        zoom={zoom}
      />
      <ObjectLabel object={object} zoom={zoom} />
      <StatusIndicator object={object} zoom={zoom} />

      {/* Lock indicator */}
      {locked && (
        <text
          x={x + 4 / zoom}
          y={y + 12 / zoom}
          fontSize={10 / zoom}
          fill="#6b7280"
        >
          🔒
        </text>
      )}
    </g>
  );
});

// ============================================
// Preview Objects Renderer
// ============================================

interface PreviewObjectsProps {
  objects: CanvasObject[];
  zoom: number;
}

export function PreviewObjects({ objects, zoom }: PreviewObjectsProps) {
  return (
    <g opacity={0.7}>
      {objects.map(obj => (
        <CanvasObjectRenderer
          key={obj.id}
          object={obj}
          isSelected={false}
          isPreview={true}
          zoom={zoom}
        />
      ))}
    </g>
  );
}

export default CanvasObjectRenderer;

