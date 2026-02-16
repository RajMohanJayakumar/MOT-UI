'use client';

/**
 * @mot/station-layout - KonvaCanvas Components
 * Reusable canvas components for station layout editing
 * using react-konva for high-performance canvas rendering
 */

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Stage, Layer, Circle, Rect, Text, Group, RegularPolygon, Path, Transformer, Line } from 'react-konva';
import type Konva from 'konva';
import type { Station, StationKind } from '@mot/types';

// ============================================
// Types and Exports
// ============================================

export type SeatStyle = 'standard' | 'armchair' | 'bench' | 'stool' | 'cinema';

export interface SeatStyleConfig {
  name: string;
  icon: string;
  description: string;
}

export const SEAT_STYLES: Record<SeatStyle, SeatStyleConfig> = {
  standard: { name: 'Standard Seat', icon: '🪑', description: 'Basic seat' },
  armchair: { name: 'Armchair', icon: '🛋️', description: 'Seat with armrests' },
  bench: { name: 'Bench', icon: '🪑', description: 'Long bench seat' },
  stool: { name: 'Stool', icon: '🔘', description: 'Bar stool or high chair' },
  cinema: { name: 'Cinema Seat', icon: '🎬', description: 'Folding cinema seat' },
};

// SVG Path data for different seat styles (centered at 0,0)
const SEAT_PATH_DATA: Record<SeatStyle, { path: string; width: number; height: number }> = {
  standard: {
    path: 'M -12 -15 L -12 5 Q -12 8 -9 8 L 9 8 Q 12 8 12 5 L 12 -15 Q 12 -18 9 -18 L -9 -18 Q -12 -18 -12 -15 Z M -10 -12 L -10 -5 L 10 -5 L 10 -12 Z',
    width: 24, height: 26,
  },
  armchair: {
    path: 'M -15 -12 L -15 10 L -12 10 L -12 -2 L -10 -2 L -10 10 L 10 10 L 10 -2 L 12 -2 L 12 10 L 15 10 L 15 -12 Q 15 -15 12 -15 L -12 -15 Q -15 -15 -15 -12 Z M -8 -10 L 8 -10 L 8 -3 L -8 -3 Z',
    width: 30, height: 25,
  },
  bench: {
    path: 'M -20 -8 L -20 8 Q -20 10 -18 10 L 18 10 Q 20 10 20 8 L 20 -8 Q 20 -10 18 -10 L -18 -10 Q -20 -10 -20 -8 Z M -17 -5 L 17 -5 L 17 5 L -17 5 Z',
    width: 40, height: 20,
  },
  stool: {
    path: 'M 0 -12 Q 12 -12 12 0 Q 12 8 0 8 Q -12 8 -12 0 Q -12 -12 0 -12 Z M -3 8 L -3 14 L 3 14 L 3 8 Z M -8 14 L 8 14 L 8 16 L -8 16 Z',
    width: 24, height: 28,
  },
  cinema: {
    path: 'M -12 -18 L -12 -5 Q -12 -2 -9 -2 L 9 -2 Q 12 -2 12 -5 L 12 -18 Q 12 -20 9 -20 L -9 -20 Q -12 -20 -12 -18 Z M -10 0 L -10 12 Q -10 14 -8 14 L 8 14 Q 10 14 10 12 L 10 0 Z M -12 -16 L 12 -16 M -12 -14 L 12 -14',
    width: 24, height: 34,
  },
};

// ============================================
// Helper Functions
// ============================================

export function getStationColor(kind: StationKind): string {
  const colorMap: Record<string, string> = {
    seat: '#8b5cf6',
    chair: '#a855f7',
    table: '#3b82f6',
    counter: '#f59e0b',
    room: '#ef4444',
    screen: '#dc2626',
    generic: '#6b7280',
  };
  return colorMap[kind] || '#6b7280';
}

function getStationSides(kind: StationKind): number {
  const sidesMap: Record<string, number> = {
    seat: 0,
    chair: 0,
    table: 4,
    counter: 6,
    room: 4,
    screen: 4,
    generic: 5,
  };
  return sidesMap[kind] ?? 5;
}

function renderSeatShape(style: SeatStyle, color: string, isSelected: boolean, scale: number = 1) {
  const pathData = SEAT_PATH_DATA[style];
  return (
    <Path
      data={pathData.path}
      fill={color}
      stroke={isSelected ? '#ffffff' : '#374151'}
      strokeWidth={isSelected ? 2 : 1}
      scaleX={scale}
      scaleY={scale}
      shadowColor="black"
      shadowBlur={isSelected ? 10 : 3}
      shadowOpacity={0.3}
    />
  );
}

// ============================================
// Canvas History Hook for Undo/Redo
// ============================================

type PositionMap = Map<number, { x: number; y: number }>;

interface CanvasHistoryState {
  past: PositionMap[];
  present: PositionMap;
  future: PositionMap[];
}

