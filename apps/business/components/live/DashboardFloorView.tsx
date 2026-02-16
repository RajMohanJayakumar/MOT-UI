'use client';

import { useState, useMemo, useCallback, useRef, useEffect, memo } from 'react';
import {
  ZoomIn, ZoomOut, Maximize2, ShoppingBag, Users, Calendar,
  AlertCircle, Loader2, RectangleHorizontal, Circle, Armchair,
  Coffee, Tv2, Building, Car, Square,
} from 'lucide-react';
import { cn } from '@mot/ui';
import { useAuth } from '@mot/auth';
import { useStationsWithLayout } from '../../hooks/useStations';
import type { WorkItem, StageDefinition } from '../../hooks/useLiveDashboard';
import { Station, StationKind } from '@mot/types';

export interface DashboardFloorViewProps {
  items: WorkItem[];
  stages: StageDefinition[];
  isLoading: boolean;
  onItemClick?: (_item: WorkItem) => void;
  onStageChange: (_item: WorkItem, _newStageId: string) => void;
  onStationClick?: (_station: Station, _items: WorkItem[]) => void;
}

const STATION_KIND_COLORS: Record<StationKind, string> = {
  [StationKind.SEAT]: '#8b5cf6',
  [StationKind.CHAIR]: '#a855f7',
  [StationKind.TABLE]: '#3b82f6',
  [StationKind.COUNTER]: '#f59e0b',
  [StationKind.SCREEN]: '#ef4444',
  [StationKind.ROOM]: '#10b981',
  [StationKind.BAY]: '#6366f1',
  [StationKind.GENERIC]: '#6b7280',
};

const MIN_CANVAS_WIDTH = 1200;
const MIN_CANVAS_HEIGHT = 800;
const GRID_SIZE = 20;

function getStationIcon(kind: string, size: number): React.ReactNode {
  const s = Math.max(12, Math.min(24, size));
  switch (kind) {
    case 'table': return <RectangleHorizontal style={{ width: s, height: s }} />;
    case 'seat': return <Circle style={{ width: s, height: s }} />;
    case 'chair': return <Armchair style={{ width: s, height: s }} />;
    case 'counter': return <Coffee style={{ width: s, height: s }} />;
    case 'screen': return <Tv2 style={{ width: s, height: s }} />;
    case 'room': return <Building style={{ width: s, height: s }} />;
    case 'bay': return <Car style={{ width: s, height: s }} />;
    default: return <Square style={{ width: s, height: s }} />;
  }
}

function getStageColor(stageId: string, stages: StageDefinition[]): string {
  return stages.find(s => s.id === stageId)?.color || '#F3F4F6';
}

interface FloorStationProps {
  station: Station;
  zoom: number;
  items: WorkItem[];
  stages: StageDefinition[];
  onClick?: (_e: React.MouseEvent) => void;
}

/** FloorStation - data-driven station card (no canvas positioning) */
const FloorStation = memo(function FloorStation({ station, zoom, items, stages, onClick }: FloorStationProps) {
  const stationKind = station.kind || StationKind.GENERIC;
  const color = STATION_KIND_COLORS[stationKind] || '#6b7280';
  // Use consistent size for grid-based layout
  const baseSize = 60;
  const scaledSize = baseSize * zoom;
  const hasItems = items.length > 0;
  const primaryItem = items[0];
  const stageColor = primaryItem ? getStageColor(primaryItem.stageId, stages) : undefined;
  const showLabel = scaledSize > 30;
  const showIcon = scaledSize > 20;

  return (
    <div
      style={{
        width: scaledSize, height: scaledSize,
        backgroundColor: hasItems ? stageColor : `${color}30`, borderColor: color, cursor: 'pointer',
      }}
      onClick={onClick}
      className={cn('flex flex-col items-center justify-center border-2 shadow-sm select-none transition-all rounded-lg relative',
        hasItems ? 'ring-2 ring-offset-1 ring-green-500' : 'hover:shadow-md')}>
      {showIcon && !hasItems && (
        <div className="flex items-center justify-center" style={{ color }}>
          {getStationIcon(station.kind || 'generic', scaledSize * 0.4)}
        </div>
      )}
      {hasItems && (
        <div className="flex flex-col items-center gap-0.5">
          <div className={cn('w-5 h-5 rounded-full flex items-center justify-center',
            primaryItem?.type === 'order' ? 'bg-orange-500 text-white' :
            primaryItem?.type === 'booking' ? 'bg-purple-500 text-white' : 'bg-blue-500 text-white')}>
            {primaryItem?.type === 'order' ? <ShoppingBag className="w-3 h-3" /> :
             primaryItem?.type === 'booking' ? <Calendar className="w-3 h-3" /> : <Users className="w-3 h-3" />}
          </div>
          {items.length > 1 && <span className="text-[8px] font-bold text-gray-700">+{items.length - 1}</span>}
        </div>
      )}
      {showLabel && (
        <span className="text-[9px] font-medium text-center truncate px-0.5 leading-tight"
          style={{ color: hasItems ? '#374151' : color, maxWidth: scaledSize - 4 }}>
          {station.label}
        </span>
      )}
    </div>
  );
});