export function useCanvasHistory(initialPositions: PositionMap) {
  const [history, setHistory] = useState<CanvasHistoryState>({
    past: [],
    present: initialPositions,
    future: [],
  });

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  const updatePositions = useCallback((newPositions: PositionMap) => {
    setHistory(h => ({
      past: [...h.past, h.present],
      present: newPositions,
      future: [],
    }));
  }, []);

  const undo = useCallback(() => {
    setHistory(h => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      return { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory(h => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      return { past: [...h.past, h.present], present: next, future: h.future.slice(1) };
    });
  }, []);

  const setPositionsWithoutHistory = useCallback((newPositions: PositionMap) => {
    setHistory(h => ({ ...h, present: newPositions }));
  }, []);

  return { positions: history.present, updatePositions, setPositionsWithoutHistory, undo, redo, canUndo, canRedo };
}

// ============================================
// Pricing Zone Configuration
// ============================================

interface PricingZone {
  name: string;
  color: string;
  priceMultiplier: number;
}

export const DEFAULT_PRICING_ZONES: Record<string, PricingZone> = {
  'VIP': { name: 'VIP', color: '#f59e0b', priceMultiplier: 2.0 },
  'Premium': { name: 'Premium', color: '#3b82f6', priceMultiplier: 1.5 },
  'Balcony': { name: 'Balcony', color: '#8b5cf6', priceMultiplier: 1.3 },
  'Main': { name: 'Standard', color: '#1b728d', priceMultiplier: 1.0 },
  'Economy': { name: 'Economy', color: '#6b7280', priceMultiplier: 0.8 },
};

function getPricingZone(sectionName: string): PricingZone {
  const upperName = sectionName.toUpperCase();
  if (upperName.includes('VIP') || upperName.includes('PREMIUM')) return DEFAULT_PRICING_ZONES['VIP'];
  if (upperName.includes('BALCONY') || upperName.includes('UPPER')) return DEFAULT_PRICING_ZONES['Balcony'];
  if (upperName.includes('ECONOMY') || upperName.includes('BACK')) return DEFAULT_PRICING_ZONES['Economy'];
  return DEFAULT_PRICING_ZONES['Main'];
}

// Grid constants
const GRID_SIZE = 40;
const GRID_COLOR = '#374151';
const GRID_STROKE_WIDTH = 0.5;

// ============================================
// Station Position Type for Save
// ============================================

export interface StationPosition {
  stationId: number;
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotation?: number;
}

// ============================================
// FlexibleCanvas Props
// ============================================

export interface FlexibleCanvasProps {
  stations: Station[];
  width: number;
  height: number;
  onStationSelect?: (stationId: number) => void;
  onStationMove?: (stationId: number, x: number, y: number) => void;
  onStationResize?: (stationId: number, width: number, height: number) => void;
  onStationDelete?: (stationId: number) => void;
  onSave?: (positions: StationPosition[]) => void;
  selectedStationId?: number | null;
  showGrid?: boolean;
  seatStyle?: SeatStyle;
  isFullscreen?: boolean;
  onFullscreenToggle?: () => void;
  enableResize?: boolean;
  /** Initial positions loaded from storage - used to restore saved positions */
  initialPositions?: StationPosition[];
}

// Extended position map with size
type ExtendedPosition = { x: number; y: number; width?: number; height?: number; rotation?: number };
type ExtendedPositionMap = Map<number, ExtendedPosition>;

/** Ref handle for FlexibleCanvas to expose imperative methods */
export interface FlexibleCanvasRef {
  /** Get all station positions for saving */
  getPositions: () => StationPosition[];
  /** Check if there are unsaved changes */
  isDirty: () => boolean;
  /** Mark as clean (after successful save) */
  markClean: () => void;
  /** Undo last action */
  undo: () => void;
  /** Redo last undone action */
  redo: () => void;
  /** Check if undo is available */
  canUndo: () => boolean;
  /** Check if redo is available */
  canRedo: () => boolean;
}

/**
 * FlexibleCanvas - Freeform drag-drop canvas using react-konva
 * Stations are rendered as draggable shapes that can be positioned anywhere
 * Supports resize handles via Transformer and exports positions for save
 */
export const FlexibleCanvas = forwardRef<FlexibleCanvasRef, FlexibleCanvasProps>(function FlexibleCanvas({
  stations,
  width,
  height,
  onStationSelect,
  onStationMove,
  onStationResize,
  onStationDelete,
  onSave,
  selectedStationId,
  showGrid = true,
  seatStyle = 'standard',
  enableResize = true,
  initialPositions,
}, ref) {
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const selectedShapeRef = useRef<Konva.Group | null>(null);

  // Track positions with extended info (size, rotation)
  const [stationPositions, setStationPositions] = useState<ExtendedPositionMap>(() => {
    // Initialize from initialPositions prop if provided
    const map = new Map<number, ExtendedPosition>();
    if (initialPositions) {
      initialPositions.forEach(pos => {
        map.set(pos.stationId, {
          x: pos.x,
          y: pos.y,
          width: pos.width,
          height: pos.height,
          rotation: pos.rotation,
        });
      });
    }
    return map;
  });
  const [isDirty, setIsDirty] = useState(false);
  const [scale, setScale] = useState(1);
  const hasInitializedRef = useRef(false);

  // History for undo/redo - stores snapshots of position maps
  const [history, setHistory] = useState<{ past: ExtendedPositionMap[]; future: ExtendedPositionMap[] }>({ past: [], future: [] });

  // Push current state to history before making changes
  const pushHistory = useCallback(() => {
    setHistory(h => ({
      past: [...h.past.slice(-19), new Map(stationPositions)], // Keep max 20 items
      future: [], // Clear redo stack on new action
    }));
  }, [stationPositions]);

  // Undo - restore previous state
  const handleUndo = useCallback(() => {
    if (history.past.length === 0) return;
    const previous = history.past[history.past.length - 1];
    setHistory(h => ({
      past: h.past.slice(0, -1),
      future: [new Map(stationPositions), ...h.future.slice(0, 19)],
    }));
    setStationPositions(previous);
    setIsDirty(true);
  }, [history.past, stationPositions]);

  // Redo - restore next state
  const handleRedo = useCallback(() => {
    if (history.future.length === 0) return;
    const next = history.future[0];
    setHistory(h => ({
      past: [...h.past, new Map(stationPositions)],
      future: h.future.slice(1),
    }));
    setStationPositions(next);
    setIsDirty(true);
  }, [history.future, stationPositions]);

  // Keyboard handler for delete and undo/redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Delete selected station
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedStationId && selectedStationId > 0) {
        e.preventDefault();
        onStationDelete?.(selectedStationId);
      }
      // Undo: Ctrl/Cmd + Z
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
      // Redo: Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedStationId, onStationDelete, handleUndo, handleRedo]);

  // Zoom controls
  const handleZoomIn = useCallback(() => setScale(s => Math.min(s * 1.2, 3)), []);
  const handleZoomOut = useCallback(() => setScale(s => Math.max(s / 1.2, 0.3)), []);
  const handleZoomReset = useCallback(() => setScale(1), []);

  // Initialize positions for stations that don't have saved positions
  useEffect(() => {
    // Only run once per initialPositions change to avoid overwriting user changes
    if (hasInitializedRef.current && stationPositions.size > 0) {
      // Just add new stations that aren't in the map yet
      const newPositions = new Map(stationPositions);
      let hasChanges = false;
      stations.forEach((station, index) => {
        if (!newPositions.has(station.id)) {
          const cols = Math.max(5, Math.ceil(Math.sqrt(stations.length)));
          const col = index % cols;
          const row = Math.floor(index / cols);
          const kind = station.kind || 'generic';
          const defaultSize = kind === 'table' ? { width: 60, height: 40 } :
                             kind === 'counter' ? { width: 80, height: 24 } :
                             kind === 'room' ? { width: 50, height: 50 } : { width: 30, height: 30 };
          newPositions.set(station.id, { x: 60 + col * 80, y: 60 + row * 80, ...defaultSize, rotation: 0 });
          hasChanges = true;
        }
      });
      if (hasChanges) setStationPositions(newPositions);
      return;
    }

    // First initialization - use initialPositions or generate defaults
    const newPositions = new Map<number, ExtendedPosition>();

    // First, add all positions from initialPositions
    if (initialPositions) {
      initialPositions.forEach(pos => {
        newPositions.set(pos.stationId, {
          x: pos.x,
          y: pos.y,
          width: pos.width,
          height: pos.height,
          rotation: pos.rotation,
        });
      });
    }

    // Then add default positions for stations that don't have saved positions
    stations.forEach((station, index) => {
      if (!newPositions.has(station.id)) {
        const cols = Math.max(5, Math.ceil(Math.sqrt(stations.length)));
        const col = index % cols;
        const row = Math.floor(index / cols);
        const kind = station.kind || 'generic';
        const defaultSize = kind === 'table' ? { width: 60, height: 40 } :
                           kind === 'counter' ? { width: 80, height: 24 } :
                           kind === 'room' ? { width: 50, height: 50 } : { width: 30, height: 30 };
        newPositions.set(station.id, { x: 60 + col * 80, y: 60 + row * 80, ...defaultSize, rotation: 0 });
      }
    });

    setStationPositions(newPositions);
    hasInitializedRef.current = true;
  }, [stations, initialPositions]);

  // Update transformer when selection changes
  useEffect(() => {
    if (transformerRef.current && selectedShapeRef.current && enableResize) {
      transformerRef.current.nodes([selectedShapeRef.current]);
      transformerRef.current.getLayer()?.batchDraw();
    } else if (transformerRef.current) {
      transformerRef.current.nodes([]);
    }
  }, [selectedStationId, enableResize]);

  // Get all positions for save
  const getPositionsForSave = useCallback((): StationPosition[] => {
    return Array.from(stationPositions.entries()).map(([stationId, pos]) => ({
      stationId,
      x: pos.x,
      y: pos.y,
      width: pos.width,
      height: pos.height,
      rotation: pos.rotation,
    }));
  }, [stationPositions]);

  // Expose imperative methods via ref
  useImperativeHandle(ref, () => ({
    getPositions: getPositionsForSave,
    isDirty: () => isDirty,
    markClean: () => setIsDirty(false),
    undo: handleUndo,
    redo: handleRedo,
    canUndo: () => history.past.length > 0,
    canRedo: () => history.future.length > 0,
  }), [getPositionsForSave, isDirty, handleUndo, handleRedo, history.past.length, history.future.length]);

  // Check if two rectangles overlap (AABB collision)
  const checkCollision = useCallback((
    id1: number, x1: number, y1: number, w1: number, h1: number,
    id2: number, x2: number, y2: number, w2: number, h2: number
  ): boolean => {
    if (id1 === id2) return false;
    // Shapes are centered, so adjust for half-width/height
    const left1 = x1 - w1 / 2;
    const right1 = x1 + w1 / 2;
    const top1 = y1 - h1 / 2;
    const bottom1 = y1 + h1 / 2;
    const left2 = x2 - w2 / 2;
    const right2 = x2 + w2 / 2;
    const top2 = y2 - h2 / 2;
    const bottom2 = y2 + h2 / 2;
    return !(left1 >= right2 || right1 <= left2 || top1 >= bottom2 || bottom1 <= top2);
  }, []);

  // Check if moving a station to new position would cause collision
  const wouldCollide = useCallback((stationId: number, newX: number, newY: number, newW?: number, newH?: number): boolean => {
    const current = stationPositions.get(stationId);
    const w = newW ?? current?.width ?? 40;
    const h = newH ?? current?.height ?? 40;

    const entries = Array.from(stationPositions.entries());
    for (let i = 0; i < entries.length; i++) {
      const [otherId, pos] = entries[i];
      if (otherId === stationId) continue;
      const otherW = pos.width ?? 40;
      const otherH = pos.height ?? 40;
      if (checkCollision(stationId, newX, newY, w, h, otherId, pos.x, pos.y, otherW, otherH)) {
        return true;
      }
    }
    return false;
  }, [stationPositions, checkCollision]);

  const handleDragEnd = useCallback((stationId: number, e: Konva.KonvaEventObject<DragEvent>) => {
    let newX = e.target.x();
    let newY = e.target.y();
    if (showGrid) {
      newX = Math.round(newX / GRID_SIZE) * GRID_SIZE;
      newY = Math.round(newY / GRID_SIZE) * GRID_SIZE;
    }

    // Check for collision - if collision, revert to original position
    if (wouldCollide(stationId, newX, newY)) {
      const original = stationPositions.get(stationId);
      if (original) {
        e.target.x(original.x);
        e.target.y(original.y);
      }
      return; // Don't update position
    }

    e.target.x(newX);
    e.target.y(newY);

    pushHistory(); // Save current state before change
    setStationPositions(prev => {
      const newMap = new Map(prev);
      const existing = prev.get(stationId) || { x: 0, y: 0 };
      newMap.set(stationId, { ...existing, x: newX, y: newY });
      return newMap;
    });
    setIsDirty(true);
    onStationMove?.(stationId, newX, newY);
  }, [onStationMove, showGrid, wouldCollide, stationPositions, pushHistory]);

  const handleTransformEnd = useCallback((stationId: number, e: Konva.KonvaEventObject<Event>) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    // Reset scale and apply to width/height
    node.scaleX(1);
    node.scaleY(1);
    const newWidth = Math.max(20, node.width() * scaleX);
    const newHeight = Math.max(20, node.height() * scaleY);
    const rotation = node.rotation();
    const newX = node.x();
    const newY = node.y();

    // Check for collision after resize
    if (wouldCollide(stationId, newX, newY, newWidth, newHeight)) {
      // Revert transform
      const original = stationPositions.get(stationId);
      if (original) {
        node.x(original.x);
        node.y(original.y);
        node.width(original.width || 30);
        node.height(original.height || 30);
        node.rotation(original.rotation || 0);
      }
      return;
    }

    pushHistory(); // Save current state before change
    setStationPositions(prev => {
      const newMap = new Map(prev);
      const existing = prev.get(stationId) || { x: newX, y: newY };
      newMap.set(stationId, { ...existing, x: newX, y: newY, width: newWidth, height: newHeight, rotation });
      return newMap;
    });
    setIsDirty(true);
    onStationResize?.(stationId, newWidth, newHeight);
  }, [onStationResize, wouldCollide, stationPositions, pushHistory]);

  const handleClick = useCallback((stationId: number, groupRef: Konva.Group | null) => {
    selectedShapeRef.current = groupRef;
    onStationSelect?.(stationId);
  }, [onStationSelect]);

  const handleStageClick = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    // Clicked on stage background - deselect
    if (e.target === e.target.getStage()) {
      selectedShapeRef.current = null;
      onStationSelect?.(0); // Signal deselection
    }
  }, [onStationSelect]);

  // Generate grid lines - extend beyond visible area to cover larger working space
  const gridLines = useMemo(() => {
    if (!showGrid) return null;
    const lines: React.ReactNode[] = [];
    // Extend grid to cover 3x the visible area (allowing pan/scroll)
    const gridWidth = width * 3;
    const gridHeight = height * 3;
    const startX = -width; // Start from negative to allow panning left
    const startY = -height; // Start from negative to allow panning up

    for (let x = startX; x <= gridWidth; x += GRID_SIZE) {
      lines.push(<Line key={`v-${x}`} points={[x, startY, x, gridHeight]} stroke={GRID_COLOR} strokeWidth={GRID_STROKE_WIDTH} />);
    }
    for (let y = startY; y <= gridHeight; y += GRID_SIZE) {
      lines.push(<Line key={`h-${y}`} points={[startX, y, gridWidth, y]} stroke={GRID_COLOR} strokeWidth={GRID_STROKE_WIDTH} />);
    }
    return lines;
  }, [showGrid, width, height]);

  return (
    <div className="relative">
      {/* Zoom controls */}
      <div className="absolute top-2 right-2 z-10 flex gap-1 bg-gray-800/80 rounded-lg p-1">
        <button onClick={handleZoomOut} className="w-7 h-7 flex items-center justify-center text-white hover:bg-gray-700 rounded" title="Zoom out">−</button>
        <button onClick={handleZoomReset} className="px-2 h-7 flex items-center justify-center text-white text-xs hover:bg-gray-700 rounded" title="Reset zoom">{Math.round(scale * 100)}%</button>
        <button onClick={handleZoomIn} className="w-7 h-7 flex items-center justify-center text-white hover:bg-gray-700 rounded" title="Zoom in">+</button>
      </div>
      <Stage ref={stageRef} width={width} height={height} style={{ backgroundColor: '#1f2937' }} onClick={handleStageClick} scaleX={scale} scaleY={scale} draggable>
        {showGrid && <Layer listening={false}>{gridLines}</Layer>}
      <Layer>
        {stations.map((station) => {
          const pos = stationPositions.get(station.id) || { x: 60, y: 60, width: 30, height: 30, rotation: 0 };
          const kind = station.kind || 'generic';
          const color = getStationColor(kind as StationKind);
          const isSelected = selectedStationId === station.id;
          const isSeatOrChair = kind === 'seat' || kind === 'chair';
          const w = pos.width || 30;
          const h = pos.height || 30;

          return (
            <Group
              key={station.id}
              x={pos.x}
              y={pos.y}
              width={w}
              height={h}
              rotation={pos.rotation || 0}
              draggable
              onDragEnd={(e) => handleDragEnd(station.id, e)}
              onClick={(e) => handleClick(station.id, e.target.parent as Konva.Group)}
              onTap={(e) => handleClick(station.id, e.target.parent as Konva.Group)}
              onTransformEnd={(e) => handleTransformEnd(station.id, e)}
              ref={(node) => { if (isSelected) selectedShapeRef.current = node; }}
            >
              {isSeatOrChair ? renderSeatShape(seatStyle, color, isSelected, 1) :
               kind === 'table' ? <Rect x={-w/2} y={-h/2} width={w} height={h} fill={color} cornerRadius={8} stroke={isSelected ? '#ffffff' : '#374151'} strokeWidth={isSelected ? 3 : 1} shadowColor="black" shadowBlur={isSelected ? 10 : 3} shadowOpacity={0.3} /> :
               kind === 'counter' ? <Rect x={-w/2} y={-h/2} width={w} height={h} fill={color} cornerRadius={4} stroke={isSelected ? '#ffffff' : '#374151'} strokeWidth={isSelected ? 3 : 1} shadowColor="black" shadowBlur={isSelected ? 10 : 3} shadowOpacity={0.3} /> :
               kind === 'room' ? <Group><Rect x={-w/2} y={-h/2} width={w} height={h} fill={color} stroke={isSelected ? '#ffffff' : '#374151'} strokeWidth={isSelected ? 3 : 1} shadowColor="black" shadowBlur={isSelected ? 10 : 3} shadowOpacity={0.3} /><Rect x={-5} y={h/2-5} width={10} height={5} fill="#ffffff" opacity={0.5} /></Group> :
               <RegularPolygon sides={getStationSides(kind as StationKind) || 6} radius={Math.min(w, h)/2} fill={color} stroke={isSelected ? '#ffffff' : '#374151'} strokeWidth={isSelected ? 3 : 1} shadowColor="black" shadowBlur={isSelected ? 10 : 3} shadowOpacity={0.3} />}
              <Text text={station.label} fontSize={10} fill="#ffffff" align="center" verticalAlign="middle" offsetX={15} offsetY={isSeatOrChair ? 25 : 5} width={30} />
            </Group>
          );
        })}
        {/* Transformer for resize handles */}
        {enableResize && <Transformer ref={transformerRef} boundBoxFunc={(oldBox, newBox) => {
          // Limit minimum size
          if (newBox.width < 20 || newBox.height < 20) return oldBox;
          return newBox;
        }} />}
      </Layer>
      <Layer listening={false}>
        <Text x={10} y={height - 25} text={isDirty ? '● Unsaved changes' : '✓ Saved'} fontSize={10} fill={isDirty ? '#f59e0b' : '#22c55e'} />
      </Layer>
    </Stage>
    </div>
  );
});