interface StationPopoverProps {
  station: Station;
  items: WorkItem[];
  stages: StageDefinition[];
  position: { x: number; y: number };
  onClose: () => void;
  onItemClick?: (_item: WorkItem) => void;
  onStageChange: (_item: WorkItem, _newStageId: string) => void;
}

const StationPopover = memo(function StationPopover({ station, items, stages, position, onClose, onItemClick, onStageChange }: StationPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div ref={popoverRef} className="absolute z-50 bg-white rounded-lg shadow-xl border border-gray-200 p-3 min-w-[200px] max-w-[300px]"
      style={{ left: position.x, top: position.y }}>
      <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded flex items-center justify-center bg-gray-100">
            {getStationIcon(station.kind || StationKind.GENERIC, 16)}
          </div>
          <span className="font-medium text-sm text-gray-900">{station.label}</span>
        </div>
        <span className="text-xs text-gray-500 capitalize">{station.kind || 'generic'}</span>
      </div>
      {items.length === 0 ? <p className="text-sm text-gray-500 text-center py-2">No active items</p> : (
        <div className="space-y-2 max-h-[200px] overflow-y-auto">
          {items.map(item => {
            const stage = stages.find(s => s.id === item.stageId);
            const nextStage = stage?.nextStages?.[0];
            return (
              <div key={`${item.type}-${item.id}`} className="p-2 rounded-lg border border-gray-100 hover:bg-gray-50 cursor-pointer"
                onClick={() => onItemClick?.(item)}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <div className={cn('w-5 h-5 rounded-full flex items-center justify-center',
                      item.type === 'order' ? 'bg-orange-100 text-orange-600' :
                      item.type === 'booking' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600')}>
                      {item.type === 'order' ? <ShoppingBag className="w-3 h-3" /> :
                       item.type === 'booking' ? <Calendar className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                    </div>
                    <span className="font-medium text-xs">{item.code}</span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{ backgroundColor: stage?.color || '#F3F4F6' }}>
                    {item.stageName}
                  </span>
                </div>
                {item.customerName && <p className="text-xs text-gray-600 truncate">{item.customerName}</p>}
                {nextStage && (
                  <button onClick={(e) => { e.stopPropagation(); onStageChange(item, nextStage.id); }}
                    className="mt-1 w-full px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700">
                    {nextStage.label}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});

export function DashboardFloorView({ items, stages, isLoading, onItemClick, onStageChange }: DashboardFloorViewProps) {
  const { activeBranchId } = useAuth();
  const { data: stations = [], isLoading: stationsLoading } = useStationsWithLayout(
    activeBranchId ?? 0, undefined, { enabled: !!activeBranchId }
  );

  const [zoom, setZoom] = useState(0.8);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);
  const [selectedStation, setSelectedStation] = useState<{ station: Station; position: { x: number; y: number } } | null>(null);

  // Group items by station
  const itemsByStation = useMemo(() => {
    const map = new Map<number, WorkItem[]>();
    items.forEach(item => {
      if (item.stationId) {
        const existing = map.get(item.stationId) || [];
        existing.push(item);
        map.set(item.stationId, existing);
      }
    });
    return map;
  }, [items]);

  const unassignedItems = useMemo(() => items.filter(item => !item.stationId), [items]);

  const handleZoomIn = useCallback(() => setZoom(z => Math.min(z + 0.1, 2)), []);
  const handleZoomOut = useCallback(() => setZoom(z => Math.max(z - 0.1, 0.3)), []);
  const handleResetView = useCallback(() => { setZoom(0.8); setPan({ x: 0, y: 0 }); }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.altKey) { setIsPanning(true); setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y }); }
  }, [pan]);
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
  }, [isPanning, panStart]);
  const handleMouseUp = useCallback(() => setIsPanning(false), []);

  const handleStationClick = useCallback((station: Station, e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      setSelectedStation({ station, position: { x: e.clientX - rect.left + 10, y: e.clientY - rect.top + 10 } });
    }
  }, []);

  if (isLoading || stationsLoading) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-gray-400" /></div>;
  }

  if (stations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500">
        <AlertCircle className="w-12 h-12 mb-2" />
        <p className="text-lg font-medium">No stations configured</p>
        <p className="text-sm">Add stations in the Manage section to use floor view</p>
      </div>
    );
  }

  return (
    <div className="relative h-full overflow-hidden bg-gray-100">
      {/* Zoom Controls */}
      <div className="absolute top-4 right-4 z-20 flex flex-col gap-1 bg-white rounded-lg shadow-md p-1">
        <button onClick={handleZoomIn} className="p-2 hover:bg-gray-100 rounded" title="Zoom In"><ZoomIn className="w-4 h-4" /></button>
        <button onClick={handleZoomOut} className="p-2 hover:bg-gray-100 rounded" title="Zoom Out"><ZoomOut className="w-4 h-4" /></button>
        <button onClick={handleResetView} className="p-2 hover:bg-gray-100 rounded" title="Reset View"><Maximize2 className="w-4 h-4" /></button>
      </div>

      {/* Unassigned Items Badge */}
      {unassignedItems.length > 0 && (
        <div className="absolute top-4 left-4 z-20 bg-yellow-100 border border-yellow-300 rounded-lg px-3 py-2 shadow-md">
          <span className="text-sm font-medium text-yellow-800">{unassignedItems.length} unassigned item(s)</span>
        </div>
      )}

      {/* Canvas */}
      <div ref={canvasRef} className="absolute inset-0 overflow-auto cursor-grab"
        style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
        onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
        <div className="relative" style={{ width: MIN_CANVAS_WIDTH * zoom, height: MIN_CANVAS_HEIGHT * zoom, transform: `translate(${pan.x}px, ${pan.y}px)` }}>
          {/* Grid */}
          <svg className="absolute inset-0 pointer-events-none" width="100%" height="100%">
            <defs><pattern id="grid" width={GRID_SIZE * zoom} height={GRID_SIZE * zoom} patternUnits="userSpaceOnUse">
              <path d={`M ${GRID_SIZE * zoom} 0 L 0 0 0 ${GRID_SIZE * zoom}`} fill="none" stroke="#e5e7eb" strokeWidth="0.5" />
            </pattern></defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>

          {/* Stations */}
          {stations.map(station => (
            <FloorStation key={station.id} station={station} zoom={zoom} items={itemsByStation.get(station.id) || []}
              stages={stages} onClick={(e) => handleStationClick(station, e)} />
          ))}
        </div>
      </div>

      {/* Station Popover */}
      {selectedStation && (
        <StationPopover station={selectedStation.station} items={itemsByStation.get(selectedStation.station.id) || []}
          stages={stages} position={selectedStation.position} onClose={() => setSelectedStation(null)}
          onItemClick={onItemClick} onStageChange={onStageChange} />
      )}
    </div>
  );
}