// Export helper to get positions
export { type ExtendedPositionMap };

// ============================================
// StructuredCanvas Props
// ============================================

interface StructuredSection {
  name: string;
  rows: Map<string, Station[]>;
}

export interface StructuredCanvasProps {
  stations: Station[];
  width: number;
  height: number;
  onStationSelect?: (stationId: number) => void;
  onMultiSelect?: (stationIds: number[]) => void;
  onAddRow?: (sectionName: string, afterRowLabel?: string) => void;
  onAddSection?: (afterSectionName?: string) => void;
  selectedStationId?: number | null;
  selectedStationIds?: number[];
  bookedStationIds?: number[];
  disabledStationIds?: number[];
  showPricingZones?: boolean;
  showPathways?: boolean;
  pathwayAfterRows?: string[];
  basePrice?: number;
  enableBulkSelect?: boolean;
  enableEditing?: boolean;
}

// Layout constants for structured view
const SEAT_SIZE = 24;
const SEATS_DISTANCE = 36;
const SUBSECTION_PADDING = 40;
const SECTION_TOP_PADDING = 50;
const SECTIONS_MARGIN = 20;

/**
 * StructuredCanvas - Row-based theatre-style layout using react-konva
 * Stations are organized in rows and sections, similar to movie theatre seating
 * Supports bulk selection, pathways, and editing features
 */
export function StructuredCanvas({
  stations,
  width,
  height,
  onStationSelect,
  onMultiSelect,
  onAddRow,
  onAddSection,
  selectedStationId,
  selectedStationIds = [],
  bookedStationIds = [],
  disabledStationIds = [],
  showPricingZones = true,
  showPathways = false,
  pathwayAfterRows = [],
  basePrice = 100,
  enableBulkSelect = false,
  enableEditing = false,
}: StructuredCanvasProps) {
  const stageRef = useRef<Konva.Stage>(null);
  const [scale, setScale] = useState(1);
  const [bulkSelectedIds, setBulkSelectedIds] = useState<number[]>([]);
  const [isShiftPressed, setIsShiftPressed] = useState(false);
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null);
  const [selectionEnd, setSelectionEnd] = useState<{ x: number; y: number } | null>(null);

  // Zoom controls
  const handleZoomIn = useCallback(() => setScale(s => Math.min(s * 1.2, 3)), []);
  const handleZoomOut = useCallback(() => setScale(s => Math.max(s / 1.2, 0.3)), []);
  const handleZoomReset = useCallback(() => setScale(1), []);

  // Track shift key for bulk selection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.shiftKey) setIsShiftPressed(true); };
    const handleKeyUp = (e: KeyboardEvent) => { if (!e.shiftKey) setIsShiftPressed(false); };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, []);

  // Group stations by section and row
  const sections = useMemo((): StructuredSection[] => {
    const sectionMap = new Map<string, Map<string, Station[]>>();
    stations.forEach(station => {
      const sectionName = station.section_name || 'Main';
      const rowLabel = station.row_label || 'A';
      if (!sectionMap.has(sectionName)) sectionMap.set(sectionName, new Map());
      const rowMap = sectionMap.get(sectionName)!;
      if (!rowMap.has(rowLabel)) rowMap.set(rowLabel, []);
      rowMap.get(rowLabel)!.push(station);
    });
    const result: StructuredSection[] = [];
    sectionMap.forEach((rowMap, sectionName) => {
      const sortedRows = new Map([...rowMap.entries()].sort((a, b) => a[0].localeCompare(b[0])));
      sortedRows.forEach((stationsInRow) => stationsInRow.sort((a, b) => (a.col_number || 0) - (b.col_number || 0)));
      result.push({ name: sectionName, rows: sortedRows });
    });
    return result;
  }, [stations]);

  // Calculate total height needed (including pathways)
  const totalHeight = useMemo(() => {
    let h = 0;
    const pathwayHeight = 20;
    sections.forEach(section => {
      let rowCount = section.rows.size;
      // Add pathway space
      if (showPathways) {
        section.rows.forEach((_, rowLabel) => {
          if (pathwayAfterRows.includes(rowLabel)) rowCount += 0.5;
        });
      }
      h += SECTION_TOP_PADDING + rowCount * SEATS_DISTANCE + SUBSECTION_PADDING + SECTIONS_MARGIN;
    });
    return Math.max(h, 200);
  }, [sections, showPathways, pathwayAfterRows]);

  // Auto-scale to fit
  useEffect(() => {
    if (stageRef.current) {
      const scaleToFit = Math.min(1, width / 600, height / totalHeight);
      setScale(Math.max(0.5, scaleToFit));
    }
  }, [width, height, totalHeight]);

  const getSeatColor = useCallback((stationId: number, sectionName: string) => {
    // Check bulk selection first
    if (bulkSelectedIds.includes(stationId) || selectedStationIds.includes(stationId)) return '#f59e0b';
    if (selectedStationId === stationId) return '#ef4444';
    if (bookedStationIds.includes(stationId)) return '#9ca3af';
    if (disabledStationIds.includes(stationId)) return '#4b5563';
    if (showPricingZones) return getPricingZone(sectionName).color;
    return '#1b728d';
  }, [selectedStationId, selectedStationIds, bulkSelectedIds, bookedStationIds, disabledStationIds, showPricingZones]);

  const handleSeatClick = useCallback((stationId: number, e?: Konva.KonvaEventObject<MouseEvent>) => {
    if (disabledStationIds.includes(stationId) || bookedStationIds.includes(stationId)) return;

    if (enableBulkSelect && isShiftPressed) {
      // Toggle in bulk selection
      setBulkSelectedIds(prev => {
        const newIds = prev.includes(stationId) ? prev.filter(id => id !== stationId) : [...prev, stationId];
        onMultiSelect?.(newIds);
        return newIds;
      });
    } else {
      // Clear bulk selection on single click
      if (bulkSelectedIds.length > 0) {
        setBulkSelectedIds([]);
        onMultiSelect?.([]);
      }
      onStationSelect?.(stationId);
    }
  }, [onStationSelect, onMultiSelect, disabledStationIds, bookedStationIds, enableBulkSelect, isShiftPressed, bulkSelectedIds]);

  // Handle drag selection
  const handleMouseDown = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!enableBulkSelect) return;
    const stage = e.target.getStage();
    if (!stage) return;
    const pos = stage.getPointerPosition();
    if (pos) setSelectionStart({ x: pos.x / scale, y: pos.y / scale });
  }, [enableBulkSelect, scale]);

  const handleMouseMove = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!selectionStart || !enableBulkSelect) return;
    const stage = e.target.getStage();
    if (!stage) return;
    const pos = stage.getPointerPosition();
    if (pos) setSelectionEnd({ x: pos.x / scale, y: pos.y / scale });
  }, [selectionStart, enableBulkSelect, scale]);

  const handleMouseUp = useCallback(() => {
    if (selectionStart && selectionEnd) {
      // Calculate selection box and find seats within
      // This would require tracking seat positions - simplified for now
      setSelectionStart(null);
      setSelectionEnd(null);
    }
  }, [selectionStart, selectionEnd]);

  let sectionY = SECTIONS_MARGIN;

  // Pathway height constant
  const PATHWAY_HEIGHT = 18;

  return (
    <div className="relative">
      {/* Zoom controls */}
      <div className="absolute top-2 right-2 z-10 flex gap-1 bg-gray-800/80 rounded-lg p-1">
        <button onClick={handleZoomOut} className="w-7 h-7 flex items-center justify-center text-white hover:bg-gray-700 rounded" title="Zoom out">−</button>
        <button onClick={handleZoomReset} className="px-2 h-7 flex items-center justify-center text-white text-xs hover:bg-gray-700 rounded" title="Reset zoom">{Math.round(scale * 100)}%</button>
        <button onClick={handleZoomIn} className="w-7 h-7 flex items-center justify-center text-white hover:bg-gray-700 rounded" title="Zoom in">+</button>
      </div>
      <Stage
        ref={stageRef}
        width={width}
        height={height}
        style={{ backgroundColor: '#1f2937' }}
        scaleX={scale}
        scaleY={scale}
        draggable
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <Layer>
          {/* Screen/Stage indicator */}
          <Rect x={50} y={10} width={width / scale - 100} height={20} fill="#374151" cornerRadius={3} />
          <Text x={50} y={12} width={width / scale - 100} text="SCREEN / STAGE" fontSize={12} fill="#9ca3af" align="center" />

        {sections.map((section, sectionIndex) => {
          const sectionStartY = sectionY + 40;
          // Calculate section height including pathways
          let pathwayCount = 0;
          if (showPathways) {
            section.rows.forEach((_, rowLabel) => {
              if (pathwayAfterRows.includes(rowLabel)) pathwayCount++;
            });
          }
          const sectionHeight = section.rows.size * SEATS_DISTANCE + pathwayCount * PATHWAY_HEIGHT + SUBSECTION_PADDING;
          let maxSeatsInRow = 0;
          section.rows.forEach(stationsInRow => { maxSeatsInRow = Math.max(maxSeatsInRow, stationsInRow.length); });
          const sectionWidth = maxSeatsInRow * SEATS_DISTANCE + SUBSECTION_PADDING * 2;
          const sectionX = (width / scale - sectionWidth) / 2;
          sectionY = sectionStartY + sectionHeight + SECTIONS_MARGIN;
          let rowIndex = 0;
          let pathwayOffset = 0;

          return (
            <Group key={sectionIndex}>
              <Rect x={sectionX} y={sectionStartY} width={sectionWidth} height={sectionHeight} fill="#ffffff0a" stroke="#374151" strokeWidth={1} cornerRadius={5} />
              <Text x={sectionX} y={sectionStartY - 20} width={sectionWidth} text={section.name} fontSize={14} fill="#e5e7eb" align="center" fontStyle="bold" />

              {Array.from(section.rows.entries()).map(([rowLabel, stationsInRow]) => {
                const rowY = sectionStartY + SUBSECTION_PADDING / 2 + rowIndex * SEATS_DISTANCE + pathwayOffset;
                const hasPathwayAfter = showPathways && pathwayAfterRows.includes(rowLabel);
                rowIndex++;
                if (hasPathwayAfter) pathwayOffset += PATHWAY_HEIGHT;

                return (
                  <Group key={rowLabel}>
                    {/* Row label left */}
                    <Text x={sectionX + 5} y={rowY - SEAT_SIZE / 2} text={rowLabel} fontSize={SEAT_SIZE * 0.7} fill="#9ca3af" />

                    {/* Seats */}
                    {stationsInRow.map((station, seatIndex) => {
                      const isMultiSelected = bulkSelectedIds.includes(station.id) || selectedStationIds.includes(station.id);
                      const seatX = sectionX + SUBSECTION_PADDING + seatIndex * SEATS_DISTANCE;
                      const seatNumber = station.col_number || seatIndex + 1;
                      return (
                        <Group key={station.id}>
                          <Circle
                            x={seatX}
                            y={rowY}
                            radius={SEAT_SIZE / 2}
                            fill={getSeatColor(station.id, section.name)}
                            stroke={selectedStationId === station.id ? '#ffffff' : isMultiSelected ? '#f59e0b' : undefined}
                            strokeWidth={selectedStationId === station.id || isMultiSelected ? 2 : 0}
                            onClick={(e) => handleSeatClick(station.id, e)}
                            onTap={() => handleSeatClick(station.id)}
                            onMouseEnter={(e) => { const c = e.target.getStage()?.container(); if (c) c.style.cursor = (bookedStationIds.includes(station.id) || disabledStationIds.includes(station.id)) ? 'not-allowed' : 'pointer'; }}
                            onMouseLeave={(e) => { const c = e.target.getStage()?.container(); if (c) c.style.cursor = ''; }}
                          />
                          {/* Seat number label */}
                          <Text
                            x={seatX - SEAT_SIZE / 2}
                            y={rowY - 5}
                            width={SEAT_SIZE}
                            text={String(seatNumber)}
                            fontSize={10}
                            fill="#ffffff"
                            align="center"
                            listening={false}
                          />
                        </Group>
                      );
                    })}

                    {/* Row label right */}
                    <Text x={sectionX + SUBSECTION_PADDING + stationsInRow.length * SEATS_DISTANCE + 10} y={rowY - SEAT_SIZE / 2} text={rowLabel} fontSize={SEAT_SIZE * 0.7} fill="#9ca3af" />

                    {/* Pathway indicator after row */}
                    {hasPathwayAfter && (
                      <Group>
                        <Line
                          points={[sectionX + 10, rowY + SEATS_DISTANCE / 2 + 4, sectionX + sectionWidth - 10, rowY + SEATS_DISTANCE / 2 + 4]}
                          stroke="#4b5563"
                          strokeWidth={2}
                          dash={[8, 4]}
                        />
                        <Text
                          x={sectionX + sectionWidth / 2 - 30}
                          y={rowY + SEATS_DISTANCE / 2}
                          text="AISLE"
                          fontSize={8}
                          fill="#6b7280"
                        />
                      </Group>
                    )}

                    {/* Add row button (editing mode) */}
                    {enableEditing && onAddRow && (
                      <Group
                        x={sectionX + sectionWidth + 5}
                        y={rowY - 8}
                        onClick={() => onAddRow(section.name, rowLabel)}
                        onTap={() => onAddRow(section.name, rowLabel)}
                        onMouseEnter={(e) => { const c = e.target.getStage()?.container(); if (c) c.style.cursor = 'pointer'; }}
                        onMouseLeave={(e) => { const c = e.target.getStage()?.container(); if (c) c.style.cursor = ''; }}
                      >
                        <Circle radius={8} fill="#22c55e" />
                        <Text x={-3} y={-5} text="+" fontSize={12} fill="#ffffff" fontStyle="bold" />
                      </Group>
                    )}
                  </Group>
                );
              })}

              {/* Add section button (editing mode) */}
              {enableEditing && onAddSection && sectionIndex === sections.length - 1 && (
                <Group
                  x={sectionX + sectionWidth / 2 - 40}
                  y={sectionStartY + sectionHeight + 5}
                  onClick={() => onAddSection(section.name)}
                  onTap={() => onAddSection(section.name)}
                  onMouseEnter={(e) => { const c = e.target.getStage()?.container(); if (c) c.style.cursor = 'pointer'; }}
                  onMouseLeave={(e) => { const c = e.target.getStage()?.container(); if (c) c.style.cursor = ''; }}
                >
                  <Rect x={0} y={0} width={80} height={20} fill="#3b82f6" cornerRadius={4} />
                  <Text x={5} y={4} text="+ Add Section" fontSize={10} fill="#ffffff" />
                </Group>
              )}
            </Group>
          );
        })}

        {/* Bulk selection indicator */}
        {enableBulkSelect && bulkSelectedIds.length > 0 && (
          <Group x={width / scale - 150} y={10}>
            <Rect x={0} y={0} width={140} height={24} fill="#f59e0b" cornerRadius={4} />
            <Text x={10} y={6} text={`${bulkSelectedIds.length} seats selected`} fontSize={11} fill="#000000" fontStyle="bold" />
          </Group>
        )}

        {/* Selection rectangle for drag-select */}
        {selectionStart && selectionEnd && (
          <Rect
            x={Math.min(selectionStart.x, selectionEnd.x)}
            y={Math.min(selectionStart.y, selectionEnd.y)}
            width={Math.abs(selectionEnd.x - selectionStart.x)}
            height={Math.abs(selectionEnd.y - selectionStart.y)}
            fill="#3b82f620"
            stroke="#3b82f6"
            strokeWidth={1}
          />
        )}

        {/* Legend - Status */}
        <Group x={20} y={height / scale - 70}>
          <Text x={0} y={-15} text="Status:" fontSize={10} fill="#6b7280" fontStyle="bold" />
          <Circle x={0} y={5} radius={6} fill="#ef4444" /><Text x={12} y={0} text="Selected" fontSize={9} fill="#9ca3af" />
          <Circle x={70} y={5} radius={6} fill="#9ca3af" /><Text x={82} y={0} text="Booked" fontSize={9} fill="#9ca3af" />
          <Circle x={135} y={5} radius={6} fill="#4b5563" /><Text x={147} y={0} text="Disabled" fontSize={9} fill="#9ca3af" />
          {enableBulkSelect && <><Circle x={200} y={5} radius={6} fill="#f59e0b" /><Text x={212} y={0} text="Multi-select" fontSize={9} fill="#9ca3af" /></>}
        </Group>

        {/* Legend - Pricing Zones */}
        {showPricingZones && (
          <Group x={20} y={height / scale - 35}>
            <Text x={0} y={-15} text="Pricing Zones:" fontSize={10} fill="#6b7280" fontStyle="bold" />
            <Circle x={0} y={5} radius={6} fill={DEFAULT_PRICING_ZONES['VIP'].color} /><Text x={12} y={0} text={`VIP ($${Math.round(basePrice * 2)})`} fontSize={9} fill="#9ca3af" />
            <Circle x={80} y={5} radius={6} fill={DEFAULT_PRICING_ZONES['Balcony'].color} /><Text x={92} y={0} text={`Balcony ($${Math.round(basePrice * 1.3)})`} fontSize={9} fill="#9ca3af" />
            <Circle x={175} y={5} radius={6} fill={DEFAULT_PRICING_ZONES['Main'].color} /><Text x={187} y={0} text={`Standard ($${basePrice})`} fontSize={9} fill="#9ca3af" />
            <Circle x={270} y={5} radius={6} fill={DEFAULT_PRICING_ZONES['Economy'].color} /><Text x={282} y={0} text={`Economy ($${Math.round(basePrice * 0.8)})`} fontSize={9} fill="#9ca3af" />
          </Group>
        )}

        {/* Bulk select hint */}
        {enableBulkSelect && (
          <Text x={20} y={height / scale - 90} text="Hold Shift + Click to multi-select seats" fontSize={9} fill="#6b7280" fontStyle="italic" />
        )}
      </Layer>
    </Stage>
    </div>
  );
}
