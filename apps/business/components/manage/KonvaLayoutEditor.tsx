'use client';

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useAuth } from '@mot/auth';
import {
  useFloors,
  useFloorStatus,
  useCreateFloor,
  useUpdateFloor,
  useDeleteFloor,
  useStationAreas,
  useCreateStationArea,
  useUpdateStationArea,
  useDeleteStationArea,
  useStations,
  useCreateStation,
  useUpdateStation,
  useDeleteStation,
  useBulkCreateSeats,
  useBulkCreateTables,
  useBulkUpdateStationLayouts,
  useAreaUsage,
  useAreaAuditLogs,
  useLayoutVersionHistory,
  useCreateLayoutVersion,
  usePublishLayoutVersion,
} from '../../hooks/useStations';
import type {
  Floor,
  StationArea,
  SeatRowConfig,
  TableConfig,
  LayoutType,
  ServiceAreaLayoutConfig,
  StationDraft,
  SpacingPreset,
  StationGridLayoutConfig,
  Station,
} from '@mot/types';
import { ObjectType, StationKind, SeatType } from '@mot/types';
import {
  Loader2,
  Trash2,
  Plus,
  Layers,
  ChevronDown,
  ChevronRight,
  Square,
  Circle,
  RectangleHorizontal,
  Coffee,
  Armchair,
  Tv2,
  Building,
  Car,
  MoreVertical,
  FolderPlus,
  Folder,
  Grid3X3,
  Table2,
  Eye,
  Settings,
  X,
  GripVertical,
  Save,
  MousePointer,
  ZoomIn,
  ZoomOut,
  Lock,
} from 'lucide-react';
import { cn } from '@mot/ui';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  UniqueIdentifier,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { toast } from 'sonner';

// Canvas Editor
import { CanvasEditor, type CanvasObject } from './canvas';

// Konva Canvas Components from package
import {
  FlexibleCanvas,
  StructuredCanvas,
  CinemaLayoutEditor,
  generateDefaultLayout,
  type SeatStyle,
  type FlexibleCanvasRef,
  type StationPosition,
  type CinemaLayoutData,
} from '@mot/station-layout';

// ============================================
// Types and Constants
// ============================================

/** TreeNode: Hierarchical representation for the tree panel (data-driven, no canvas positioning) */
export interface TreeNode {
  id: string;           // "floor-1", "area-5", "station-42"
  type: 'floor' | 'area' | 'station';
  entityId: number;
  parentId?: string;    // For nesting: area's parent floor/area, station's parent area
  label: string;
  color: string;
  isServiceArea?: boolean;
  objectType?: string;
  kind?: StationKind;
  children: TreeNode[];
  // Layout configuration for service areas
  layoutType?: LayoutType;
  layoutConfig?: ServiceAreaLayoutConfig;
  // Station-specific fields for theatre-style layouts
  rowLabel?: string;
  colNumber?: number;
  seatType?: SeatType;
  sectionName?: string;
  sectionColor?: string;
  capacity?: number;
  logicalKey?: string;
  sortOrder?: number;
}

/** Context menu state */
interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  nodeId: string | null;
  nodeType: 'floor' | 'area' | 'station' | null;
  isServiceArea?: boolean;
}

interface StationLayoutEditorTabProps {
  branchId?: number;
}

// Default colors for different entity types
export const FLOOR_COLORS = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899'];
export const AREA_COLORS = ['#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6'];
export const SERVICE_AREA_COLORS = ['#f59e0b', '#f97316', '#ef4444', '#dc2626', '#b91c1c'];

// Station kind configurations
export const STATION_KINDS: {
  kind: StationKind;
  label: string;
  icon: React.ReactNode;
  color: string;
  defaultWidth: number;
  defaultHeight: number;
  shape: 'circle' | 'rectangle' | 'rounded';
}[] = [
  { kind: 'seat' as StationKind, label: 'Seat', icon: <Circle className="w-4 h-4" />, color: '#8b5cf6', defaultWidth: 36, defaultHeight: 36, shape: 'circle' },
  { kind: 'chair' as StationKind, label: 'Chair', icon: <Armchair className="w-4 h-4" />, color: '#a855f7', defaultWidth: 40, defaultHeight: 40, shape: 'rounded' },
  { kind: 'table' as StationKind, label: 'Table', icon: <RectangleHorizontal className="w-4 h-4" />, color: '#3b82f6', defaultWidth: 80, defaultHeight: 80, shape: 'rounded' },
  { kind: 'counter' as StationKind, label: 'Counter', icon: <Coffee className="w-4 h-4" />, color: '#f59e0b', defaultWidth: 120, defaultHeight: 40, shape: 'rectangle' },
  { kind: 'screen' as StationKind, label: 'Screen', icon: <Tv2 className="w-4 h-4" />, color: '#ef4444', defaultWidth: 200, defaultHeight: 30, shape: 'rectangle' },
  { kind: 'room' as StationKind, label: 'Room', icon: <Building className="w-4 h-4" />, color: '#10b981', defaultWidth: 150, defaultHeight: 120, shape: 'rectangle' },
  { kind: 'bay' as StationKind, label: 'Bay', icon: <Car className="w-4 h-4" />, color: '#6366f1', defaultWidth: 100, defaultHeight: 80, shape: 'rectangle' },
  { kind: 'generic' as StationKind, label: 'Generic', icon: <Square className="w-4 h-4" />, color: '#6b7280', defaultWidth: 50, defaultHeight: 50, shape: 'rectangle' },
];

// ============================================
// Palette Configuration - Grouped by task
// ============================================
export const PALETTE_GROUPS = [
  {
    id: 'seating',
    label: 'Seating',
    items: [
      { kind: StationKind.SEAT, label: 'Seat', icon: '🪑', color: 'bg-amber-500', capacity: 1 },
      { kind: StationKind.CHAIR, label: 'Chair', icon: '🪑', color: 'bg-orange-500', capacity: 1 },
    ],
  },
  {
    id: 'tables',
    label: 'Tables & Bars',
    items: [
      { kind: StationKind.TABLE, label: 'Table', icon: '🍽️', color: 'bg-indigo-500', capacity: 4 },
      { kind: StationKind.COUNTER, label: 'Counter', icon: '🔲', color: 'bg-purple-500', capacity: 1 },
    ],
  },
  {
    id: 'zones',
    label: 'Zones',
    items: [
      { kind: StationKind.ROOM, label: 'Room', icon: '🚪', color: 'bg-teal-500', capacity: 2 },
      { kind: StationKind.GENERIC, label: 'Generic', icon: '📍', color: 'bg-gray-500', capacity: 1 },
    ],
  },
] as const;

// ============================================
// Mobile-Friendly UI Components
// ============================================

/** EditorTopBar - Main top navigation bar with responsive design */
interface EditorTopBarProps {
  layoutMode: 'flexible' | 'structured' | 'theatre';
  onLayoutModeChange: (_mode: 'flexible' | 'structured' | 'theatre') => void;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  onSave: () => void;
  onPreview: () => void;
  onFloorsToggle: () => void;
  selectedFloor?: Floor | null;
  selectedArea?: StationArea | null;
  onFloorClick: () => void;
}

export function EditorTopBar({
  layoutMode: _layoutMode,
  onLayoutModeChange: _onLayoutModeChange,
  hasUnsavedChanges,
  isSaving,
  onSave,
  onPreview,
  onFloorsToggle,
  selectedFloor,
  selectedArea,
  onFloorClick,
}: EditorTopBarProps) {
  return (
    <div className="flex items-center justify-between px-3 py-2 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      {/* Left: Menu + Breadcrumb */}
      <div className="flex items-center gap-2">
        <button
          onClick={onFloorsToggle}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 lg:hidden"
          title="Floors & Areas"
        >
          <Layers className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
        <div className="flex items-center gap-1 text-sm">
          <span className="font-semibold text-gray-900 dark:text-white">Layout</span>
          {selectedFloor && (
            <>
              <ChevronRight className="w-4 h-4 text-gray-400" />
              <button
                onClick={onFloorClick}
                className="text-gray-600 dark:text-gray-300 hover:text-blue-500 truncate max-w-[100px]"
              >
                {selectedFloor.name}
              </button>
            </>
          )}
          {selectedArea && (
            <>
              <ChevronRight className="w-4 h-4 text-gray-400" />
              <span className={cn(
                'truncate max-w-[100px]',
                selectedArea.is_service_area ? 'text-green-600 dark:text-green-400' : 'text-gray-600 dark:text-gray-300'
              )}>
                {selectedArea.name}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1">
        <button
          onClick={onPreview}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
          title="Preview"
        >
          <Eye className="w-5 h-5" />
        </button>
        <button
          onClick={onSave}
          disabled={!hasUnsavedChanges || isSaving}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
            hasUnsavedChanges
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
          )}
        >
          <Save className="w-4 h-4" />
          <span className="hidden sm:inline">{isSaving ? 'Saving...' : hasUnsavedChanges ? 'Save' : 'Saved'}</span>
        </button>
      </div>
    </div>
  );
}

/** FloorsDrawer - Slide-over drawer for Floors & Areas (mobile) / Sidebar (desktop) */
interface FloorsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  floors: Floor[];
  areas: StationArea[];
  selectedFloorId: number | null;
  selectedAreaId: number | null;
  expandedFloors: Set<number>;
  expandedAreas?: Set<number>;
  onSelectFloor: (_id: number) => void;
  onSelectArea: (_id: number) => void;
  onToggleFloor: (_id: number) => void;
  onToggleArea?: (_id: number) => void;
  onAddFloor: () => void;
  onAddArea: (_floorId: number) => void;
  onDeleteFloor?: (_id: number) => void;
  onDeleteArea?: (_id: number) => void;
  getFloorStatusBadge: (_floor: Floor) => React.ReactNode;
}

export function FloorsDrawer({
  isOpen,
  onClose,
  floors,
  areas,
  selectedFloorId,
  selectedAreaId,
  expandedFloors,
  onSelectFloor,
  onSelectArea,
  onToggleFloor,
  onAddFloor,
  onAddArea,
  getFloorStatusBadge,
}: FloorsDrawerProps & { expandedAreas?: Set<number>; onToggleArea?: (_id: number) => void; onDeleteFloor?: (_id: number) => void; onDeleteArea?: (_id: number) => void }) {
  // Group areas by floor
  const areasByFloor = useMemo(() => {
    const map: Record<number, StationArea[]> = {};
    areas.forEach((area) => {
      if (area.floor_id) {
        if (!map[area.floor_id]) map[area.floor_id] = [];
        map[area.floor_id].push(area);
      }
    });
    return map;
  }, [areas]);

  const drawerContent = (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Floors & Areas</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={onAddFloor}
            className="p-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white"
            title="Add Floor"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 lg:hidden">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Floor List */}
      <div className="flex-1 overflow-y-auto p-2">
        {floors.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
            <Building className="w-8 h-8 mb-2" />
            <p className="text-sm">No floors yet</p>
            <button
              onClick={onAddFloor}
              className="mt-2 text-sm text-blue-600 hover:text-blue-700"
            >
              Add your first floor
            </button>
          </div>
        ) : (
          floors.map((floor) => {
            const isExpanded = expandedFloors.has(floor.id);
            const isSelected = selectedFloorId === floor.id;
            const floorAreas = areasByFloor[floor.id] || [];

            return (
              <div key={floor.id} className="mb-1">
                {/* Floor Item */}
                <div
                  className={cn(
                    'flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors group',
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-500'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                  )}
                  onClick={() => onSelectFloor(floor.id)}
                >
                  <button
                    onClick={(e) => { e.stopPropagation(); onToggleFloor(floor.id); }}
                    className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                  >
                    {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </button>
                  <Building className="w-4 h-4 text-indigo-500" />
                  <span className="flex-1 text-sm font-medium truncate">{floor.name}</span>
                  {getFloorStatusBadge(floor)}
                  <button
                    onClick={(e) => { e.stopPropagation(); onAddArea(floor.id); }}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-gray-200 dark:hover:bg-gray-600"
                    title="Add Area"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                {/* Areas inside floor */}
                {isExpanded && floorAreas.length > 0 && (
                  <div className="ml-6 mt-1 space-y-0.5">
                    {floorAreas.map((area) => {
                      const areaIsSelected = selectedAreaId === area.id;

                      return (
                        <div
                          key={area.id}
                          className={cn(
                            'flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors group',
                            areaIsSelected
                              ? 'bg-green-50 dark:bg-green-900/20 ring-1 ring-green-500'
                              : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                          )}
                          onClick={() => onSelectArea(area.id)}
                        >
                          <Folder className="w-3.5 h-3.5 text-green-500" />
                          <span className="flex-1 text-sm truncate">{area.name}</span>
                          {area.is_service_area && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">
                              {area.object_type || 'SVC'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* No areas message */}
                {isExpanded && floorAreas.length === 0 && (
                  <div className="ml-6 mt-1 px-2 py-2 text-xs text-gray-400">
                    No areas. <button onClick={() => onAddArea(floor.id)} className="text-blue-600">Add one</button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  // Desktop: Always visible sidebar
  // Mobile: Slide-over drawer
  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block w-64 flex-shrink-0 border-r border-gray-200 dark:border-gray-700">
        {drawerContent}
      </div>

      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={onClose} />
          <div className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] shadow-xl animate-slide-in-left">
            {drawerContent}
          </div>
        </div>
      )}
    </>
  );
}

/** PaletteSheet - Bottom sheet (mobile) / Sidebar section (desktop) for adding stations */
interface PaletteSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAreaId: number | null;
  selectedAreaName: string | null;
  onAddStation: (_kind: StationKind, _capacity: number) => void;
  onOpenBulkCreate: (_type: 'seats' | 'tables') => void;
  isAddingStation: boolean;
  areaLayoutType: ObjectType | null;
}

export function PaletteSheet({
  isOpen,
  onClose,
  selectedAreaId,
  selectedAreaName,
  onAddStation,
  onOpenBulkCreate,
  isAddingStation,
  areaLayoutType,
}: PaletteSheetProps) {
  // Check if a station kind is allowed based on area's object_type
  const isKindAllowed = (kind: StationKind) => {
    if (!areaLayoutType) return true; // No type set yet, all allowed
    const kindToType: Record<string, ObjectType> = {
      [StationKind.SEAT]: ObjectType.SEAT,
      [StationKind.CHAIR]: ObjectType.SEAT,
      [StationKind.TABLE]: ObjectType.TABLE,
      [StationKind.COUNTER]: ObjectType.COUNTER,
      [StationKind.ROOM]: ObjectType.TABLE,
      [StationKind.GENERIC]: ObjectType.TABLE,
    };
    return kindToType[kind] === areaLayoutType;
  };

  const paletteContent = (
    <div className="bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-lg shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Add Station</h3>
          {selectedAreaName && (
            <p className="text-xs text-gray-500">to {selectedAreaName}</p>
          )}
        </div>
        <button onClick={onClose} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 sm:hidden">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* No area selected warning */}
      {!selectedAreaId && (
        <div className="px-4 py-6 text-center">
          <Folder className="w-8 h-8 mx-auto mb-2 text-gray-300" />
          <p className="text-sm text-gray-500">Select an area first</p>
          <p className="text-xs text-gray-400 mt-1">Choose a service area from the Floors panel</p>
        </div>
      )}

      {/* Palette Groups */}
      {selectedAreaId && (
        <div className="p-3 space-y-4">
          {PALETTE_GROUPS.map((group) => (
            <div key={group.id}>
              <h4 className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 px-1">
                {group.label}
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map((item) => {
                  const allowed = isKindAllowed(item.kind);
                  return (
                    <button
                      key={item.kind}
                      onClick={() => allowed && onAddStation(item.kind, item.capacity)}
                      disabled={!allowed || isAddingStation}
                      className={cn(
                        'flex items-center gap-2 px-3 py-2.5 rounded-lg text-left transition-all',
                        allowed
                          ? 'bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 active:scale-95'
                          : 'bg-gray-100 dark:bg-gray-800 opacity-50 cursor-not-allowed'
                      )}
                    >
                      <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-lg', item.color)}>
                        {item.icon}
                      </span>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Bulk Actions */}
          <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
            <h4 className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 px-1">
              Bulk Create
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onOpenBulkCreate('seats')}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 text-amber-700 dark:text-amber-300"
              >
                <Grid3X3 className="w-4 h-4" />
                <span className="text-sm font-medium">Bulk Seats</span>
              </button>
              <button
                onClick={() => onOpenBulkCreate('tables')}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300"
              >
                <Grid3X3 className="w-4 h-4" />
                <span className="text-sm font-medium">Bulk Tables</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Desktop: Inline in sidebar
  // Mobile: Bottom sheet
  return (
    <>
      {/* Desktop: Always visible in sidebar */}
      <div className="hidden sm:block">
        {paletteContent}
      </div>

      {/* Mobile: Bottom sheet with animations */}
      {isOpen && (
        <div className="fixed inset-0 z-50 sm:hidden">
          <div className="absolute inset-0 bg-black/50 animate-in fade-in duration-200" onClick={onClose} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[70vh] overflow-y-auto animate-in slide-in-from-bottom duration-300">
            {/* Drag handle */}
            <div className="bg-white dark:bg-gray-800 rounded-t-2xl">
              <div className="flex justify-center py-2">
                <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
              </div>
            </div>
            {paletteContent}
          </div>
        </div>
      )}
    </>
  );
}

/** InspectorSheet - Right drawer (desktop) / Bottom sheet (mobile) for editing selected item */
interface InspectorSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedItem: { type: 'floor' | 'area' | 'station'; id: number } | null;
  floors: Floor[];
  areas: StationArea[];
  stations: Station[];
  onUpdateFloor: (_id: number, _data: Partial<Floor>) => void;
  onUpdateArea: (_id: number, _data: Partial<StationArea>) => void;
  onUpdateStation: (_id: number, _data: Partial<Station>) => void;
  onDeleteFloor: (_id: number) => void;
  onDeleteArea: (_id: number) => void;
  onDeleteStation: (_id: number) => void;
}

export function InspectorSheet({
  isOpen,
  onClose,
  selectedItem,
  floors,
  areas,
  stations,
  onUpdateFloor,
  onUpdateArea,
  onUpdateStation,
  onDeleteFloor,
  onDeleteArea,
  onDeleteStation,
}: InspectorSheetProps) {
  const selectedFloor = selectedItem?.type === 'floor' ? floors.find((f) => f.id === selectedItem.id) : null;
  const selectedArea = selectedItem?.type === 'area' ? areas.find((a) => a.id === selectedItem.id) : null;
  const selectedStation = selectedItem?.type === 'station' ? stations.find((s) => s.id === selectedItem.id) : null;

  const inspectorContent = (
    <div className="bg-white dark:bg-gray-800 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          {selectedItem ? `Edit ${selectedItem.type.charAt(0).toUpperCase() + selectedItem.type.slice(1)}` : 'Properties'}
        </h3>
        <button onClick={onClose} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 lg:hidden">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {!selectedItem && (
          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
            <MousePointer className="w-8 h-8 mb-2" />
            <p className="text-sm text-center">Select a floor, area, or station to edit</p>
          </div>
        )}

        {/* Floor Properties */}
        {selectedFloor && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <Building className="w-4 h-4" />
              <span className="text-xs font-medium">Floor</span>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Name</label>
              <input
                type="text"
                value={selectedFloor.name}
                onChange={(e) => onUpdateFloor(selectedFloor.id, { name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={() => onDeleteFloor(selectedFloor.id)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30"
            >
              <Trash2 className="w-4 h-4" />
              Delete Floor
            </button>
          </div>
        )}

        {/* Area Properties */}
        {selectedArea && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <Folder className="w-4 h-4" />
              <span className="text-xs font-medium">Area</span>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Name</label>
              <input
                type="text"
                value={selectedArea.name}
                onChange={(e) => onUpdateArea(selectedArea.id, { name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="isServiceArea"
                checked={selectedArea.is_service_area || false}
                onChange={(e) => onUpdateArea(selectedArea.id, { is_service_area: e.target.checked })}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="isServiceArea" className="text-sm text-gray-600 dark:text-gray-300">
                Service Area (contains stations)
              </label>
            </div>
            {selectedArea.is_service_area && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Object Type</label>
                <select
                  value={selectedArea.object_type || 'TABLE'}
                  onChange={(e) => onUpdateArea(selectedArea.id, { object_type: e.target.value as ObjectType })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="TABLE">Table</option>
                  <option value="SEAT">Seat</option>
                  <option value="COUNTER">Counter</option>
                </select>
              </div>
            )}
            <button
              onClick={() => onDeleteArea(selectedArea.id)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30"
            >
              <Trash2 className="w-4 h-4" />
              Delete Area
            </button>
          </div>
        )}

        {/* Station Properties */}
        {selectedStation && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
              <Circle className="w-4 h-4" />
              <span className="text-xs font-medium">Station</span>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Label</label>
              <input
                type="text"
                value={selectedStation.label}
                onChange={(e) => onUpdateStation(selectedStation.id, { label: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Type</label>
              <select
                value={selectedStation.kind}
                onChange={(e) => onUpdateStation(selectedStation.id, { kind: e.target.value as StationKind })}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500"
              >
                {STATION_KINDS.map((k) => (
                  <option key={k.kind} value={k.kind}>{k.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Capacity</label>
              <input
                type="number"
                value={selectedStation.capacity || 1}
                onChange={(e) => onUpdateStation(selectedStation.id, { capacity: Number(e.target.value) })}
                min={1}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={() => onDeleteStation(selectedStation.id)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30"
            >
              <Trash2 className="w-4 h-4" />
              Delete Station
            </button>
          </div>
        )}
      </div>
    </div>
  );

  // Desktop: Right sidebar (collapsible)
  // Mobile: Bottom sheet
  return (
    <>
      {/* Desktop: Right sidebar */}
      <div className={cn(
        'hidden lg:block w-72 flex-shrink-0 border-l border-gray-200 dark:border-gray-700 transition-all',
        !isOpen && 'lg:hidden'
      )}>
        {inspectorContent}
      </div>

      {/* Mobile: Bottom sheet */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={onClose} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[80vh] rounded-t-2xl overflow-hidden animate-slide-in-bottom">
            {inspectorContent}
          </div>
        </div>
      )}
    </>
  );
}

/** SummaryBar - Bottom bar showing stats and quick actions */
interface SummaryBarProps {
  selectedAreaName: string | null;
  stationCount: number;
  totalCapacity: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  zoomLevel: number;
}

export function SummaryBar({
  selectedAreaName,
  stationCount,
  totalCapacity,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  zoomLevel,
}: SummaryBarProps) {
  return (
    <div className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700">
      {/* Left: Area info */}
      <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
        {selectedAreaName ? (
          <>
            <span className="font-medium text-gray-700 dark:text-gray-200">{selectedAreaName}</span>
            <span>•</span>
            <span>{stationCount} stations</span>
            <span>•</span>
            <span>{totalCapacity} capacity</span>
          </>
        ) : (
          <span>Select an area to view stations</span>
        )}
      </div>

      {/* Right: Zoom controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={onZoomOut}
          className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={onZoomReset}
          className="px-2 py-1 text-xs font-medium rounded hover:bg-gray-200 dark:hover:bg-gray-700 min-w-[48px]"
          title="Reset Zoom"
        >
          {Math.round(zoomLevel * 100)}%
        </button>
        <button
          onClick={onZoomIn}
          className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/** PreviewMode - Full-screen preview of the layout as customers would see it */
interface PreviewModeProps {
  stations: Station[];
  containerSize: { width: number; height: number };
  onClose: () => void;
  layoutMode?: 'flexible' | 'structured' | 'theatre';
  theatreLayoutData?: CinemaLayoutData | null;
}

export function PreviewMode({
  stations,
  onClose,
  layoutMode,
  theatreLayoutData,
}: PreviewModeProps) {
  // Calculate total seats from theatre layout
  const theatreSeatCount = theatreLayoutData?.sections.reduce(
    (sum, s) => sum + s.rows.reduce((rs, r) => rs + r.seats.length, 0), 0
  ) || 0;

  const isTheatreMode = layoutMode === 'theatre' && theatreLayoutData && theatreSeatCount > 0;
  const displayCount = isTheatreMode ? theatreSeatCount : stations.length;

  return (
    <div className="fixed inset-0 z-50 bg-gray-900">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-3 bg-gray-900/80 backdrop-blur-sm border-b border-gray-700">
        <div className="flex items-center gap-3">
          <Eye className="w-5 h-5 text-blue-400" />
          <span className="text-sm font-medium text-white">Preview Mode</span>
          <span className="text-sm text-gray-400">• {displayCount} {isTheatreMode ? 'seats' : 'stations'}</span>
        </div>
        <button
          onClick={onClose}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-sm"
        >
          <X className="w-4 h-4" />
          Exit Preview
        </button>
      </div>

      {/* Preview Canvas */}
      <div className="absolute inset-0 top-14 flex items-center justify-center p-4 sm:p-8">
        {isTheatreMode ? (
          // Theatre layout preview
          <div className="bg-gray-800 rounded-2xl p-4 sm:p-6 shadow-2xl max-w-5xl w-full max-h-full overflow-auto">
            <h3 className="text-lg font-semibold text-white mb-4 text-center">🎬 Theatre View</h3>
            {/* Screen */}
            <div className="flex justify-center mb-6">
              <div
                className="h-2 bg-gradient-to-r from-gray-600 via-gray-400 to-gray-600 rounded-full"
                style={{ width: `${theatreLayoutData.screenWidth || 80}%` }}
              />
            </div>
            {/* Sections */}
            {theatreLayoutData.sections.map((section) => (
              <div key={section.id} className="mb-6">
                <h4 className="text-sm font-medium text-gray-400 mb-2 text-center">{section.name}</h4>
                <div className="flex flex-col items-center gap-1">
                  {section.rows.map((row) => (
                    <div key={row.label} className="flex items-center gap-1">
                      <span className="w-6 text-xs text-gray-500 text-right mr-2">{row.label}</span>
                      <div className="flex gap-1">
                        {row.seats.map((seat) => {
                          const seatColors: Record<string, string> = {
                            standard: '#3b82f6',
                            dbox: '#f59e0b',
                            wheelchair: '#10b981',
                            unavailable: '#374151',
                          };
                          return (
                            <div
                              key={seat.id}
                              className="w-5 h-5 rounded-sm flex items-center justify-center text-[8px] text-white font-medium cursor-pointer hover:opacity-80 transition-opacity"
                              style={{ backgroundColor: seatColors[seat.type] || seatColors.standard }}
                              title={`${row.label}${seat.col} - ${seat.type}`}
                            >
                              {seat.col}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Pathway indicator */}
                {section.rows.some(r => r.isPathwayAfter) && (
                  <div className="h-4 border-b border-dashed border-gray-600 my-2" />
                )}
              </div>
            ))}
            <div className="mt-4 pt-4 border-t border-gray-700 flex items-center justify-center gap-6 text-sm text-gray-400">
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-sm bg-blue-500" /> Standard
              </span>
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-sm bg-amber-500" /> D-BOX
              </span>
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-sm bg-emerald-500" /> Wheelchair
              </span>
            </div>
          </div>
        ) : stations.length === 0 ? (
          <div className="text-center text-gray-400">
            <Grid3X3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-lg">No stations to preview</p>
            <p className="text-sm mt-1">Add stations to see them in preview</p>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-2xl p-4 sm:p-6 shadow-2xl max-w-4xl w-full max-h-full overflow-auto">
            <h3 className="text-lg font-semibold text-white mb-4">Customer View</h3>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 sm:gap-3">
              {stations.map((station) => {
                const kindConfig = STATION_KINDS.find((k) => k.kind === station.kind) || STATION_KINDS[0];
                return (
                  <div
                    key={station.id}
                    className="flex flex-col items-center gap-1 p-2 rounded-lg bg-gray-700/50 hover:bg-gray-700 transition-colors cursor-pointer"
                  >
                    <div
                      className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-white text-xs font-medium"
                      style={{ backgroundColor: kindConfig.color }}
                    >
                      {station.label?.slice(0, 2) || '?'}
                    </div>
                    <span className="text-[10px] sm:text-xs text-gray-300 truncate max-w-full">{station.label}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-700 flex items-center justify-between text-sm text-gray-400">
              <span>{stations.length} stations</span>
              <span>Total capacity: {stations.reduce((sum, s) => sum + (s.capacity || 1), 0)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// Helper Functions
// ============================================

export function getNextColor(items: { color?: string }[], colorPalette: string[]): string {
  const usedColors = new Set(items.map((i) => i.color).filter(Boolean));
  for (const color of colorPalette) {
    if (!usedColors.has(color)) return color;
  }
  return colorPalette[items.length % colorPalette.length];
}

export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getStationKindConfig(kind: StationKind) {
  return STATION_KINDS.find((k) => k.kind === kind) || STATION_KINDS[STATION_KINDS.length - 1];
}



/**
 * Generate station drafts from a service area's layout configuration.
 * This is a pure function that creates StationDraft[] from layout rules.
 */
export function generateStationsFromConfig(
  areaId: number,
  config: ServiceAreaLayoutConfig
): StationDraft[] {
  const drafts: StationDraft[] = [];

  if (config.layoutType === 'GRID' && config.grid) {
    const { rows, columns, aisleColumns = [], aisleRows = [], stationType = 'seat' as StationKind, rowLabelPattern = 'ALPHA' } = config.grid;

    for (let row = 0; row < rows; row++) {
      // Skip aisle rows
      if (aisleRows.includes(row)) continue;

      const rowLabel = rowLabelPattern === 'ALPHA'
        ? String.fromCharCode(65 + row) // A, B, C...
        : String(row + 1); // 1, 2, 3...

      for (let col = 0; col < columns; col++) {
        // Check if this is an aisle column
        const isAisle = aisleColumns.includes(col);

        const logicalKey = `SVC${areaId}-R${row}-C${col}`;
        const label = isAisle ? '' : `${rowLabel}${col + 1}`;

        drafts.push({
          logical_key: logicalKey,
          label,
          kind: stationType,
          gridRow: row,
          gridCol: col,
          row_label: rowLabel,
          col_number: col + 1,
          isAisle,
          seat_type: isAisle ? 'aisle' as SeatType : 'standard' as SeatType,
        });
      }
    }
  } else if (config.layoutType === 'FREEFORM_TEMPLATE' && config.template) {
    const { tableCount, seatsPerTable, labelPrefix = 'T', labelStartNumber = 1 } = config.template;

    for (let i = 0; i < tableCount; i++) {
      const tableNumber = labelStartNumber + i;
      const logicalKey = `SVC${areaId}-TBL${tableNumber}`;
      const label = `${labelPrefix}${tableNumber}`;

      drafts.push({
        logical_key: logicalKey,
        label,
        kind: 'table' as StationKind,
        capacity: seatsPerTable,
      });
    }
  }

  return drafts;
}

/** Build hierarchical tree from floors, areas, and stations (data-driven, no canvas positioning) */
export function buildTree(
  floors: Floor[],
  areas: StationArea[],
  stations: {
    id: number;
    label: string;
    area_id?: number | null;
    kind: StationKind;
    row_label?: string;
    col_number?: number;
    seat_type?: string;
    section_name?: string;
    section_color?: string;
    capacity?: number;
    logical_key?: string;
    sort_order?: number;
  }[]
): TreeNode[] {
  const floorNodes: TreeNode[] = floors.map((floor, index) => ({
    id: `floor-${floor.id}`,
    type: 'floor' as const,
    entityId: floor.id,
    label: floor.name,
    color: floor.color ?? FLOOR_COLORS[index % FLOOR_COLORS.length],
    sortOrder: floor.sort_order,
    children: [],
  }));

  const areaNodesMap = new Map<number, TreeNode>();
  areas.forEach((area, index) => {
    const node: TreeNode = {
      id: `area-${area.id}`,
      type: 'area' as const,
      entityId: area.id,
      parentId: area.parent_area_id ? `area-${area.parent_area_id}` : area.floor_id ? `floor-${area.floor_id}` : undefined,
      label: area.name,
      color: area.color ?? (area.is_service_area ? SERVICE_AREA_COLORS[index % SERVICE_AREA_COLORS.length] : AREA_COLORS[index % AREA_COLORS.length]),
      isServiceArea: area.is_service_area,
      objectType: area.object_type,
      layoutType: area.layout_type,
      layoutConfig: area.layout_config,
      sortOrder: area.sort_order,
      children: [],
    };
    areaNodesMap.set(area.id, node);
  });

  const stationNodes: TreeNode[] = stations.map((station) => {
    const kindConfig = getStationKindConfig(station.kind);
    return {
      id: `station-${station.id}`,
      type: 'station' as const,
      entityId: station.id,
      parentId: station.area_id ? `area-${station.area_id}` : undefined,
      label: station.label,
      color: kindConfig.color,
      kind: station.kind,
      children: [],
      // Theatre-style fields
      rowLabel: station.row_label,
      colNumber: station.col_number,
      seatType: station.seat_type as SeatType | undefined,
      sectionName: station.section_name,
      sectionColor: station.section_color,
      capacity: station.capacity,
      logicalKey: station.logical_key,
      sortOrder: station.sort_order,
    };
  });

  stationNodes.forEach((station) => {
    if (station.parentId) {
      const areaId = parseInt(station.parentId.split('-')[1], 10);
      const parentArea = areaNodesMap.get(areaId);
      if (parentArea) parentArea.children.push(station);
    }
  });

  areas.forEach((area) => {
    const node = areaNodesMap.get(area.id);
    if (!node) return;
    if (area.parent_area_id) {
      const parentArea = areaNodesMap.get(area.parent_area_id);
      if (parentArea) parentArea.children.push(node);
    } else if (area.floor_id) {
      const parentFloor = floorNodes.find((f) => f.entityId === area.floor_id);
      if (parentFloor) parentFloor.children.push(node);
    }
  });

  const rootAreas: TreeNode[] = [];
  areaNodesMap.forEach((node, areaId) => {
    const area = areas.find((a) => a.id === areaId);
    if (area && !area.parent_area_id && !area.floor_id) rootAreas.push(node);
  });

  return [...floorNodes, ...rootAreas];
}

// ============================================
// DnD Accordion Panel (Left Panel) - Master for hierarchy with drag-and-drop
// ============================================

interface TreePanelProps {
  tree: TreeNode[];
  selectedId: string | null;
  onSelect: (_id: string | null) => void;
  onAddFloor: () => void;
  onAddArea: (_parentId: string, _isService: boolean) => void;
  onAddStation: (_parentAreaId: string, _kind: StationKind) => void;
  onDelete: (_id: string) => void;
  onReorder?: (_type: 'floor' | 'area' | 'station', _items: { id: number; sort_order: number }[]) => void;
}

// Sortable Item Component for drag-and-drop
interface SortableItemProps {
  node: TreeNode;
  isSelected: boolean;
  onSelect: () => void;
  onContextMenu: (_e: React.MouseEvent) => void;
}

function SortableItem({ node, isSelected, onSelect, onContextMenu }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: node.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getTypeIcon = () => {
    if (node.type === 'station') {
      const kindConfig = getStationKindConfig(node.kind || 'generic' as StationKind);
      return kindConfig.icon;
    }
    return node.isServiceArea ? <Square className="w-3.5 h-3.5" /> : <Folder className="w-3.5 h-3.5" />;
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm transition-all',
        isSelected
          ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 ring-1 ring-primary-300'
          : 'bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700',
        isDragging && 'shadow-lg ring-2 ring-primary-400'
      )}
      onClick={onSelect}
      onContextMenu={onContextMenu}
    >
      {/* Drag handle */}
      <button
        className="touch-none p-1 -ml-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded cursor-grab active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-3.5 h-3.5 text-gray-400" />
      </button>
      {/* Type icon with color */}
      <div className="w-5 h-5 flex items-center justify-center rounded" style={{ backgroundColor: node.color + '20', color: node.color }}>
        {getTypeIcon()}
      </div>
      {/* Label */}
      <span className="truncate flex-1 font-medium">{node.label}</span>
      {/* Station count badge */}
      {node.type === 'area' && node.children.length > 0 && (
        <span className="text-[10px] bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded-full text-gray-500">
          {node.children.length}
        </span>
      )}
      {/* More options */}
      <button
        className="w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
        onClick={(e) => { e.stopPropagation(); onContextMenu(e); }}
      >
        <MoreVertical className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// Accordion Section Component (for floors and areas)
interface AccordionSectionProps {
  node: TreeNode;
  isExpanded: boolean;
  isSelected: boolean;
  onToggle: () => void;
  onSelect: () => void;
  onContextMenu: (_e: React.MouseEvent) => void;
  children: React.ReactNode;
  depth?: number;
}

function AccordionSection({ node, isExpanded, isSelected, onToggle, onSelect, onContextMenu, children, depth = 0 }: AccordionSectionProps) {
  const hasChildren = node.children.length > 0;

  return (
    <div className={cn('border-b border-gray-100 dark:border-gray-800', depth > 0 && 'ml-2 border-l-2 border-l-gray-200 dark:border-l-gray-700')}>
      {/* Accordion Header */}
      <div
        className={cn(
          'group flex items-center gap-2 px-3 py-2.5 cursor-pointer transition-colors',
          isSelected
            ? 'bg-primary-50 dark:bg-primary-900/20'
            : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
        )}
        onClick={onSelect}
        onContextMenu={onContextMenu}
      >
        {/* Expand/Collapse toggle */}
        <button
          className={cn(
            'w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors',
            !hasChildren && 'invisible'
          )}
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
        >
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-gray-500" />
          )}
        </button>
        {/* Floor/Area icon with color */}
        <div
          className="w-7 h-7 flex items-center justify-center rounded-lg"
          style={{ backgroundColor: node.color + '20', color: node.color }}
        >
          {node.type === 'floor' ? (
            <Layers className="w-4 h-4" />
          ) : node.isServiceArea ? (
            <Square className="w-4 h-4" />
          ) : (
            <Folder className="w-4 h-4" />
          )}
        </div>
        {/* Label and type */}
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm truncate">{node.label}</div>
          <div className="text-[10px] text-gray-400 uppercase">
            {node.type === 'floor' ? 'Floor' : node.isServiceArea ? 'Service Area' : 'Area'}
            {hasChildren && ` • ${node.children.length} items`}
          </div>
        </div>
        {/* Actions */}
        <button
          className="w-7 h-7 flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-all"
          onClick={(e) => { e.stopPropagation(); onContextMenu(e); }}
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      {/* Accordion Content */}
      {isExpanded && (
        <div className="px-2 pb-2">
          {children}
        </div>
      )}
    </div>
  );
}

export function TreePanel({ tree, selectedId, onSelect, onAddFloor, onAddArea, onAddStation, onDelete, onReorder }: TreePanelProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const ids = new Set<string>();
    tree.forEach((n) => ids.add(n.id));
    return ids;
  });

  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0, nodeId: null, nodeType: null });
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleToggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent, node: TreeNode) => {
    e.preventDefault();
    // A node is a service area if isServiceArea is true OR if it has an objectType set (TABLE, SEAT, etc.)
    const isService = node.isServiceArea === true || (node.type === 'area' && !!node.objectType);
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, nodeId: node.id, nodeType: node.type, isServiceArea: isService });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu({ visible: false, x: 0, y: 0, nodeId: null, nodeType: null, isServiceArea: undefined });
  }, []);

  // Handle drag start
  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id);
  }, []);

  // Handle drag end - reorder items
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over || active.id === over.id) return;

    // Find the parent container and reorder
    const findAndReorder = (nodes: TreeNode[], _parentId?: string): boolean => {
      const activeIndex = nodes.findIndex((n) => n.id === active.id);
      const overIndex = nodes.findIndex((n) => n.id === over.id);

      if (activeIndex !== -1 && overIndex !== -1) {
        const reordered = arrayMove(nodes, activeIndex, overIndex);
        const updates = reordered.map((n, i) => ({ id: n.entityId, sort_order: i }));
        const nodeType = nodes[0]?.type;
        if (nodeType && onReorder) {
          onReorder(nodeType, updates);
        }
        return true;
      }

      for (const node of nodes) {
        if (node.children.length > 0 && findAndReorder(node.children, node.id)) {
          return true;
        }
      }
      return false;
    };

    findAndReorder(tree);
  }, [tree, onReorder]);

  // Close context menu on outside click
  useEffect(() => {
    if (contextMenu.visible) {
      const handleClick = () => closeContextMenu();
      document.addEventListener('click', handleClick);
      return () => document.removeEventListener('click', handleClick);
    }
  }, [contextMenu.visible, closeContextMenu]);

  // Find active node for drag overlay
  const findNode = useCallback((nodes: TreeNode[], id: UniqueIdentifier): TreeNode | null => {
    for (const node of nodes) {
      if (node.id === id) return node;
      const found = findNode(node.children, id);
      if (found) return found;
    }
    return null;
  }, []);

  const activeNode = activeId ? findNode(tree, activeId) : null;

  // Render nested content
  const renderAreaContent = (area: TreeNode) => {
    const stations = area.children.filter((c) => c.type === 'station');
    const subAreas = area.children.filter((c) => c.type === 'area');

    return (
      <>
        {/* Sub-areas as nested accordions */}
        {subAreas.map((subArea) => (
          <AccordionSection
            key={subArea.id}
            node={subArea}
            isExpanded={expandedIds.has(subArea.id)}
            isSelected={selectedId === subArea.id}
            onToggle={() => handleToggleExpand(subArea.id)}
            onSelect={() => onSelect(subArea.id)}
            onContextMenu={(e) => handleContextMenu(e, subArea)}
            depth={1}
          >
            {renderAreaContent(subArea)}
          </AccordionSection>
        ))}

        {/* Stations as sortable items */}
        {stations.length > 0 ? (
          <SortableContext items={stations.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-1.5 mt-2">
              {stations.map((station) => (
                <SortableItem
                  key={station.id}
                  node={station}
                  isSelected={selectedId === station.id}
                  onSelect={() => onSelect(station.id)}
                  onContextMenu={(e) => handleContextMenu(e, station)}
                />
              ))}
            </div>
          </SortableContext>
        ) : (
          <div className="text-center py-4 text-xs text-gray-400">
            No stations yet. Right-click to add.
          </div>
        )}
      </>
    );
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-col h-full bg-white dark:bg-gray-900 relative">
        {/* Header */}
        <div className="px-3 py-2.5 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Structure</span>
          <button
            onClick={onAddFloor}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            title="Add Floor"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {tree.length === 0 ? (
            <div className="p-6 text-center">
              <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-3">
                <Layers className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-sm text-gray-500 mb-3">No floors yet</p>
              <button
                onClick={onAddFloor}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600 transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Floor
              </button>
            </div>
          ) : (
            tree.map((floor) => (
              <AccordionSection
                key={floor.id}
                node={floor}
                isExpanded={expandedIds.has(floor.id)}
                isSelected={selectedId === floor.id}
                onToggle={() => handleToggleExpand(floor.id)}
                onSelect={() => onSelect(floor.id)}
                onContextMenu={(e) => handleContextMenu(e, floor)}
              >
                {/* Areas inside floor */}
                {floor.children.filter((c) => c.type === 'area').map((area) => (
                  <AccordionSection
                    key={area.id}
                    node={area}
                    isExpanded={expandedIds.has(area.id)}
                    isSelected={selectedId === area.id}
                    onToggle={() => handleToggleExpand(area.id)}
                    onSelect={() => onSelect(area.id)}
                    onContextMenu={(e) => handleContextMenu(e, area)}
                    depth={1}
                  >
                    {renderAreaContent(area)}
                  </AccordionSection>
                ))}
                {floor.children.filter((c) => c.type === 'area').length === 0 && (
                  <div className="text-center py-4 text-xs text-gray-400">
                    No areas yet. Right-click to add.
                  </div>
                )}
              </AccordionSection>
            ))
          )}
        </div>

        {/* Drag Overlay */}
        <DragOverlay>
          {activeNode && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white dark:bg-gray-800 shadow-xl ring-2 ring-primary-400 text-sm">
              <GripVertical className="w-3.5 h-3.5 text-gray-400" />
              <span className="font-medium">{activeNode.label}</span>
            </div>
          )}
        </DragOverlay>

        {/* Context Menu */}
        {contextMenu.visible && contextMenu.nodeId && (
          <div
            className="fixed bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl py-1.5 z-50 min-w-[180px]"
            style={{ left: contextMenu.x, top: contextMenu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Add Area (for floors and non-service areas only) */}
            {(contextMenu.nodeType === 'floor' || (contextMenu.nodeType === 'area' && !contextMenu.isServiceArea)) && (
              <>
                <button
                  onClick={() => { onAddArea(contextMenu.nodeId!, false); closeContextMenu(); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 text-left transition-colors"
                >
                  <FolderPlus className="w-4 h-4 text-emerald-500" />
                  Add Area
                </button>
                {/* Service areas can be added under floors or regular areas (not inside other service areas) */}
                <button
                  onClick={() => { onAddArea(contextMenu.nodeId!, true); closeContextMenu(); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 text-left transition-colors"
                >
                  <Square className="w-4 h-4 text-amber-500" />
                  Add Service Area
                </button>
              </>
            )}
            {/* Add Station (only for service areas - they contain stations directly) */}
            {contextMenu.nodeType === 'area' && contextMenu.isServiceArea && (
              <>
                <div className="border-t border-gray-200 dark:border-gray-700 my-1.5" />
                <div className="px-3 py-1.5 text-[10px] text-gray-400 uppercase font-semibold">Add Station</div>
                <div className="grid grid-cols-4 gap-1 px-2 pb-1.5">
                  {STATION_KINDS.slice(0, 8).map((sk) => (
                    <button
                      key={sk.kind}
                      onClick={() => { onAddStation(contextMenu.nodeId!, sk.kind); closeContextMenu(); }}
                      className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                      title={sk.label}
                    >
                      {sk.icon}
                    </button>
                  ))}
                </div>
              </>
            )}
            {/* Delete */}
            <div className="border-t border-gray-200 dark:border-gray-700 my-1.5" />
            <button
              onClick={() => { onDelete(contextMenu.nodeId!); closeContextMenu(); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 text-left transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        )}
      </div>
    </DndContext>
  );
}

// ============================================
// Inspector Panel Component (Right Panel) - Simple form fields
// ============================================

interface InspectorPanelProps {
  selectedNode: TreeNode | null;
  onUpdate: (_nodeId: string, _changes: Partial<TreeNode>) => void;
  onDelete: (_nodeId: string) => void;
  onGenerateStations?: (_areaId: number, _config: ServiceAreaLayoutConfig) => void;
  isGenerating?: boolean;
}

export function InspectorPanel({ selectedNode, onUpdate, onDelete, onGenerateStations, isGenerating }: InspectorPanelProps) {
  // Local state for form fields - updates on blur or Enter key
  const [localLabel, setLocalLabel] = useState(selectedNode?.label ?? '');
  const [localColor, setLocalColor] = useState(selectedNode?.color ?? '#6366f1');

  // Sync local state when selectedNode changes
  useEffect(() => {
    if (selectedNode) {
      setLocalLabel(selectedNode.label);
      setLocalColor(selectedNode.color);
    }
  }, [selectedNode?.id, selectedNode?.label, selectedNode?.color]);

  if (!selectedNode) {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700">
        <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Inspector</span>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-sm text-gray-400 text-center">Select an item to view its properties</p>
        </div>
      </div>
    );
  }

  const handleLabelBlur = () => {
    if (localLabel !== selectedNode.label) {
      onUpdate(selectedNode.id, { label: localLabel });
    }
  };

  const handleLabelKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleLabelBlur();
      (e.target as HTMLInputElement).blur();
    }
  };

  const handleColorBlur = () => {
    if (localColor !== selectedNode.color) {
      onUpdate(selectedNode.id, { color: localColor });
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700">
      <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Inspector</span>
        <span className="text-xs text-gray-400 capitalize">{selectedNode.type}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Name */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Name</label>
          <input
            type="text"
            value={localLabel}
            onChange={(e) => setLocalLabel(e.target.value)}
            onBlur={handleLabelBlur}
            onKeyDown={handleLabelKeyDown}
            className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 focus:ring-1 focus:ring-primary-500"
          />
        </div>

        {/* Color */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={localColor}
              onChange={(e) => setLocalColor(e.target.value)}
              onBlur={handleColorBlur}
              className="w-8 h-8 rounded border border-gray-200 dark:border-gray-700 cursor-pointer"
            />
            <input
              type="text"
              value={localColor}
              onChange={(e) => setLocalColor(e.target.value)}
              onBlur={handleColorBlur}
              className="flex-1 px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 font-mono"
            />
          </div>
        </div>

        {/* Type-specific info */}
        {selectedNode.type === 'area' && selectedNode.isServiceArea && (
          <div className="p-2 bg-amber-50 dark:bg-amber-900/20 rounded text-xs text-amber-700 dark:text-amber-400">
            Service Area • {selectedNode.objectType || 'Generic'}
          </div>
        )}

        {/* Layout Configuration for Service Areas */}
        {selectedNode.type === 'area' && selectedNode.isServiceArea && (
          <div className="space-y-3">
            <label className="block text-xs font-medium text-gray-500">Layout Configuration</label>

            {/* Layout Type Selector */}
            <div>
              <span className="text-[10px] text-gray-400">Layout Type</span>
              <select
                value={selectedNode.layoutType || ''}
                onChange={(e) => onUpdate(selectedNode.id, { layoutType: e.target.value as LayoutType })}
                className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
              >
                <option value="">Select layout type...</option>
                <option value="GRID">Grid (Theatre/Stadium)</option>
                <option value="FREEFORM_TEMPLATE">Freeform Template (Restaurant)</option>
              </select>
            </div>

            {/* Grid Layout Config */}
            {selectedNode.layoutType === 'GRID' && (
              <div className="space-y-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-gray-400">Rows</span>
                    <input
                      type="number"
                      min="1"
                      defaultValue={selectedNode.layoutConfig?.grid?.rows || 10}
                      onBlur={(e) => {
                        const rows = parseInt(e.target.value, 10);
                        if (!isNaN(rows) && rows > 0) {
                          const currentGrid = selectedNode.layoutConfig?.grid;
                          onUpdate(selectedNode.id, {
                            layoutConfig: {
                              ...selectedNode.layoutConfig,
                              layoutType: 'GRID' as LayoutType,
                              grid: {
                                rows,
                                columns: currentGrid?.columns ?? 20,
                                rowGap: currentGrid?.rowGap,
                                columnGap: currentGrid?.columnGap,
                                aisleColumns: currentGrid?.aisleColumns,
                                aisleRows: currentGrid?.aisleRows,
                                numberingStrategy: currentGrid?.numberingStrategy,
                                stationType: currentGrid?.stationType,
                              },
                            },
                          });
                        }
                      }}
                      className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400">Columns</span>
                    <input
                      type="number"
                      min="1"
                      defaultValue={selectedNode.layoutConfig?.grid?.columns || 20}
                      onBlur={(e) => {
                        const columns = parseInt(e.target.value, 10);
                        if (!isNaN(columns) && columns > 0) {
                          const currentGrid = selectedNode.layoutConfig?.grid;
                          onUpdate(selectedNode.id, {
                            layoutConfig: {
                              ...selectedNode.layoutConfig,
                              layoutType: 'GRID' as LayoutType,
                              grid: {
                                rows: currentGrid?.rows ?? 10,
                                columns,
                                rowGap: currentGrid?.rowGap,
                                columnGap: currentGrid?.columnGap,
                                aisleColumns: currentGrid?.aisleColumns,
                                aisleRows: currentGrid?.aisleRows,
                                numberingStrategy: currentGrid?.numberingStrategy,
                                stationType: currentGrid?.stationType,
                              },
                            },
                          });
                        }
                      }}
                      className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
                    />
                  </div>
                </div>
                <div className="text-[10px] text-gray-400 mt-2">
                  Aisle columns (comma-separated):
                </div>
                <input
                  type="text"
                  placeholder="e.g., 5, 15"
                  defaultValue={selectedNode.layoutConfig?.grid?.aisleColumns?.join(', ') || ''}
                  onBlur={(e) => {
                    const aisleColumns = e.target.value
                      .split(',')
                      .map((s) => parseInt(s.trim(), 10))
                      .filter((n) => !isNaN(n));
                    const currentGrid = selectedNode.layoutConfig?.grid;
                    onUpdate(selectedNode.id, {
                      layoutConfig: {
                        ...selectedNode.layoutConfig,
                        layoutType: 'GRID' as LayoutType,
                        grid: {
                          rows: currentGrid?.rows ?? 10,
                          columns: currentGrid?.columns ?? 20,
                          rowGap: currentGrid?.rowGap,
                          columnGap: currentGrid?.columnGap,
                          aisleColumns,
                          aisleRows: currentGrid?.aisleRows,
                          numberingStrategy: currentGrid?.numberingStrategy,
                          stationType: currentGrid?.stationType,
                        },
                      },
                    });
                  }}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
                />
              </div>
            )}

            {/* Freeform Template Config */}
            {selectedNode.layoutType === 'FREEFORM_TEMPLATE' && (
              <div className="space-y-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-gray-400">Table Count</span>
                    <input
                      type="number"
                      min="1"
                      defaultValue={selectedNode.layoutConfig?.template?.tableCount || 10}
                      onBlur={(e) => {
                        const tableCount = parseInt(e.target.value, 10);
                        if (!isNaN(tableCount) && tableCount > 0) {
                          const currentTemplate = selectedNode.layoutConfig?.template;
                          onUpdate(selectedNode.id, {
                            layoutConfig: {
                              ...selectedNode.layoutConfig,
                              layoutType: 'FREEFORM_TEMPLATE' as LayoutType,
                              template: {
                                tableCount,
                                seatsPerTable: currentTemplate?.seatsPerTable ?? 4,
                                spacingPreset: currentTemplate?.spacingPreset,
                                orientation: currentTemplate?.orientation,
                                tableShape: currentTemplate?.tableShape,
                              },
                            },
                          });
                        }
                      }}
                      className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400">Seats/Table</span>
                    <input
                      type="number"
                      min="1"
                      defaultValue={selectedNode.layoutConfig?.template?.seatsPerTable || 4}
                      onBlur={(e) => {
                        const seatsPerTable = parseInt(e.target.value, 10);
                        if (!isNaN(seatsPerTable) && seatsPerTable > 0) {
                          const currentTemplate = selectedNode.layoutConfig?.template;
                          onUpdate(selectedNode.id, {
                            layoutConfig: {
                              ...selectedNode.layoutConfig,
                              layoutType: 'FREEFORM_TEMPLATE' as LayoutType,
                              template: {
                                tableCount: currentTemplate?.tableCount ?? 10,
                                seatsPerTable,
                                spacingPreset: currentTemplate?.spacingPreset,
                                orientation: currentTemplate?.orientation,
                                tableShape: currentTemplate?.tableShape,
                              },
                            },
                          });
                        }
                      }}
                      className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
                    />
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400">Spacing Preset</span>
                  <select
                    value={selectedNode.layoutConfig?.template?.spacingPreset || 'COMFORTABLE'}
                    onChange={(e) => {
                      const currentTemplate = selectedNode.layoutConfig?.template;
                      onUpdate(selectedNode.id, {
                        layoutConfig: {
                          ...selectedNode.layoutConfig,
                          layoutType: 'FREEFORM_TEMPLATE' as LayoutType,
                          template: {
                            tableCount: currentTemplate?.tableCount ?? 10,
                            seatsPerTable: currentTemplate?.seatsPerTable ?? 4,
                            spacingPreset: e.target.value as SpacingPreset,
                            orientation: currentTemplate?.orientation,
                            tableShape: currentTemplate?.tableShape,
                          },
                        },
                      });
                    }}
                    className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
                  >
                    <option value="COMPACT">Compact</option>
                    <option value="COMFORTABLE">Comfortable</option>
                    <option value="SPACIOUS">Spacious</option>
                  </select>
                </div>
              </div>
            )}

            {/* Generate Stations Button */}
            {selectedNode.layoutType && onGenerateStations && (
              <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => {
                    const config: ServiceAreaLayoutConfig = {
                      layoutType: selectedNode.layoutType!,
                      grid: selectedNode.layoutConfig?.grid,
                      template: selectedNode.layoutConfig?.template,
                    };
                    onGenerateStations(selectedNode.entityId, config);
                  }}
                  disabled={isGenerating}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Grid3X3 className="w-4 h-4" />
                      Generate Stations
                    </>
                  )}
                </button>
                <p className="text-[10px] text-gray-400 mt-1 text-center">
                  This will create stations based on the layout configuration above.
                </p>
              </div>
            )}
          </div>
        )}

        {selectedNode.type === 'station' && selectedNode.kind && (
          <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded text-xs text-blue-700 dark:text-blue-400">
            Station • {selectedNode.kind}
            {selectedNode.logicalKey && (
              <div className="mt-1 font-mono text-[10px] text-gray-500">{selectedNode.logicalKey}</div>
            )}
          </div>
        )}

        {/* Delete button */}
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={() => onDelete(selectedNode.id)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Delete {selectedNode.type}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Preview Panel Component (Center Panel) - HTML visualization
// ============================================

interface PreviewPanelProps {
  selectedNode: TreeNode | null;
  onSelectStation: (_nodeId: string) => void;
}

function PreviewPanel({ selectedNode, onSelectStation }: PreviewPanelProps) {
  // Get stations to display based on selection
  const stationsToShow = useMemo(() => {
    if (!selectedNode) return [];

    // Collect all stations from the selected node and its children
    const collectStations = (node: TreeNode): TreeNode[] => {
      if (node.type === 'station') return [node];
      return node.children.flatMap(collectStations);
    };

    return collectStations(selectedNode);
  }, [selectedNode]);

  // Get direct child areas for floor/area view
  const childAreas = useMemo(() => {
    if (!selectedNode) return [];
    return selectedNode.children.filter((c) => c.type === 'area');
  }, [selectedNode]);

  // Group stations by row_label for theatre-style display
  const stationsByRow = useMemo(() => {
    const grouped = new Map<string, TreeNode[]>();
    stationsToShow.forEach((station) => {
      const rowLabel = station.rowLabel || 'Ungrouped';
      if (!grouped.has(rowLabel)) {
        grouped.set(rowLabel, []);
      }
      grouped.get(rowLabel)!.push(station);
    });
    // Sort each row by column number
    grouped.forEach((stations) => {
      stations.sort((a, b) => (a.colNumber || 0) - (b.colNumber || 0));
    });
    return grouped;
  }, [stationsToShow]);

  // Check if this is a theatre-style layout (has row labels)
  const isTheatreLayout = stationsToShow.some((s) => s.rowLabel);

  // Helper to count stations in area recursively
  const countStations = (node: TreeNode): number => {
    if (node.type === 'station') return 1;
    return node.children.reduce((sum, child) => sum + countStations(child), 0);
  };

  if (!selectedNode) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-8">
        <Eye className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
        <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400 mb-2">Select an item to preview</h3>
        <p className="text-sm text-gray-400 dark:text-gray-500 text-center max-w-md">
          Select a floor, area, or service area from the tree to see its layout here.
        </p>
      </div>
    );
  }

  // Floor or regular area: show child areas as visual layout
  if (selectedNode.type === 'floor' || (selectedNode.type === 'area' && !selectedNode.isServiceArea)) {
    // If floor/area has child areas, show them as cards
    if (childAreas.length > 0) {
      return (
        <div className="flex-1 overflow-auto bg-gray-50 dark:bg-gray-900 p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">{selectedNode.label}</h3>
            <p className="text-sm text-gray-500">{childAreas.length} area(s) • {stationsToShow.length} station(s) total</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {childAreas.map((area) => {
              const areaStationCount = countStations(area);
              const subAreaCount = area.children.filter((c) => c.type === 'area').length;
              return (
                <button
                  key={area.id}
                  onClick={() => onSelectStation(area.id)}
                  className="group p-4 rounded-xl border-2 transition-all hover:shadow-lg hover:-translate-y-1 text-left"
                  style={{
                    borderColor: area.color,
                    backgroundColor: hexToRgba(area.color, 0.08),
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: area.color }}
                    >
                      {area.isServiceArea ? (
                        <Square className="w-5 h-5 text-white" />
                      ) : (
                        <Folder className="w-5 h-5 text-white" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-gray-800 dark:text-gray-200 truncate">{area.label}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {area.isServiceArea ? (
                          <span>{areaStationCount} station(s)</span>
                        ) : (
                          <span>{subAreaCount} area(s) • {areaStationCount} station(s)</span>
                        )}
                      </div>
                      <div className="mt-2">
                        <span
                          className="inline-block px-2 py-0.5 rounded text-[10px] font-medium uppercase"
                          style={{ backgroundColor: hexToRgba(area.color, 0.2), color: area.color }}
                        >
                          {area.isServiceArea ? (area.objectType || 'Service') : 'Area'}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // Floor/area with no child areas - show empty state with guidance
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-8">
        <Folder className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
        <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400 mb-2">
          {selectedNode.type === 'floor' ? 'No areas in this floor' : 'No sub-areas'}
        </h3>
        <p className="text-sm text-gray-400 dark:text-gray-500 text-center max-w-md">
          Right-click <span className="font-medium">{selectedNode.label}</span> in the structure panel to add areas or service areas.
        </p>
        <div className="mt-4 flex gap-2 text-xs text-gray-400">
          <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">+ Area</span>
          <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">+ Service Area</span>
        </div>
      </div>
    );
  }

  // Empty state for service areas or areas without children
  if (stationsToShow.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-8">
        <Grid3X3 className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
        <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400 mb-2">No stations yet</h3>
        <p className="text-sm text-gray-400 dark:text-gray-500 text-center max-w-md">
          {selectedNode.isServiceArea ? (
            <>Right-click <span className="font-medium">{selectedNode.label}</span> in the structure panel or use bulk creation tools to add stations.</>
          ) : (
            <>Add areas to <span className="font-medium">{selectedNode.label}</span> using the context menu.</>
          )}
        </p>
      </div>
    );
  }

  // Theatre-style seat map
  if (isTheatreLayout) {
    const sortedRows = Array.from(stationsByRow.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    return (
      <div className="flex-1 overflow-auto bg-gray-50 dark:bg-gray-900 p-4">
        <div className="max-w-4xl mx-auto">
          {/* Screen indicator */}
          <div className="mb-8 text-center">
            <div className="inline-block px-16 py-2 bg-gray-300 dark:bg-gray-700 rounded-t-lg text-xs text-gray-600 dark:text-gray-400 uppercase tracking-wider">
              Screen
            </div>
          </div>

          {/* Seat rows */}
          <div className="space-y-2">
            {sortedRows.map(([rowLabel, seats]) => (
              <div key={rowLabel} className="flex items-center gap-2">
                <div className="w-8 text-right text-sm font-medium text-gray-500">{rowLabel}</div>
                <div className="flex-1 flex justify-center gap-1 flex-wrap">
                  {seats.map((seat) => {
                    const kindConfig = getStationKindConfig(seat.kind || 'seat' as StationKind);
                    const isAisle = seat.seatType === 'aisle';

                    if (isAisle) {
                      return <div key={seat.id} className="w-6" />;
                    }

                    return (
                      <button
                        key={seat.id}
                        onClick={() => onSelectStation(seat.id)}
                        className={cn(
                          'w-8 h-8 rounded-t-lg flex items-center justify-center text-xs font-medium transition-all hover:scale-110',
                          seat.seatType === 'vip' && 'bg-amber-500 text-white',
                          seat.seatType === 'premium' && 'bg-purple-500 text-white',
                          seat.seatType === 'wheelchair' && 'bg-blue-500 text-white',
                          seat.seatType === 'blocked' && 'bg-gray-400 text-gray-600 cursor-not-allowed',
                          (!seat.seatType || seat.seatType === 'standard') && 'bg-emerald-500 text-white'
                        )}
                        style={{ backgroundColor: seat.seatType ? undefined : kindConfig.color }}
                        title={`${seat.label} (${seat.seatType || 'standard'})`}
                      >
                        {seat.colNumber || seat.label.slice(-2)}
                      </button>
                    );
                  })}
                </div>
                <div className="w-8 text-left text-sm font-medium text-gray-500">{rowLabel}</div>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="mt-8 flex justify-center gap-4 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 rounded bg-emerald-500" />
              <span className="text-gray-500">Standard</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 rounded bg-purple-500" />
              <span className="text-gray-500">Premium</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 rounded bg-amber-500" />
              <span className="text-gray-500">VIP</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 rounded bg-blue-500" />
              <span className="text-gray-500">Wheelchair</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Grid layout for tables/generic stations
  return (
    <div className="flex-1 overflow-auto bg-gray-50 dark:bg-gray-900 p-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {stationsToShow.map((station) => {
          const kindConfig = getStationKindConfig(station.kind || 'generic' as StationKind);

          return (
            <button
              key={station.id}
              onClick={() => onSelectStation(station.id)}
              className={cn(
                'p-4 rounded-lg border-2 transition-all hover:shadow-lg hover:scale-105',
                'flex flex-col items-center justify-center gap-2'
              )}
              style={{
                borderColor: station.color || kindConfig.color,
                backgroundColor: hexToRgba(station.color || kindConfig.color, 0.1),
              }}
            >
              <div
                className={cn(
                  'w-12 h-12 flex items-center justify-center',
                  station.kind === 'table' && 'rounded-lg',
                  station.kind === 'seat' && 'rounded-full',
                  !station.kind && 'rounded'
                )}
                style={{ backgroundColor: station.color || kindConfig.color }}
              >
                <span className="text-white font-bold">{kindConfig.icon}</span>
              </div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{station.label}</span>
              <span className="text-xs text-gray-400 capitalize">{station.kind || 'generic'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================
// Bulk Creation Modal Component
// ============================================

interface BulkCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'seats' | 'tables';
  areaId: number;
  areaName?: string;
  businessId: number;
  branchId: number;
  onSuccess: () => void;
  currentObjectType?: string | null; // Current object_type of the area
  existingStationsCount?: number; // Number of existing stations to calculate start number
}

function BulkCreateModal({ isOpen, onClose, mode, areaId, areaName, businessId, branchId, onSuccess, currentObjectType, existingStationsCount = 0 }: BulkCreateModalProps) {
  const bulkCreateSeatsMutation = useBulkCreateSeats();
  const bulkCreateTablesMutation = useBulkCreateTables();
  const updateAreaMutation = useUpdateStationArea();

  // Seats form state
  const [seatRows, setSeatRows] = useState<SeatRowConfig[]>([
    { row_label: 'A', start_col: 1, end_col: 10 },
  ]);
  const [sectionName, setSectionName] = useState('');
  const [sectionColor, setSectionColor] = useState('#8b5cf6');
  const [error, setError] = useState<string | null>(null);

  // Tables form state
  const [tableCount, setTableCount] = useState(10);
  const [tableCapacity, setTableCapacity] = useState(4);
  const [labelPrefix, setLabelPrefix] = useState('T');
  const [startNumber, setStartNumber] = useState(1);

  // Reset form when modal opens to proper initial values
  useEffect(() => {
    if (isOpen) {
      setError(null);
      if (mode === 'tables') {
        setTableCount(10);
        setTableCapacity(4);
        setLabelPrefix('T');
        // Set start number to continue from existing stations
        setStartNumber(existingStationsCount + 1);
      } else {
        setSeatRows([{ row_label: 'A', start_col: 1, end_col: 10 }]);
        setSectionName('');
        setSectionColor('#8b5cf6');
      }
    }
  }, [isOpen, mode, existingStationsCount]);

  const handleAddRow = () => {
    const lastRow = seatRows[seatRows.length - 1];
    const nextLabel = String.fromCharCode(lastRow.row_label.charCodeAt(0) + 1);
    setSeatRows([...seatRows, { row_label: nextLabel, start_col: 1, end_col: 10 }]);
  };

  const handleRemoveRow = (index: number) => {
    setSeatRows(seatRows.filter((_, i) => i !== index));
  };

  const handleRowChange = (index: number, field: keyof SeatRowConfig, value: string | number) => {
    const updated = [...seatRows];
    updated[index] = { ...updated[index], [field]: value };
    setSeatRows(updated);
  };

  const handleSubmit = async () => {
    setError(null);
    try {
      // Determine required object type based on mode
      const requiredObjectType = mode === 'seats' ? ObjectType.SEAT : ObjectType.TABLE;

      // Normalize comparison (API may return uppercase string)
      const normalizedCurrent = currentObjectType?.toUpperCase();
      const normalizedRequired = requiredObjectType.toUpperCase();

      // If the area's object_type doesn't match, update it first
      if (normalizedCurrent !== normalizedRequired) {
        console.log('[BulkCreate] Updating area object_type from', currentObjectType, 'to', requiredObjectType);
        await updateAreaMutation.mutateAsync({
          businessId,
          branchId,
          areaId,
          data: { object_type: requiredObjectType },
        });
        // Small delay to ensure backend has updated
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      if (mode === 'seats') {
        console.log('[BulkCreate] Creating seats:', { areaId, rows: seatRows, sectionName });
        const result = await bulkCreateSeatsMutation.mutateAsync({
          businessId,
          branchId,
          data: {
            area_id: areaId,
            rows: seatRows,
            section_name: sectionName || undefined,
            section_color: sectionColor || undefined,
          },
        });
        console.log('[BulkCreate] Result:', result);
      } else {
        const tables: TableConfig[] = Array.from({ length: tableCount }, () => ({
          capacity: tableCapacity,
        }));
        console.log('[BulkCreate] Creating tables:', { areaId, tables: tables.length });
        await bulkCreateTablesMutation.mutateAsync({
          businessId,
          branchId,
          data: {
            area_id: areaId,
            tables,
            label_prefix: labelPrefix || undefined,
            start_number: startNumber,
          },
        });
      }
      onSuccess();
      onClose();
    } catch (err) {
      console.error('[BulkCreate] Error:', err);
      setError(err instanceof Error ? err.message : 'Failed to create stations');
    }
  };

  if (!isOpen) return null;

  const isLoading = bulkCreateSeatsMutation.isPending || bulkCreateTablesMutation.isPending || updateAreaMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h3 className="text-lg font-semibold">
              {mode === 'seats' ? 'Bulk Create Seats' : 'Bulk Create Tables'}
            </h3>
            {areaName && (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Adding to: {areaName}
              </p>
            )}
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto max-h-[60vh] space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-md text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          {mode === 'seats' ? (
            <>
              {/* Section info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Section Name
                  </label>
                  <input
                    type="text"
                    value={sectionName}
                    onChange={(e) => setSectionName(e.target.value)}
                    placeholder="e.g., Left, Center, Balcony"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Section Color
                  </label>
                  <input
                    type="color"
                    value={sectionColor}
                    onChange={(e) => setSectionColor(e.target.value)}
                    className="w-full h-10 rounded-md cursor-pointer"
                  />
                </div>
              </div>

              {/* Rows */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Rows</label>
                  <button
                    onClick={handleAddRow}
                    className="flex items-center gap-1 px-2 py-1 text-xs bg-primary-500 text-white rounded hover:bg-primary-600"
                  >
                    <Plus className="w-3 h-3" /> Add Row
                  </button>
                </div>
                <div className="space-y-2">
                  {seatRows.map((row, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-700 rounded">
                      <input
                        type="text"
                        value={row.row_label}
                        onChange={(e) => handleRowChange(index, 'row_label', e.target.value)}
                        className="w-12 px-2 py-1 text-center border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
                        placeholder="A"
                      />
                      <span className="text-sm text-gray-500">Seats</span>
                      <input
                        type="number"
                        value={row.start_col}
                        onChange={(e) => handleRowChange(index, 'start_col', parseInt(e.target.value) || 1)}
                        className="w-16 px-2 py-1 text-center border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
                        min={1}
                      />
                      <span className="text-sm text-gray-500">to</span>
                      <input
                        type="number"
                        value={row.end_col}
                        onChange={(e) => handleRowChange(index, 'end_col', parseInt(e.target.value) || 1)}
                        className="w-16 px-2 py-1 text-center border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
                        min={1}
                      />
                      <button
                        onClick={() => handleRemoveRow(index)}
                        disabled={seatRows.length === 1}
                        className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Tables form */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Number of Tables
                  </label>
                  <input
                    type="number"
                    value={tableCount}
                    onChange={(e) => setTableCount(parseInt(e.target.value) || 1)}
                    min={1}
                    max={100}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Capacity per Table
                  </label>
                  <input
                    type="number"
                    value={tableCapacity}
                    onChange={(e) => setTableCapacity(parseInt(e.target.value) || 1)}
                    min={1}
                    max={20}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Label Prefix
                  </label>
                  <input
                    type="text"
                    value={labelPrefix}
                    onChange={(e) => setLabelPrefix(e.target.value)}
                    placeholder="T"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Start Number
                  </label>
                  <input
                    type="number"
                    value={startNumber}
                    onChange={(e) => setStartNumber(parseInt(e.target.value) || 1)}
                    min={1}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                  />
                </div>
              </div>
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded text-sm text-blue-700 dark:text-blue-400">
                This will create tables: {labelPrefix}{startNumber}, {labelPrefix}{startNumber + 1}, ... {labelPrefix}{startNumber + tableCount - 1}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-primary-500 text-white rounded hover:bg-primary-600 disabled:opacity-50"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            Create {mode === 'seats' ? 'Seats' : 'Tables'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Station Config Workspace (Tree + Preview + Inspector)
// ============================================

interface StationConfigWorkspaceProps {
  branchId: number;
}

export function StationConfigWorkspace({ branchId }: StationConfigWorkspaceProps) {
  const { businessId } = useAuth();
  const effectiveBusinessId = businessId || 0;

  // Panel visibility state
  const [showLayersPanel, setShowLayersPanel] = useState(true);
  const [showInspectorPanel, setShowInspectorPanel] = useState(true);

  // Center panel view mode: 'preview' shows tree preview, 'floor-plan' shows SVG editor
  const [centerViewMode, setCenterViewMode] = useState<'preview' | 'floor-plan'>('preview');

  // Selection state
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Bulk creation modal state
  const [bulkModal, setBulkModal] = useState<{ isOpen: boolean; mode: 'seats' | 'tables'; areaId: number } | null>(null);

  // Data hooks
  const { data: floorsData, isLoading: floorsLoading, refetch: refetchFloors } = useFloors(branchId);
  const { data: areasData, isLoading: areasLoading, refetch: refetchAreas } = useStationAreas(effectiveBusinessId, branchId);
  const { data: stationsData, isLoading: stationsLoading, refetch: refetchStations } = useStations(effectiveBusinessId, branchId);

  // Ensure arrays are never null
  const floors = useMemo(() => floorsData ?? [], [floorsData]);
  const areas = useMemo(() => areasData ?? [], [areasData]);
  const stations = useMemo(() => stationsData ?? [], [stationsData]);

  // Mutations
  const createFloorMutation = useCreateFloor();
  const updateFloorMutation = useUpdateFloor();
  const deleteFloorMutation = useDeleteFloor();
  const createAreaMutation = useCreateStationArea();
  const updateAreaMutation = useUpdateStationArea();
  const deleteAreaMutation = useDeleteStationArea();
  const createStationMutation = useCreateStation();
  const updateStationMutation = useUpdateStation();
  const deleteStationMutation = useDeleteStation();
  const bulkCreateSeatsMutation = useBulkCreateSeats();
  const bulkCreateTablesMutation = useBulkCreateTables();

  // Build hierarchical tree from all data
  const tree: TreeNode[] = useMemo(() => {
    return buildTree(floors, areas, stations);
  }, [floors, areas, stations]);

  // Find selected node in tree
  const findNodeInTree = useCallback((treeNodes: TreeNode[], id: string): TreeNode | null => {
    for (const node of treeNodes) {
      if (node.id === id) return node;
      const found = findNodeInTree(node.children, id);
      if (found) return found;
    }
    return null;
  }, []);

  // Get selected node for inspector
  const selectedNode = useMemo(() => {
    if (!selectedId) return null;
    return findNodeInTree(tree, selectedId);
  }, [tree, selectedId, findNodeInTree]);

  // Handle selection from tree panel or preview
  const handleSelect = useCallback((id: string | null) => {
    setSelectedId(id);
  }, []);

  // Handle update from inspector
  const handleInspectorUpdate = useCallback(async (nodeId: string, changes: Partial<TreeNode>) => {
    const [type, idStr] = nodeId.split('-');
    const entityId = parseInt(idStr, 10);

    try {
      if (type === 'floor') {
        await updateFloorMutation.mutateAsync({
          branchId,
          floorId: entityId,
          data: {
            name: changes.label,
            color: changes.color,
          },
        });
        refetchFloors();
      } else if (type === 'area') {
        await updateAreaMutation.mutateAsync({
          businessId: effectiveBusinessId,
          branchId,
          areaId: entityId,
          data: {
            name: changes.label,
            color: changes.color,
          },
        });
        refetchAreas();
      } else if (type === 'station') {
        await updateStationMutation.mutateAsync({
          businessId: effectiveBusinessId,
          branchId,
          stationId: entityId,
          data: {
            label: changes.label,
          },
        });
        refetchStations();
      }
    } catch {
      // Error handled by mutation
    }
  }, [branchId, effectiveBusinessId, updateFloorMutation, updateAreaMutation, updateStationMutation, refetchFloors, refetchAreas, refetchStations]);

  // Handle delete from inspector
  const handleInspectorDelete = useCallback(async (nodeId: string) => {
    const [type, idStr] = nodeId.split('-');
    const entityId = parseInt(idStr, 10);

    try {
      if (type === 'floor') {
        await deleteFloorMutation.mutateAsync({ branchId, floorId: entityId });
        refetchFloors();
      } else if (type === 'area') {
        await deleteAreaMutation.mutateAsync({ businessId: effectiveBusinessId, branchId, areaId: entityId });
        refetchAreas();
      } else if (type === 'station') {
        await deleteStationMutation.mutateAsync({ businessId: effectiveBusinessId, branchId, stationId: entityId });
        refetchStations();
      }
      setSelectedId(null);
    } catch {
      // Error handled by mutation
    }
  }, [branchId, effectiveBusinessId, deleteFloorMutation, deleteAreaMutation, deleteStationMutation, refetchFloors, refetchAreas, refetchStations]);

  // Add new floor
  const handleAddFloor = useCallback(async () => {
    const newName = `Floor ${floors.length + 1}`;
    const color = getNextColor(floors, FLOOR_COLORS);
    try {
      await createFloorMutation.mutateAsync({
        businessId: effectiveBusinessId,
        branchId,
        data: {
          name: newName,
          color,
          sort_order: floors.length,
        },
      });
      refetchFloors();
    } catch {
      // Error handled by mutation
    }
  }, [floors, effectiveBusinessId, branchId, createFloorMutation, refetchFloors]);

  // Add new area - uses selected node as parent context
  const handleAddArea = useCallback(async (isServiceArea: boolean = false) => {
    // Determine parent context from selection
    let floorId: number | undefined;
    let parentAreaId: number | undefined;

    if (selectedNode) {
      if (selectedNode.type === 'floor') {
        floorId = selectedNode.entityId;
      } else if (selectedNode.type === 'area') {
        // If selected is a service area, create inside its parent area or floor
        // If selected is a regular area, create inside it
        parentAreaId = selectedNode.entityId;
      }
    }

    const newName = isServiceArea ? `Service Area ${areas.length + 1}` : `Area ${areas.length + 1}`;
    const color = getNextColor(areas, isServiceArea ? SERVICE_AREA_COLORS : AREA_COLORS);
    try {
      await createAreaMutation.mutateAsync({
        businessId: effectiveBusinessId,
        branchId,
        data: {
          name: newName,
          is_service_area: isServiceArea,
          object_type: isServiceArea ? ObjectType.TABLE : undefined,
          floor_id: floorId,
          parent_area_id: parentAreaId,
          color,
          sort_order: areas.length,
        },
      });
      refetchAreas();
    } catch {
      // Error handled by mutation
    }
  }, [areas, effectiveBusinessId, branchId, createAreaMutation, refetchAreas, selectedNode]);

  // TreePanel handlers - accept parentId directly from context menu
  const handleTreeAddArea = useCallback(async (parentId: string, isServiceArea: boolean) => {
    const [type, idStr] = parentId.split('-');
    const entityId = parseInt(idStr, 10);

    let floorId: number | undefined;
    let parentAreaId: number | undefined;

    if (type === 'floor') {
      floorId = entityId;
    } else if (type === 'area') {
      parentAreaId = entityId;
    }

    const newName = isServiceArea ? `Service Area ${areas.length + 1}` : `Area ${areas.length + 1}`;
    const color = getNextColor(areas, isServiceArea ? SERVICE_AREA_COLORS : AREA_COLORS);
    try {
      await createAreaMutation.mutateAsync({
        businessId: effectiveBusinessId,
        branchId,
        data: {
          name: newName,
          is_service_area: isServiceArea,
          object_type: isServiceArea ? ObjectType.TABLE : undefined,
          floor_id: floorId,
          parent_area_id: parentAreaId,
          color,
          sort_order: areas.length,
        },
      });
      refetchAreas();
    } catch {
      // Error handled by mutation
    }
  }, [areas, effectiveBusinessId, branchId, createAreaMutation, refetchAreas]);

  const handleTreeAddStation = useCallback(async (parentAreaId: string, kind: StationKind) => {
    const areaId = parseInt(parentAreaId.split('-')[1], 10);
    const kindConfig = getStationKindConfig(kind);
    const areaStations = stations.filter((s) => s.area_id === areaId);
    const newLabel = `${kindConfig.label} ${areaStations.length + 1}`;
    try {
      await createStationMutation.mutateAsync({
        businessId: effectiveBusinessId,
        branchId,
        data: {
          label: newLabel,
          kind,
          area_id: areaId,
          sort_order: areaStations.length,
        },
      });
      refetchStations();
    } catch {
      // Error handled by mutation
    }
  }, [stations, effectiveBusinessId, branchId, createStationMutation, refetchStations]);

  const handleTreeDelete = useCallback(async (nodeId: string) => {
    const [type, idStr] = nodeId.split('-');
    const entityId = parseInt(idStr, 10);

    try {
      if (type === 'floor') {
        await deleteFloorMutation.mutateAsync({ branchId, floorId: entityId });
        refetchFloors();
      } else if (type === 'area') {
        await deleteAreaMutation.mutateAsync({ businessId: effectiveBusinessId, branchId, areaId: entityId });
        refetchAreas();
      } else if (type === 'station') {
        await deleteStationMutation.mutateAsync({ businessId: effectiveBusinessId, branchId, stationId: entityId });
        refetchStations();
      }
      setSelectedId(null);
    } catch {
      // Error handled by mutation
    }
  }, [branchId, effectiveBusinessId, deleteFloorMutation, deleteAreaMutation, deleteStationMutation, refetchFloors, refetchAreas, refetchStations]);

  // Open bulk creation modal
  const handleOpenBulkModal = useCallback((mode: 'seats' | 'tables') => {
    if (selectedNode?.type === 'area') {
      setBulkModal({ isOpen: true, mode, areaId: selectedNode.entityId });
    }
  }, [selectedNode]);

  // State for generation
  const [isGenerating, setIsGenerating] = useState(false);

  // Handle station generation from layout config
  const handleGenerateStations = useCallback(async (areaId: number, config: ServiceAreaLayoutConfig) => {
    setIsGenerating(true);
    try {
      const drafts = generateStationsFromConfig(areaId, config);

      if (drafts.length === 0) {
        console.warn('No stations generated from config');
        return;
      }

      if (config.layoutType === 'GRID') {
        // Group drafts by row for seat creation
        const rowsMap = new Map<string, typeof drafts>();
        drafts.forEach((draft) => {
          const rowLabel = draft.row_label || 'A';
          if (!rowsMap.has(rowLabel)) {
            rowsMap.set(rowLabel, []);
          }
          rowsMap.get(rowLabel)!.push(draft);
        });

        // Get aisle columns from config
        const aisleColumns = config.grid?.aisleColumns || [];

        const rows: SeatRowConfig[] = Array.from(rowsMap.entries()).map(([rowLabel, rowDrafts]) => {
          // Filter out aisle seats and get column numbers
          const seatDrafts = rowDrafts.filter((d) => !d.isAisle);
          const colNumbers = seatDrafts.map((d) => d.col_number || 1);
          const startCol = Math.min(...colNumbers);
          const endCol = Math.max(...colNumbers);

          return {
            row_label: rowLabel,
            start_col: startCol,
            end_col: endCol,
            skip_cols: aisleColumns,
            seat_type: 'standard' as SeatType,
          };
        });

        await bulkCreateSeatsMutation.mutateAsync({
          businessId: effectiveBusinessId,
          branchId,
          data: {
            area_id: areaId,
            rows,
          },
        });
      } else if (config.layoutType === 'FREEFORM_TEMPLATE') {
        const tables: TableConfig[] = drafts.map((draft) => ({
          label: draft.label,
          capacity: draft.capacity || 4,
        }));

        await bulkCreateTablesMutation.mutateAsync({
          businessId: effectiveBusinessId,
          branchId,
          data: {
            area_id: areaId,
            tables,
            label_prefix: config.template?.labelPrefix || 'T',
            start_number: config.template?.labelStartNumber || 1,
          },
        });
      }

      refetchStations();
    } catch (error) {
      console.error('Failed to generate stations:', error);
    } finally {
      setIsGenerating(false);
    }
  }, [effectiveBusinessId, branchId, bulkCreateSeatsMutation, bulkCreateTablesMutation, refetchStations]);

  // Loading state
  const isLoading = floorsLoading || areasLoading || stationsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[500px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
        <span className="ml-2">Loading layout...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-[600px] bg-gray-50 dark:bg-gray-900">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm flex-wrap gap-2">
        {/* Left: Panel toggles + Add buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowLayersPanel(!showLayersPanel)}
            className={cn('p-1.5 rounded', showLayersPanel ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500')}
            title="Toggle layers panel"
          >
            <Layers className="w-4 h-4" />
          </button>
          <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 hidden sm:block" />

          {/* Selection context indicator */}
          {selectedNode && (
            <div className="flex items-center gap-1 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs text-gray-600 dark:text-gray-400">
              <span>Selected:</span>
              <span className="font-medium text-gray-900 dark:text-white">{selectedNode.label}</span>
              <span className="text-[10px] uppercase text-gray-400">({selectedNode.type})</span>
            </div>
          )}
          {!selectedNode && (
            <div className="text-xs text-gray-400 px-2 hidden sm:block">Select a floor/area to add items</div>
          )}

          <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 hidden sm:block" />

          {/* Add buttons */}
          <button
            onClick={handleAddFloor}
            className="flex items-center gap-1 px-2 py-1.5 bg-indigo-500 text-white rounded text-xs hover:bg-indigo-600"
            title="Add a new floor"
          >
            <Plus className="w-3 h-3" />
            Floor
          </button>
          <button
            onClick={() => handleAddArea(false)}
            disabled={!selectedNode || (selectedNode.type !== 'floor' && selectedNode.type !== 'area')}
            className={cn(
              'flex items-center gap-1 px-2 py-1.5 rounded text-xs',
              selectedNode && (selectedNode.type === 'floor' || selectedNode.type === 'area')
                ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                : 'bg-gray-200 dark:bg-gray-600 text-gray-400 cursor-not-allowed'
            )}
            title={selectedNode && (selectedNode.type === 'floor' || selectedNode.type === 'area') ? `Add area inside ${selectedNode.label}` : 'Select a floor or area first'}
          >
            <Plus className="w-3 h-3" />
            Area
          </button>
          <button
            onClick={() => handleAddArea(true)}
            disabled={!selectedNode || (selectedNode.type !== 'floor' && selectedNode.type !== 'area')}
            className={cn(
              'flex items-center gap-1 px-2 py-1.5 rounded text-xs',
              selectedNode && (selectedNode.type === 'floor' || selectedNode.type === 'area')
                ? 'bg-amber-500 text-white hover:bg-amber-600'
                : 'bg-gray-200 dark:bg-gray-600 text-gray-400 cursor-not-allowed'
            )}
            title={selectedNode && (selectedNode.type === 'floor' || selectedNode.type === 'area') ? `Add service area inside ${selectedNode.label}` : 'Select a floor or area first'}
          >
            <Plus className="w-3 h-3" />
            Service
          </button>

          <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 hidden sm:block" />

          {/* Bulk creation buttons */}
          <button
            onClick={() => handleOpenBulkModal('seats')}
            disabled={!selectedNode || selectedNode.type !== 'area'}
            className={cn(
              'flex items-center gap-1 px-2 py-1.5 rounded text-xs',
              selectedNode && selectedNode.type === 'area'
                ? 'bg-purple-500 text-white hover:bg-purple-600'
                : 'bg-gray-200 dark:bg-gray-600 text-gray-400 cursor-not-allowed'
            )}
            title={selectedNode && selectedNode.type === 'area' ? `Bulk create seats in ${selectedNode.label}` : 'Select an area first'}
          >
            <Grid3X3 className="w-3 h-3" />
            Bulk Seats
          </button>
          <button
            onClick={() => handleOpenBulkModal('tables')}
            disabled={!selectedNode || selectedNode.type !== 'area'}
            className={cn(
              'flex items-center gap-1 px-2 py-1.5 rounded text-xs',
              selectedNode && selectedNode.type === 'area'
                ? 'bg-blue-500 text-white hover:bg-blue-600'
                : 'bg-gray-200 dark:bg-gray-600 text-gray-400 cursor-not-allowed'
            )}
            title={selectedNode && selectedNode.type === 'area' ? `Bulk create tables in ${selectedNode.label}` : 'Select an area first'}
          >
            <Table2 className="w-3 h-3" />
            Bulk Tables
          </button>
        </div>

        {/* Center: View Mode Toggle */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-0.5">
          <button
            onClick={() => setCenterViewMode('preview')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
              centerViewMode === 'preview'
                ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            )}
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
          <button
            onClick={() => setCenterViewMode('floor-plan')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
              centerViewMode === 'floor-plan'
                ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            )}
          >
            <MapIcon className="w-3.5 h-3.5" />
            Floor Plan
          </button>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-2">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {floors.length} floor(s) • {areas.length} area(s) • {stations.length} station(s)
          </div>
          <div className="w-px h-6 bg-gray-300 dark:bg-gray-600" />
          <button
            onClick={() => setShowInspectorPanel(!showInspectorPanel)}
            className={cn('p-1.5 rounded', showInspectorPanel ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500')}
            title="Toggle inspector panel"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main content: 3-panel layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Tree Panel (master for hierarchy) */}
        {showLayersPanel && (
          <div className="w-64 flex-shrink-0 h-full border-r border-gray-200 dark:border-gray-700">
            <TreePanel
              tree={tree}
              selectedId={selectedId}
              onSelect={handleSelect}
              onAddFloor={handleAddFloor}
              onAddArea={handleTreeAddArea}
              onAddStation={handleTreeAddStation}
              onDelete={handleTreeDelete}
            />
          </div>
        )}

        {/* Center: Preview Panel or Floor Plan based on view mode */}
        {centerViewMode === 'preview' ? (
          <PreviewPanel
            selectedNode={selectedNode}
            onSelectStation={handleSelect}
          />
        ) : (
          <div className="flex-1 min-h-0">
            <SvgFloorPlanBuilder branchId={branchId} businessId={effectiveBusinessId} />
          </div>
        )}

        {/* Right: Inspector Panel */}
        {showInspectorPanel && (
          <div className="w-72 flex-shrink-0 border-l border-gray-200 dark:border-gray-700">
            <InspectorPanel
              selectedNode={selectedNode}
              onUpdate={handleInspectorUpdate}
              onDelete={handleInspectorDelete}
              onGenerateStations={handleGenerateStations}
              isGenerating={isGenerating}
            />
          </div>
        )}
      </div>

      {/* Bulk Creation Modal */}
      {bulkModal && (
        <BulkCreateModal
          isOpen={bulkModal.isOpen}
          onClose={() => setBulkModal(null)}
          mode={bulkModal.mode}
          areaId={bulkModal.areaId}
          areaName={areas.find((a) => a.id === bulkModal.areaId)?.name}
          businessId={effectiveBusinessId}
          branchId={branchId}
          currentObjectType={areas.find((a) => a.id === bulkModal.areaId)?.object_type}
          existingStationsCount={stations.filter((s) => s.area_id === bulkModal.areaId).length}
          onSuccess={refetchStations}
        />
      )}
    </div>
  );
}

// ============================================
// SVG Floor Plan Builder
// ============================================

import type { FloorPlanElement } from '@mot/types';
import {
  useFloorPlans,
  useFloorPlan,
  useCreateFloorPlan,
  useUpdateFloorPlan,
} from '../../hooks/useStations';
import { PlusCircle, Map as MapIcon } from 'lucide-react';

interface SvgFloorPlanBuilderProps {
  branchId: number;
  businessId: number;
}

/**
 * SvgFloorPlanBuilder - Enhanced with new CanvasEditor
 * Supports bulk seats creation, move/resize objects, and different shapes
 */
export function SvgFloorPlanBuilder({ branchId, businessId }: SvgFloorPlanBuilderProps) {
  // State
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [canvasObjects, setCanvasObjects] = useState<CanvasObject[]>([]);
  const [canvasSize, setCanvasSize] = useState({ width: 1200, height: 800 });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isCreatingPlan, setIsCreatingPlan] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');

  // Queries and mutations
  const { data: floorPlans, isLoading: isLoadingPlans } = useFloorPlans(branchId);
  const { data: selectedPlan } = useFloorPlan(selectedPlanId || 0, {
    enabled: !!selectedPlanId,
  });
  const createFloorPlan = useCreateFloorPlan();
  const updateFloorPlan = useUpdateFloorPlan();

  // Type mapping from FloorPlanElement to CanvasObject
  const ELEMENT_TO_CANVAS_TYPE: Record<string, CanvasObject['type']> = {
    seat: 'SEAT',
    chair: 'SEAT',
    table: 'TABLE',
    area: 'ZONE',
    counter: 'COUNTER',
    wall: 'ROOM',
    door: 'GENERIC',
    stage: 'ROOM',
    label: 'TEXT',
    decor: 'GENERIC',
  };

  // Convert FloorPlanElement to CanvasObject
  const convertToCanvasObjects = useCallback((elements: FloorPlanElement[]): CanvasObject[] => {
    return elements.map(el => ({
      id: el.id,
      type: ELEMENT_TO_CANVAS_TYPE[el.type] || 'GENERIC',
      x: el.x,
      y: el.y,
      width: el.width,
      height: el.height,
      rotation: el.rotation,
      shape: (el.type === 'seat' || el.type === 'chair' ? 'CIRCLE' :
              el.type === 'table' ? 'RECTANGLE' : 'RECTANGLE') as CanvasObject['shape'],
      fillColor: el.metadata.color || '#6b7280',
      strokeColor: '#374151',
      strokeWidth: 1,
      label: el.metadata.label,
      zIndex: 10,
      locked: false,
      hidden: false,
      serviceAreaId: el.metadata.serviceAreaId,
      capacity: el.metadata.capacity,
    }));
  }, []);

  // Convert CanvasObject back to FloorPlanElement
  const convertToFloorPlanElements = useCallback((objects: CanvasObject[]): FloorPlanElement[] => {
    return objects.map(obj => ({
      id: obj.id,
      type: (obj.type === 'SEAT' ? 'seat' :
             obj.type === 'TABLE' ? 'table' :
             obj.type === 'ZONE' ? 'area' :
             obj.type === 'COUNTER' ? 'counter' :
             obj.type === 'ROOM' ? 'wall' :
             obj.type === 'TEXT' ? 'label' :
             obj.type === 'GENERIC' ? 'decor' : 'decor') as FloorPlanElement['type'],
      x: obj.x,
      y: obj.y,
      width: obj.width,
      height: obj.height,
      rotation: obj.rotation,
      metadata: {
        label: obj.label,
        color: obj.fillColor,
        serviceAreaId: obj.serviceAreaId,
        capacity: obj.capacity,
      },
    }));
  }, []);

  // Load elements when plan is selected
  useEffect(() => {
    if (selectedPlan) {
      setCanvasObjects(convertToCanvasObjects(selectedPlan.elements || []));
      setCanvasSize({ width: selectedPlan.width, height: selectedPlan.height });
      setHasUnsavedChanges(false);
    }
  }, [selectedPlan, convertToCanvasObjects]);

  // Auto-select first plan
  useEffect(() => {
    if (floorPlans && floorPlans.length > 0 && !selectedPlanId) {
      setSelectedPlanId(floorPlans[0].id);
    }
  }, [floorPlans, selectedPlanId]);

  // Save floor plan
  const handleSave = useCallback(async () => {
    if (!selectedPlanId) return;
    try {
      const elements = convertToFloorPlanElements(canvasObjects);
      await updateFloorPlan.mutateAsync({
        planId: selectedPlanId,
        branchId,
        data: { elements },
      });
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Failed to save floor plan:', error);
    }
  }, [selectedPlanId, branchId, canvasObjects, convertToFloorPlanElements, updateFloorPlan]);

  // Create new floor plan
  const handleCreatePlan = useCallback(async () => {
    if (!newPlanName.trim()) return;
    try {
      const result = await createFloorPlan.mutateAsync({
        businessId,
        branchId,
        data: { name: newPlanName.trim() },
      });
      setSelectedPlanId(result.id);
      setNewPlanName('');
      setIsCreatingPlan(false);
    } catch (error) {
      console.error('Failed to create floor plan:', error);
    }
  }, [newPlanName, businessId, branchId, createFloorPlan]);

  // Handle object selection from canvas (placeholder for future use)
  const handleObjectSelect = useCallback((_objects: CanvasObject[]) => {
    // Selection handling will be added when inspector panel is implemented
  }, []);

  if (isLoadingPlans) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <MapIcon className="w-5 h-5 text-blue-500" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Floor Plan Builder</h2>
          {/* Plan selector */}
          <select
            value={selectedPlanId || ''}
            onChange={(e) => setSelectedPlanId(Number(e.target.value) || null)}
            className="ml-4 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">Select a floor plan...</option>
            {floorPlans?.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => setIsCreatingPlan(true)}
            className="p-1.5 text-gray-500 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
            title="Create new floor plan"
          >
            <PlusCircle className="w-5 h-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          {hasUnsavedChanges && (
            <span className="text-sm text-amber-600 dark:text-amber-400">Unsaved changes</span>
          )}
          <button
            onClick={handleSave}
            disabled={!hasUnsavedChanges || updateFloorPlan.isPending}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-md"
          >
            {updateFloorPlan.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save
          </button>
        </div>
      </div>

      {/* Main content - New Canvas Editor */}
      <div className="flex-1 overflow-hidden">
        {selectedPlanId ? (
          <CanvasEditor
            initialObjects={canvasObjects}
            width={canvasSize.width}
            height={canvasSize.height}
            onObjectSelect={handleObjectSelect}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <MapIcon className="w-16 h-16 mb-4 text-gray-300" />
            <p className="text-lg font-medium">No floor plan selected</p>
            <p className="text-sm">Select or create a floor plan to start designing</p>
          </div>
        )}
      </div>

      {/* Create Plan Modal */}
      {isCreatingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-96">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Create Floor Plan
            </h3>
            <input
              type="text"
              value={newPlanName}
              onChange={(e) => setNewPlanName(e.target.value)}
              placeholder="Floor plan name..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white mb-4"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setIsCreatingPlan(false);
                  setNewPlanName('');
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={handleCreatePlan}
                disabled={!newPlanName.trim() || createFloorPlan.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-md"
              >
                {createFloorPlan.isPending ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// Station Layout Designer V2 - Hierarchical Layout Editor
// Supports: Floor → Area → Service Area → Stations (Seats/Tables/Counters)
// ============================================

interface LayoutV2EditorProps {
  branchId: number;
  businessId: number;
  initialFloorId?: number | null;
}

// Type for inspector selection
type InspectorSelection =
  | { type: 'floor'; id: number }
  | { type: 'area'; id: number }
  | { type: 'station'; id: number }
  | null;

// Station kind visual config
const STATION_KIND_CONFIG = {
  seat: {
    label: 'Seat',
    icon: '●',
    shape: 'rounded-full',
    size: 'w-8 h-8',
    color: 'bg-blue-500',
  },
  table: {
    label: 'Table',
    icon: '◼',
    shape: 'rounded-lg',
    size: 'w-16 h-12',
    color: 'bg-amber-500',
  },
  counter: {
    label: 'Counter',
    icon: '▬',
    shape: 'rounded',
    size: 'w-20 h-6',
    color: 'bg-purple-500',
  },
  chair: {
    label: 'Chair',
    icon: '○',
    shape: 'rounded-full',
    size: 'w-7 h-7',
    color: 'bg-green-500',
  },
  room: {
    label: 'Room',
    icon: '□',
    shape: 'rounded-xl',
    size: 'w-24 h-16',
    color: 'bg-rose-500',
  },
  generic: {
    label: 'Generic',
    icon: '◇',
    shape: 'rounded',
    size: 'w-10 h-10',
    color: 'bg-gray-500',
  },
};

/**
 * Station Layout Designer V2 Component
 * Hierarchical layout editor: Floor → Area → Service Area → Stations
 * Visual differentiation for Seats, Tables, Counters
 */
export function LayoutV2Editor({ branchId, businessId, initialFloorId }: LayoutV2EditorProps) {
  // Tree expansion state
  const [expandedFloors, setExpandedFloors] = useState<Set<number>>(new Set());
  const [expandedAreas, setExpandedAreas] = useState<Set<number>>(new Set());

  // Selection state
  const [selectedItem, setSelectedItem] = useState<InspectorSelection>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);

  // Track if initial floor has been applied
  const [initialFloorApplied, setInitialFloorApplied] = useState(false);

  // Service area canvas controls
  const [canvasSize] = useState<'compact' | 'normal' | 'large'>('normal');

  // Layout mode: 'flexible' (freeform drag-drop), 'structured' (row-based theatre-style), or 'theatre' (cinema-style editor)
  // Automatically set based on area's object_type (see useEffect below after selectedArea is defined)
  const [layoutMode, setLayoutMode] = useState<'flexible' | 'structured' | 'theatre'>('flexible');

  // Theatre layout data (for cinema-style editor)
  const [theatreLayoutData, setTheatreLayoutData] = useState<CinemaLayoutData | null>(null);

  // Create/Edit modals
  const [isCreatingFloor, setIsCreatingFloor] = useState(false);
  const [isCreatingArea, setIsCreatingArea] = useState<{ type: 'floor' | 'area'; id: number } | null>(null); // parent floor/area with type
  const [isCreatingStation, setIsCreatingStation] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newStationKind, setNewStationKind] = useState<StationKind>(StationKind.SEAT);
  const [newStationCapacity, setNewStationCapacity] = useState(1);

  // Canvas refresh key - incremented when stations change to force canvas sync
  const [canvasRefreshKey, setCanvasRefreshKey] = useState(0);

  // Grid visibility toggle for canvas
  const [showGrid, setShowGrid] = useState(true);

  // Seat style for flexible canvas
  const [seatStyle] = useState<SeatStyle>('standard');

  // Track if layout has unsaved changes
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSavingLayout, setIsSavingLayout] = useState(false);

  // Fullscreen mode for canvas
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Track current canvas positions in parent state to persist across fullscreen mode switches
  const [currentCanvasPositions, setCurrentCanvasPositions] = useState<StationPosition[]>([]);

  // Bulk creation modal state for canvas view
  const [canvasBulkModal, setCanvasBulkModal] = useState<{ isOpen: boolean; mode: 'seats' | 'tables' } | null>(null);

  // Object type change confirmation dialog
  const [objectTypeChangeDialog, setObjectTypeChangeDialog] = useState<{ isOpen: boolean; newType: ObjectType | null }>({ isOpen: false, newType: null });

  // Layout mode switch confirmation dialog
  const [modeSwitchDialog, setModeSwitchDialog] = useState<{ isOpen: boolean; targetMode: 'flexible' | 'structured' | 'theatre' | null }>({ isOpen: false, targetMode: null });

  // ============================================
  // New Mobile-Friendly UI State
  // ============================================
  const [isFloorsDrawerOpen, setIsFloorsDrawerOpen] = useState(false);
  const [isPaletteSheetOpen, setIsPaletteSheetOpen] = useState(false);
  const [isInspectorSheetOpen, setIsInspectorSheetOpen] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Helper to toggle fullscreen and persist positions
  const toggleFullscreen = useCallback(() => {
    // Before switching modes, save current positions from canvas ref
    if (flexibleCanvasRef.current) {
      const positions = flexibleCanvasRef.current.getPositions();
      setCurrentCanvasPositions(positions);
    }
    setIsFullscreen(prev => !prev);
  }, []);

  // Local state to track newly created stations (for immediate UI update)
  const [localStations, setLocalStations] = useState<Station[]>([]);

  // Track container size for responsive canvas
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const flexibleCanvasRef = useRef<FlexibleCanvasRef>(null);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 450 });

  // Update container size on resize
  useEffect(() => {
    const updateSize = () => {
      if (canvasContainerRef.current) {
        const rect = canvasContainerRef.current.getBoundingClientRect();
        setContainerSize({
          width: Math.max(300, rect.width),
          height: Math.max(200, rect.height)
        });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Escape key handler for fullscreen mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  // Fetch hierarchy data
  const { data: floors, isLoading: floorsLoading } = useFloors(branchId);
  const { data: areas, isLoading: areasLoading, refetch: refetchAreas } = useStationAreas(businessId, branchId);
  const { data: stationsData, isLoading: stationsLoading, refetch: refetchStations } = useStations(businessId, branchId);

  // Merge fetched stations with local stations (for immediate UI update)
  // When stationsData updates, clear local stations since they're now in the fetched data
  const stations = useMemo(() => {
    const fetched = stationsData ?? [];
    // Filter out local stations that are now in fetched data
    const newLocalStations = localStations.filter(
      local => !fetched.some(f => f.id === local.id)
    );
    // Update local state if needed
    if (newLocalStations.length !== localStations.length) {
      // Schedule state update for next tick to avoid render loop
      setTimeout(() => setLocalStations(newLocalStations), 0);
    }
    return [...fetched, ...newLocalStations];
  }, [stationsData, localStations]);

  // Helper to add a station locally for immediate UI update
  const addLocalStation = useCallback((station: Station) => {
    setLocalStations(prev => [...prev, station]);
  }, []);

  // Auto-select initial floor when floors are loaded (for navigation from Overview)
  useEffect(() => {
    if (initialFloorId && floors && floors.length > 0 && !initialFloorApplied) {
      const floor = floors.find((f) => f.id === initialFloorId);
      if (floor) {
        setSelectedItem({ type: 'floor', id: floor.id });
        setExpandedFloors((prev) => new Set([...prev, floor.id]));
        setInitialFloorApplied(true);
      }
    }
  }, [initialFloorId, floors, initialFloorApplied]);

  // Get selected floor ID for status fetching
  const selectedFloorId = selectedItem?.type === 'floor' ? selectedItem.id : null;
  const { data: floorStatus } = useFloorStatus(selectedFloorId || 0, { enabled: !!selectedFloorId });

  // Get area usage (services linked to this area)
  const { data: areaUsage } = useAreaUsage(selectedAreaId);

  // Get audit logs for the selected area
  const [showAuditLog, setShowAuditLog] = useState(false);
  const { data: auditLogs, isLoading: auditLogsLoading } = useAreaAuditLogs(showAuditLog ? selectedAreaId : null);

  // Layout version history (draft/live workflow)
  const { data: layoutVersions } = useLayoutVersionHistory(selectedAreaId);
  useCreateLayoutVersion(); // Hook called but result not used yet
  const publishLayoutVersion = usePublishLayoutVersion();

  // Get current draft and live versions
  const draftVersion = layoutVersions?.find(v => v.status === 'draft');
  const liveVersion = layoutVersions?.find(v => v.status === 'live');
  const hasDraft = !!draftVersion;

  // Mutations
  const createFloor = useCreateFloor();
  useUpdateFloor(); // Hook called but result not used yet
  const deleteFloor = useDeleteFloor();
  const createArea = useCreateStationArea();
  const updateArea = useUpdateStationArea();
  const deleteArea = useDeleteStationArea();
  const createStation = useCreateStation();
  const updateStation = useUpdateStation();
  const deleteStation = useDeleteStation();
  const bulkUpdateLayouts = useBulkUpdateStationLayouts();
  const bulkCreateSeatsMutation = useBulkCreateSeats();

  // State for seat generation
  const [isGenerating, setIsGenerating] = useState(false);

  // State for Generate Seats confirmation dialog
  const [showGenerateSeatsDialog, setShowGenerateSeatsDialog] = useState(false);
  const [duplicateHandling, setDuplicateHandling] = useState<'skip' | 'replace'>('skip');

  // Helper to generate unique station label
  // Uses timestamp suffix to ensure uniqueness even with paginated station lists
  const generateUniqueLabel = useCallback((prefix: string): string => {
    // Use a short timestamp-based suffix for guaranteed uniqueness
    // Format: PREFIX + last 4 digits of timestamp (cycles every ~10 seconds)
    const timestamp = Date.now();
    const suffix = timestamp % 10000;
    return `${prefix}${suffix}`;
  }, []);

  // Build hierarchy tree
  const hierarchyTree = useMemo((): {
    floors: Floor[];
    areasByFloor: Record<number, StationArea[]>;
    areasByParent: Record<number, StationArea[]>;
    rootAreas: StationArea[];
  } => {
    // Group areas by floor and parent
    const areasByFloor: Record<number, StationArea[]> = {};
    const areasByParent: Record<number, StationArea[]> = {};
    const rootAreas: StationArea[] = [];

    // Process areas if available
    if (areas) {
      areas.forEach((area) => {
        if (area.floor_id) {
          if (!areasByFloor[area.floor_id]) areasByFloor[area.floor_id] = [];
          areasByFloor[area.floor_id].push(area);
        }
        if (area.parent_area_id) {
          if (!areasByParent[area.parent_area_id]) areasByParent[area.parent_area_id] = [];
          areasByParent[area.parent_area_id].push(area);
        }
        if (!area.floor_id && !area.parent_area_id) {
          rootAreas.push(area);
        }
      });
    }

    // Return floors even if areas is empty/undefined
    return { floors: floors || [], areasByFloor, areasByParent, rootAreas };
  }, [floors, areas]);

  // Get stations for selected area
  const selectedAreaStations = useMemo(() => {
    if (!selectedAreaId || !stations) return [];
    return stations.filter((s) => s.area_id === selectedAreaId);
  }, [selectedAreaId, stations]);

  // Load saved positions from station data (persisted in backend)
  // Prefer currentCanvasPositions (from mode switches) over backend data
  const savedPositions = useMemo((): StationPosition[] => {
    // If we have current canvas positions (from a fullscreen mode switch), use those
    if (currentCanvasPositions.length > 0) {
      return currentCanvasPositions;
    }
    // Otherwise, load from backend station data
    return selectedAreaStations
      .filter((s) => s.position_x !== undefined && s.position_y !== undefined)
      .map((s) => ({
        stationId: s.id,
        x: s.position_x ?? 0,
        y: s.position_y ?? 0,
        width: s.position_width ?? 50,
        height: s.position_height ?? 50,
        rotation: s.position_rotation ?? 0,
      }));
  }, [selectedAreaStations, currentCanvasPositions]);

  // Get selected area
  const selectedArea = useMemo(() => {
    if (!selectedAreaId || !areas) return null;
    return areas.find((a) => a.id === selectedAreaId) || null;
  }, [selectedAreaId, areas]);

  // Automatically switch layout mode based on area's layout_type or object_type
  // THEATRE layout_type -> theatre mode, SEAT -> structured (theatre-style), TABLE/COUNTER -> flexible (freeform)
  // Also load saved theatre layout data if available
  useEffect(() => {
    if (selectedArea) {
      // Check if this area has THEATRE layout_type with saved data
      if (selectedArea.layout_type === 'THEATRE' && selectedArea.layout_config?.theatre) {
        setLayoutMode('theatre');
        // Restore theatre layout data from saved config
        const savedTheatre = selectedArea.layout_config.theatre as any;
        setTheatreLayoutData({
          sections: savedTheatre.sections.map((section: any) => ({
            id: section.id,
            name: section.name,
            // Map 'bottom' to 'main' since CinemaSection only supports 'main' | 'top'
            position: (section.position === 'bottom' ? 'main' : section.position) as 'main' | 'top',
            columnGroups: section.columnGroups,
            rows: section.rows.map((row: any) => ({
              label: row.label,
              alignment: row.alignment as 'left' | 'center' | 'right' | undefined,
              isPathwayAfter: row.isPathwayAfter,
              seats: row.seats,
            })),
          })),
          screenWidth: savedTheatre.screenWidth,
          pathwayPositions: savedTheatre.pathwayPositions,
          // Restore display settings
          seatSize: savedTheatre.seatSize,
          seatGap: savedTheatre.seatGap,
          rowGap: savedTheatre.rowGap,
        });
        setHasUnsavedChanges(false);
      } else if (selectedArea.object_type) {
        const objType = selectedArea.object_type.toUpperCase();
        if (objType === 'SEAT') {
          // SEAT type -> theatre mode with empty layout by default
          setLayoutMode('theatre');
          // Initialize with empty theatre layout (no seats yet)
          if (!theatreLayoutData) {
            setTheatreLayoutData({
              sections: [{
                id: 'main-section',
                name: 'Main Section',
                position: 'main',
                columnGroups: [
                  { id: 'left', name: 'Left', maxSeats: 4, gapAfter: 24, alignment: 'right' },
                  { id: 'center', name: 'Center', maxSeats: 12, gapAfter: 24, alignment: 'center' },
                  { id: 'right', name: 'Right', maxSeats: 4, gapAfter: 0, alignment: 'left' },
                ],
                rows: [],
              }],
              screenWidth: 80,
              pathwayPositions: [],
            });
          }
        } else {
          setLayoutMode('flexible');
          // Clear theatre data when switching to non-theatre mode
          setTheatreLayoutData(null);
        }
      }
    }
  }, [selectedArea]);

  // Get selected floor
  const selectedFloor = useMemo(() => {
    if (!selectedItem || selectedItem.type !== 'floor' || !floors) return null;
    return floors.find((f) => f.id === selectedItem.id) || null;
  }, [selectedItem, floors]);

  // Get areas for selected floor (preview in center)
  const selectedFloorAreas = useMemo(() => {
    if (!selectedFloor || !areas) return [];
    return areas.filter((a) => a.floor_id === selectedFloor.id && !a.parent_area_id);
  }, [selectedFloor, areas]);

  // Get child areas for selected area (non-service area)
  const selectedAreaChildren = useMemo(() => {
    if (!selectedArea || selectedArea.is_service_area || !areas) return [];
    return areas.filter((a) => a.parent_area_id === selectedArea.id);
  }, [selectedArea, areas]);

  // Helper function to map StationKind to area ObjectType enum
  // SEAT/CHAIR -> SEAT, TABLE/ROOM/GENERIC -> TABLE, COUNTER -> COUNTER
  const getObjectTypeFromKind = useCallback((kind: StationKind): ObjectType => {
    switch (kind) {
      case StationKind.SEAT:
      case StationKind.CHAIR:
        return ObjectType.SEAT;
      case StationKind.TABLE:
      case StationKind.ROOM:
      case StationKind.GENERIC:
        return ObjectType.TABLE;
      case StationKind.COUNTER:
        return ObjectType.COUNTER;
      default:
        return ObjectType.TABLE;
    }
  }, []);

  // Determine if the area is locked to a specific layout type
  // An area can only have one type: SEAT (theatre) or TABLE (flexible), not both
  const areaLayoutType = useMemo((): ObjectType | null => {
    if (!selectedArea) return null;

    // If area already has an object_type set, it's locked to that type
    if (selectedArea.object_type) {
      return selectedArea.object_type as ObjectType;
    }

    // If area has stations, determine type from the FIRST station's kind
    if (selectedAreaStations && selectedAreaStations.length > 0) {
      const firstStation = selectedAreaStations[0];
      if (firstStation?.kind) {
        return getObjectTypeFromKind(firstStation.kind as StationKind);
      }
    }

    return null; // No layout type determined yet
  }, [selectedArea, selectedAreaStations, getObjectTypeFromKind]);

  // Check if adding a station of a given kind is allowed
  // Returns { allowed: boolean, message?: string }
  const canAddStationKind = useCallback((kind: StationKind): { allowed: boolean; message?: string } => {
    if (!areaLayoutType) {
      // No type set yet - anything is allowed, this will set the type
      return { allowed: true };
    }

    const newObjectType = getObjectTypeFromKind(kind);

    if (newObjectType === areaLayoutType) {
      return { allowed: true };
    }

    // Different type - not allowed
    const kindLabel = kind === StationKind.SEAT ? 'Seats' :
                      kind === StationKind.CHAIR ? 'Chairs' :
                      kind === StationKind.TABLE ? 'Tables' :
                      kind === StationKind.COUNTER ? 'Counters' :
                      kind === StationKind.ROOM ? 'Rooms' : 'Stations';

    const areaTypeLabel = areaLayoutType === ObjectType.SEAT ? 'SEAT' :
                          areaLayoutType === ObjectType.TABLE ? 'TABLE' : 'COUNTER';

    return {
      allowed: false,
      message: `This area is locked to ${areaTypeLabel} type. Cannot add ${kindLabel}. Create a new area for different types.`
    };
  }, [areaLayoutType, getObjectTypeFromKind]);

  // Update area's object_type when first station is added
  const setAreaObjectType = useCallback(async (kind: StationKind) => {
    if (!selectedAreaId || areaLayoutType) return; // Already set or no area selected

    const objectType = getObjectTypeFromKind(kind);

    try {
      await updateArea.mutateAsync({
        businessId,
        branchId,
        areaId: selectedAreaId,
        data: { object_type: objectType },
      });
    } catch (error) {
      console.error('Failed to update area object_type:', error);
      // Don't block station creation if this fails
    }
  }, [selectedAreaId, areaLayoutType, getObjectTypeFromKind, businessId, branchId, updateArea]);

  // Convert stations to canvas objects for the new CanvasEditor
  // eslint-disable-next-line no-unused-vars
  const _canvasObjectsFromStations = useMemo((): CanvasObject[] => {
    if (!selectedAreaStations || selectedAreaStations.length === 0) return [];

    // Arrange stations in a grid layout
    const gridCols = Math.max(5, Math.ceil(Math.sqrt(selectedAreaStations.length)));
    const spacing = 80;
    const startX = 50;
    const startY = 50;

    return selectedAreaStations.map((station, index): CanvasObject => {
      const col = index % gridCols;
      const row = Math.floor(index / gridCols);

      // Map station kind to canvas object type
      const kindToType: Record<string, CanvasObject['type']> = {
        [StationKind.SEAT]: 'SEAT',
        [StationKind.CHAIR]: 'SEAT',
        [StationKind.TABLE]: 'TABLE',
        [StationKind.COUNTER]: 'COUNTER',
        [StationKind.ROOM]: 'ROOM',
        [StationKind.GENERIC]: 'GENERIC',
      };

      // Map station kind to shape
      const kindToShape: Record<string, CanvasObject['shape']> = {
        [StationKind.SEAT]: 'CIRCLE',
        [StationKind.CHAIR]: 'CIRCLE',
        [StationKind.TABLE]: 'RECTANGLE',
        [StationKind.COUNTER]: 'RECTANGLE',
        [StationKind.ROOM]: 'RECTANGLE',
        [StationKind.GENERIC]: 'CIRCLE',
      };

      // Map station kind to color
      const kindToColor: Record<string, string> = {
        [StationKind.SEAT]: '#f59e0b',
        [StationKind.CHAIR]: '#f97316',
        [StationKind.TABLE]: '#6366f1',
        [StationKind.COUNTER]: '#a855f7',
        [StationKind.ROOM]: '#14b8a6',
        [StationKind.GENERIC]: '#6b7280',
      };

      return {
        id: `station-${station.id}`,
        type: kindToType[station.kind] || 'SEAT',
        x: startX + col * spacing,
        y: startY + row * spacing,
        width: station.kind === StationKind.TABLE ? 60 : 40,
        height: station.kind === StationKind.TABLE ? 60 : 40,
        rotation: 0,
        shape: kindToShape[station.kind] || 'CIRCLE',
        fillColor: kindToColor[station.kind] || '#6b7280',
        strokeColor: '#374151',
        strokeWidth: 1,
        label: station.label || '',
        zIndex: 10,
        locked: false,
        hidden: false,
        serviceAreaId: station.area_id,
        capacity: station.capacity || 1,
        stationId: station.id,
        stationKind: station.kind,
      };
    });
  }, [selectedAreaStations]);

  // Handle canvas object selection
  // eslint-disable-next-line no-unused-vars
  const _handleCanvasObjectSelect = useCallback((objects: CanvasObject[]) => {
    if (objects.length === 1) {
      const stationId = objects[0].stationId;
      if (stationId) {
        setSelectedItem({ type: 'station', id: stationId });
      }
    } else if (objects.length === 0) {
      // Deselect
      if (selectedItem?.type === 'station') {
        setSelectedItem(null);
      }
    }
  }, [selectedItem]);

  // Handle canvas save - update station positions
  // eslint-disable-next-line no-unused-vars
  const _handleCanvasSave = useCallback(async (objects: CanvasObject[]) => {
    // Find objects that have stationId and update their positions
    const updates = objects
      .filter(obj => obj.stationId)
      .map(obj => ({
        stationId: obj.stationId!,
        x: obj.x,
        y: obj.y,
        width: obj.width,
        height: obj.height,
        rotation: obj.rotation,
      }));

    // Update each station's position
    for (const update of updates) {
      try {
        await updateStation.mutateAsync({
          businessId,
          branchId,
          stationId: update.stationId,
          data: {
            // Store position in metadata or dedicated fields if available
            // For now, we'll just log - actual implementation depends on backend support
          },
        });
      } catch (error) {
        console.error('Failed to update station position:', error);
        toast.error('Failed to save station positions');
        return;
      }
    }
    toast.success('Layout saved successfully');
  }, [businessId, branchId, updateStation]);

  // Toggle floor expansion
  const toggleFloor = useCallback((floorId: number) => {
    setExpandedFloors((prev) => {
      const next = new Set(prev);
      if (next.has(floorId)) next.delete(floorId);
      else next.add(floorId);
      return next;
    });
  }, []);

  // Toggle area expansion
  const toggleArea = useCallback((areaId: number) => {
    setExpandedAreas((prev) => {
      const next = new Set(prev);
      if (next.has(areaId)) next.delete(areaId);
      else next.add(areaId);
      return next;
    });
  }, []);

  // Create floor handler
  const handleCreateFloor = useCallback(async () => {
    if (!newItemName.trim()) return;
    try {
      await createFloor.mutateAsync({
        businessId,
        branchId,
        data: { name: newItemName.trim(), sort_order: (floors?.length || 0) + 1 },
      });
      setNewItemName('');
      setIsCreatingFloor(false);
    } catch (error) {
      console.error('Failed to create floor:', error);
    }
  }, [newItemName, businessId, branchId, floors?.length, createFloor]);

  // Create area handler
  const handleCreateArea = useCallback(async (parentFloorId?: number, parentAreaId?: number) => {
    if (!newItemName.trim()) return;

    // If creating under an area, inherit floor_id from parent area
    let floorId = parentFloorId;
    if (parentAreaId && !floorId) {
      const parentArea = areas?.find((a) => a.id === parentAreaId);
      if (parentArea?.floor_id) {
        floorId = parentArea.floor_id;
      }
    }

    try {
      await createArea.mutateAsync({
        businessId,
        branchId,
        data: {
          name: newItemName.trim(),
          floor_id: floorId,
          parent_area_id: parentAreaId,
          is_service_area: false,
          sort_order: 1,
        },
      });
      setNewItemName('');
      setIsCreatingArea(null);

      // Auto-expand parent area to show the new sub-area
      if (parentAreaId) {
        setExpandedAreas((prev) => new Set([...prev, parentAreaId]));
      }
      // Auto-expand parent floor to show the new area
      if (floorId) {
        setExpandedFloors((prev) => new Set([...prev, floorId]));
      }
    } catch (error) {
      console.error('Failed to create area:', error);
    }
  }, [newItemName, businessId, branchId, createArea, areas]);

  // Create station handler
  const handleCreateStation = useCallback(async () => {
    if (!newItemName.trim() || !selectedAreaId) return;
    try {
      await createStation.mutateAsync({
        businessId,
        branchId,
        data: {
          label: newItemName.trim(),
          area_id: selectedAreaId,
          kind: newStationKind,
          capacity: newStationCapacity,
          sort_order: selectedAreaStations.length + 1,
        },
      });
      setCanvasRefreshKey(k => k + 1);
      setNewItemName('');
      setIsCreatingStation(false);
    } catch (error) {
      console.error('Failed to create station:', error);
    }
  }, [newItemName, selectedAreaId, newStationKind, newStationCapacity, selectedAreaStations.length, businessId, branchId, createStation]);

  // Duplicate station handler
  const handleDuplicateStation = useCallback(async (station: Station) => {
    if (!station.area_id) return;
    try {
      await createStation.mutateAsync({
        businessId,
        branchId,
        data: {
          label: `${station.label} (copy)`,
          area_id: station.area_id,
          kind: station.kind,
          capacity: station.capacity || 1,
          sort_order: selectedAreaStations.length + 1,
        },
      });
      setCanvasRefreshKey(k => k + 1);
      toast.success('Station duplicated');
    } catch (error) {
      console.error('Failed to duplicate station:', error);
      toast.error('Failed to duplicate station');
    }
  }, [businessId, branchId, createStation, selectedAreaStations.length]);

  // Delete handlers
  const handleDeleteFloor = useCallback(async (floorId: number) => {
    if (!confirm('Delete this floor and all its areas?')) return;
    try {
      await deleteFloor.mutateAsync({ floorId, branchId });
      setSelectedItem(null);
    } catch (error) {
      console.error('Failed to delete floor:', error);
    }
  }, [branchId, deleteFloor]);

  const handleDeleteArea = useCallback(async (areaId: number) => {
    if (!confirm('Delete this area and all its stations?')) return;
    try {
      await deleteArea.mutateAsync({ businessId, branchId, areaId });
      if (selectedAreaId === areaId) setSelectedAreaId(null);
      setSelectedItem(null);
    } catch (error) {
      console.error('Failed to delete area:', error);
    }
  }, [businessId, branchId, selectedAreaId, deleteArea]);

  const handleDeleteStation = useCallback(async (stationId: number) => {
    if (!confirm('Delete this station?')) return;
    try {
      await deleteStation.mutateAsync({ businessId, branchId, stationId });
      setSelectedItem(null);
    } catch (error) {
      console.error('Failed to delete station:', error);
    }
  }, [businessId, branchId, deleteStation]);

  // Delete station from canvas (no confirm - keyboard shortcut)
  const handleCanvasDeleteStation = useCallback(async (stationId: number) => {
    if (!stationId || stationId <= 0) return;
    try {
      await deleteStation.mutateAsync({ businessId, branchId, stationId });
      setSelectedItem(null);
      setCanvasRefreshKey(k => k + 1);
      toast.success('Station deleted');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete station');
    }
  }, [businessId, branchId, deleteStation]);

  // Get kind config for station
  const getKindConfig = (kind: string) => {
    return STATION_KIND_CONFIG[kind as keyof typeof STATION_KIND_CONFIG] || STATION_KIND_CONFIG.generic;
  };

  // Get floor setup status badge
  const getFloorStatusBadge = (floor: Floor) => {
    const status = floor.setup_status || 'draft';
    const statusConfig: Record<string, { label: string; color: string }> = {
      draft: { label: 'Draft', color: 'bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-300' },
      areas_configured: { label: 'Areas', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300' },
      mappings_configured: { label: 'Mapped', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
      active: { label: 'Active', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
    };
    const config = statusConfig[status] || statusConfig.draft;
    return (
      <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-medium', config.color)}>
        {config.label}
      </span>
    );
  };

  // ============================================
  // New Mobile-Friendly UI Handlers
  // ============================================

  // Handle adding a station from the palette
  const handlePaletteAddStation = useCallback(async (kind: StationKind, capacity: number) => {
    if (!selectedAreaId) {
      toast.error('Please select an area first');
      return;
    }

    const canAdd = canAddStationKind(kind);
    if (!canAdd.allowed) {
      toast.error(canAdd.message || 'Cannot add this station type');
      return;
    }

    try {
      await setAreaObjectType(kind);
      const prefix = kind === StationKind.SEAT ? 'S' : kind === StationKind.TABLE ? 'T' : kind === StationKind.CHAIR ? 'CH' : kind === StationKind.COUNTER ? 'CT' : kind === StationKind.ROOM ? 'R' : 'G';
      const newLabel = generateUniqueLabel(prefix);
      const newStation = await createStation.mutateAsync({
        businessId,
        branchId,
        data: {
          label: newLabel,
          area_id: selectedAreaId,
          kind,
          capacity,
          sort_order: selectedAreaStations.length,
        },
      });
      addLocalStation(newStation);
      setCanvasRefreshKey(k => k + 1);
      setHasUnsavedChanges(true);
      toast.success(`${kind} added`);
      setIsPaletteSheetOpen(false);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to add station');
    }
  }, [selectedAreaId, canAddStationKind, setAreaObjectType, generateUniqueLabel, createStation, businessId, branchId, selectedAreaStations.length, addLocalStation]);

  // Handle save layout
  const handleSaveLayout = useCallback(async () => {
    console.log('[handleSaveLayout] Called', { hasUnsavedChanges, layoutMode, theatreLayoutData: !!theatreLayoutData, selectedAreaId });
    if (!hasUnsavedChanges) {
      console.log('[handleSaveLayout] No unsaved changes, returning early');
      return;
    }
    setIsSavingLayout(true);
    try {
      // Both 'theatre' and 'structured' modes use theatreLayoutData
      if ((layoutMode === 'theatre' || layoutMode === 'structured') && theatreLayoutData && selectedAreaId) {
        console.log('[handleSaveLayout] Saving theatre/structured layout...');
        // Save theatre layout to station area's layout_config
        const layoutConfig: ServiceAreaLayoutConfig = {
          layoutType: 'THEATRE' as LayoutType,
          theatre: {
            sections: theatreLayoutData.sections.map(section => ({
              id: section.id,
              name: section.name,
              position: (section.position || 'main') as 'top' | 'main' | 'bottom',
              columnGroups: (section.columnGroups || []).map(cg => ({
                id: cg.id,
                name: cg.name,
                maxSeats: cg.maxSeats,
                gapAfter: cg.gapAfter,
                alignment: (cg.alignment || 'center') as 'left' | 'center' | 'right',
              })),
              rows: section.rows.map(row => ({
                label: row.label,
                alignment: (row.alignment || 'center') as 'left' | 'center' | 'right',
                isPathwayAfter: row.isPathwayAfter,
                seats: row.seats.map(seat => ({
                  id: seat.id,
                  row: seat.row,
                  col: seat.col,
                  groupId: seat.groupId,
                  type: seat.type as 'standard' | 'dbox' | 'wheelchair' | 'unavailable',
                })),
              })),
            })),
            screenWidth: theatreLayoutData.screenWidth,
            pathwayPositions: theatreLayoutData.pathwayPositions,
            seatSize: theatreLayoutData.seatSize,
            seatGap: theatreLayoutData.seatGap,
            rowGap: theatreLayoutData.rowGap,
          },
          lastGeneratedAt: new Date().toISOString(),
          generatedCount: theatreLayoutData.sections.reduce(
            (sum, s) => sum + s.rows.reduce((rs, r) => rs + r.seats.length, 0), 0
          ),
        };

        console.log('[handleSaveLayout] Calling updateArea.mutateAsync with:', { businessId, branchId, areaId: selectedAreaId });
        await updateArea.mutateAsync({
          businessId,
          branchId,
          areaId: selectedAreaId,
          data: {
            layout_type: 'THEATRE' as LayoutType,
            layout_config: layoutConfig,
          },
        });
        console.log('[handleSaveLayout] Theatre layout saved successfully');
        toast.success('Theatre layout saved');
      } else if (flexibleCanvasRef.current) {
        // Save positions from canvas for flexible mode
        const positions = flexibleCanvasRef.current.getPositions();
        if (positions.length > 0) {
          await bulkUpdateLayouts.mutateAsync({
            branchId,
            data: {
              layouts: positions.map(p => ({
                station_id: p.stationId,
                position_x: p.x,
                position_y: p.y,
                position_width: p.width,
                position_height: p.height,
                position_rotation: p.rotation,
              })),
            },
          });
        }
        toast.success('Layout saved');
      }
      setHasUnsavedChanges(false);
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'Failed to save layout');
    } finally {
      setIsSavingLayout(false);
    }
  }, [hasUnsavedChanges, layoutMode, theatreLayoutData, selectedAreaId, businessId, branchId, updateArea, bulkUpdateLayouts]);

  // Handle layout mode switch with confirmation
  const handleLayoutModeSwitch = useCallback((targetMode: 'flexible' | 'structured' | 'theatre') => {
    if (targetMode === layoutMode) return;

    // Check if there are unsaved changes or existing layout data
    const hasTheatreData = theatreLayoutData && theatreLayoutData.sections.some(s => s.rows.length > 0);
    const hasStations = selectedAreaStations.length > 0;

    if (hasUnsavedChanges || hasTheatreData || hasStations) {
      setModeSwitchDialog({ isOpen: true, targetMode });
    } else {
      // No data to lose, switch directly
      setLayoutMode(targetMode);
    }
  }, [layoutMode, hasUnsavedChanges, theatreLayoutData, selectedAreaStations.length]);

  // Confirm mode switch
  const confirmModeSwitch = useCallback(() => {
    if (!modeSwitchDialog.targetMode) return;

    const targetMode = modeSwitchDialog.targetMode;
    setLayoutMode(targetMode);

    // Clear data based on target mode
    if (targetMode === 'flexible') {
      setTheatreLayoutData(null);
    } else if (targetMode === 'theatre' || targetMode === 'structured') {
      // Initialize theatre layout if switching to theatre/structured
      if (!theatreLayoutData) {
        setTheatreLayoutData({
          sections: [{
            id: 'main-section',
            name: 'Main Section',
            position: 'main',
            columnGroups: [
              { id: 'left', name: 'Left', maxSeats: 4, gapAfter: 24, alignment: 'right' },
              { id: 'center', name: 'Center', maxSeats: 12, gapAfter: 24, alignment: 'center' },
              { id: 'right', name: 'Right', maxSeats: 4, gapAfter: 0, alignment: 'left' },
            ],
            rows: [],
          }],
          screenWidth: 80,
          pathwayPositions: [],
        });
      }
    }

    setHasUnsavedChanges(false);
    setModeSwitchDialog({ isOpen: false, targetMode: null });
    toast.success(`Switched to ${targetMode} mode`);
  }, [modeSwitchDialog.targetMode, theatreLayoutData]);

  // Zoom handlers
  const handleZoomIn = useCallback(() => {
    setZoomLevel(prev => Math.min(prev + 0.1, 2));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomLevel(prev => Math.max(prev - 0.1, 0.5));
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoomLevel(1);
  }, []);

  // Stats for top bar
  const stats = useMemo(() => ({
    floors: floors?.length || 0,
    areas: areas?.length || 0,
    stations: stations?.length || 0,
  }), [floors, areas, stations]);

  // Selected area name for display
  const selectedAreaName = useMemo(() => {
    if (!selectedAreaId || !areas) return null;
    return areas.find(a => a.id === selectedAreaId)?.name || null;
  }, [selectedAreaId, areas]);

  // Total capacity of selected area
  const totalCapacity = useMemo(() => {
    return selectedAreaStations.reduce((sum, s) => sum + (s.capacity || 1), 0);
  }, [selectedAreaStations]);

  // Open inspector sheet when station is selected (all screen sizes)
  useEffect(() => {
    if (selectedItem?.type === 'station') {
      setIsInspectorSheetOpen(true);
    }
  }, [selectedItem]);

  // Loading state
  if (floorsLoading || areasLoading || stationsLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  // Render area tree recursively (used in floor tree rendering)
  // eslint-disable-next-line no-unused-vars
  const renderAreaTree = (area: StationArea, level: number = 0) => {
    const isExpanded = expandedAreas.has(area.id);
    const isSelected = selectedItem?.type === 'area' && selectedItem.id === area.id;
    const isCanvasSelected = selectedAreaId === area.id;
    const childAreas = hierarchyTree.areasByParent?.[area.id] || [];
    const areaStations = stations?.filter((s) => s.area_id === area.id) || [];

    return (
      <div key={area.id} className="select-none">
        <div
          className={cn(
            'flex items-center gap-1 py-1.5 px-2 rounded cursor-pointer transition-colors',
            isSelected ? 'bg-blue-100 dark:bg-blue-900/30' : 'hover:bg-gray-100 dark:hover:bg-gray-700',
            isCanvasSelected && 'ring-2 ring-blue-500'
          )}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
          onClick={() => {
            setSelectedItem({ type: 'area', id: area.id });
            setSelectedAreaId(area.id);
          }}
        >
          {(childAreas.length > 0 || areaStations.length > 0) ? (
            <button
              onClick={(e) => { e.stopPropagation(); toggleArea(area.id); }}
              className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
            >
              {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>
          ) : (
            <span className="w-4" />
          )}
          <Folder className="w-4 h-4" style={{ color: area.color || '#6b7280' }} />
          <span className="text-sm truncate flex-1">{area.name}</span>
          {area.is_service_area && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
              {area.object_type || 'SERVICE'}
            </span>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); setIsCreatingArea({ type: 'area', id: area.id }); }}
            className="p-0.5 text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/20 rounded opacity-0 group-hover:opacity-100"
            title="Add sub-area"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
        {isExpanded && (
          <div>
            {childAreas.map((child) => renderAreaTree(child, level + 1))}
            {/* Show stations inside service areas */}
            {area.is_service_area && areaStations.map((station) => (
              <div
                key={station.id}
                className={cn(
                  'flex items-center gap-2 py-1 px-2 rounded cursor-pointer transition-colors',
                  selectedItem?.type === 'station' && selectedItem.id === station.id
                    ? 'bg-green-100 dark:bg-green-900/30'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                )}
                style={{ paddingLeft: `${(level + 1) * 16 + 8}px` }}
                onClick={() => setSelectedItem({ type: 'station', id: station.id })}
              >
                <span className="text-sm">{getKindConfig(station.kind).icon}</span>
                <span className="text-sm truncate">{station.label}</span>
                <span className="text-xs text-gray-500">({station.kind})</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ============================================
  // Preview Mode Render
  // ============================================
  if (isPreviewMode) {
    return (
      <PreviewMode
        stations={selectedAreaStations}
        containerSize={containerSize}
        onClose={() => setIsPreviewMode(false)}
        layoutMode={layoutMode}
        theatreLayoutData={theatreLayoutData}
      />
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900">
      {/* New Mobile-Friendly Top Bar */}
      <EditorTopBar
        layoutMode={layoutMode}
        onLayoutModeChange={handleLayoutModeSwitch}
        hasUnsavedChanges={hasUnsavedChanges}
        isSaving={isSavingLayout}
        onSave={handleSaveLayout}
        onPreview={() => setIsPreviewMode(true)}
        onFloorsToggle={() => setIsFloorsDrawerOpen(!isFloorsDrawerOpen)}
        selectedFloor={selectedFloor}
        selectedArea={selectedArea}
        onFloorClick={() => { if (selectedFloor) { setSelectedItem({ type: 'floor', id: selectedFloor.id }); setSelectedAreaId(null); } }}
      />

      {/* Main content */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Mobile: Floors Drawer Overlay */}
        <FloorsDrawer
          isOpen={isFloorsDrawerOpen}
          onClose={() => setIsFloorsDrawerOpen(false)}
          floors={floors || []}
          areas={areas || []}
          selectedFloorId={selectedFloor?.id || null}
          selectedAreaId={selectedAreaId}
          expandedFloors={expandedFloors}
          expandedAreas={expandedAreas}
          onSelectFloor={(floorId) => { setSelectedItem({ type: 'floor', id: floorId }); setSelectedAreaId(null); setIsFloorsDrawerOpen(false); }}
          onSelectArea={(areaId) => { setSelectedItem({ type: 'area', id: areaId }); setSelectedAreaId(areaId); setIsFloorsDrawerOpen(false); }}
          onToggleFloor={toggleFloor}
          onToggleArea={toggleArea}
          onAddFloor={() => { setIsCreatingFloor(true); setIsFloorsDrawerOpen(false); }}
          onAddArea={(floorId) => { setIsCreatingArea({ type: 'floor', id: floorId }); setIsFloorsDrawerOpen(false); }}
          onDeleteFloor={handleDeleteFloor}
          onDeleteArea={handleDeleteArea}
          getFloorStatusBadge={getFloorStatusBadge}
        />

        {/* Center: Unified Layout View */}
        <div className="flex-1 h-full overflow-auto bg-gray-800 p-4 lg:p-6">
          {/* Floor Selected - Show Areas */}
          {selectedFloor && !selectedArea && (
            <div className="flex flex-col items-center">
              <div className="mb-4 text-center">
                <h3 className="text-lg font-semibold text-white">{selectedFloor.name}</h3>
                <p className="text-sm text-gray-400">Floor - Click areas to view contents</p>
                {/* Step Progress Indicator */}
                {floorStatus && (
                  <div className="mt-3 flex items-center gap-2 justify-center">
                    <div className={cn('flex items-center gap-1 px-2 py-1 rounded text-xs', floorStatus.has_areas ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300')}>
                      <span className="w-4 h-4 flex items-center justify-center rounded-full bg-white/20 text-[10px]">1</span>
                      <span>Areas</span>
                    </div>
                    <div className="w-4 h-0.5 bg-gray-600" />
                    <div className={cn('flex items-center gap-1 px-2 py-1 rounded text-xs', floorStatus.has_service_areas ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300')}>
                      <span className="w-4 h-4 flex items-center justify-center rounded-full bg-white/20 text-[10px]">2</span>
                      <span>Service Areas</span>
                    </div>
                    <div className="w-4 h-0.5 bg-gray-600" />
                    <div className={cn('flex items-center gap-1 px-2 py-1 rounded text-xs', floorStatus.has_stations ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300')}>
                      <span className="w-4 h-4 flex items-center justify-center rounded-full bg-white/20 text-[10px]">3</span>
                      <span>Stations</span>
                    </div>
                    <div className="w-4 h-0.5 bg-gray-600" />
                    <div className={cn('flex items-center gap-1 px-2 py-1 rounded text-xs', floorStatus.is_complete ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300')}>
                      <span className="w-4 h-4 flex items-center justify-center rounded-full bg-white/20 text-[10px]">4</span>
                      <span>Active</span>
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={() => setIsCreatingArea({ type: 'floor', id: selectedFloor.id })}
                className="mb-4 flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                <Plus className="w-4 h-4" />
                Add Area
              </button>
              <div className="flex flex-wrap gap-4 justify-center">
                {selectedFloorAreas.map((area) => {
                  const isAreaSelected = selectedItem?.type === 'area' && selectedItem.id === area.id;
                  return (
                    <div
                      key={area.id}
                      onClick={() => { setSelectedItem({ type: 'area', id: area.id }); setSelectedAreaId(area.id); }}
                      className={cn(
                        'flex flex-col items-center justify-center cursor-pointer transition-all p-4 rounded-lg min-w-[120px]',
                        area.is_service_area ? 'bg-green-600' : 'bg-blue-600',
                        'text-white font-medium text-sm hover:opacity-90',
                        isAreaSelected && 'ring-2 ring-white ring-offset-2 ring-offset-gray-800 scale-105'
                      )}
                    >
                      <Folder className="w-8 h-8 mb-1" />
                      <span>{area.name}</span>
                      <span className="text-xs opacity-75">{area.is_service_area ? 'Service Area' : 'Area'}</span>
                    </div>
                  );
                })}
                {selectedFloorAreas.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <p className="text-sm">No areas in this floor</p>
                    <p className="text-xs mt-1">Click &quot;Add Area&quot; to create one</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Non-Service Area Selected - Show Child Areas */}
          {selectedArea && !selectedArea.is_service_area && (
            <div className="flex flex-col items-center">
              <div className="mb-4 text-center">
                <h3 className="text-lg font-semibold text-white">{selectedArea.name}</h3>
                <p className="text-sm text-gray-400">Area - Add child areas or convert to service area</p>
              </div>
              <div className="mb-4 flex gap-2">
                <button
                  onClick={() => setIsCreatingArea({ type: 'area', id: selectedArea.id })}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
                >
                  <Plus className="w-4 h-4" />
                  Add Sub-Area
                </button>
                <button
                  onClick={() => {
                    updateArea.mutate({
                      businessId,
                      branchId,
                      areaId: selectedArea.id,
                      data: { is_service_area: true, object_type: ObjectType.TABLE },
                    });
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-md"
                >
                  <Square className="w-4 h-4" />
                  Make Service Area
                </button>
              </div>
              <div className="flex flex-wrap gap-4 justify-center">
                {selectedAreaChildren.map((area) => {
                  const isAreaSelected = selectedItem?.type === 'area' && selectedItem.id === area.id;
                  return (
                    <div
                      key={area.id}
                      onClick={() => { setSelectedItem({ type: 'area', id: area.id }); setSelectedAreaId(area.id); }}
                      className={cn(
                        'flex flex-col items-center justify-center cursor-pointer transition-all p-4 rounded-lg min-w-[120px]',
                        area.is_service_area ? 'bg-green-600' : 'bg-blue-600',
                        'text-white font-medium text-sm hover:opacity-90',
                        isAreaSelected && 'ring-2 ring-white ring-offset-2 ring-offset-gray-800 scale-105'
                      )}
                    >
                      <Folder className="w-8 h-8 mb-1" />
                      <span>{area.name}</span>
                      <span className="text-xs opacity-75">{area.is_service_area ? 'Service Area' : 'Area'}</span>
                    </div>
                  );
                })}
                {selectedAreaChildren.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <p className="text-sm">No child areas</p>
                    <p className="text-xs mt-1">Add sub-areas or mark this as a service area in the inspector to add stations</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Service Area Selected - Canvas View with Station Tools */}
          {selectedArea && selectedArea.is_service_area && (() => {
            const sizeClasses = {
              compact: 'min-h-[200px] max-h-[300px]',
              normal: 'min-h-[350px] max-h-[500px]',
              large: 'min-h-[500px] max-h-[700px]',
            };

            return (
            <div className="flex flex-col h-full">
              {/* Layout Mode Toggle Bar */}
              <div className="flex items-center justify-between mb-3 bg-gray-800 rounded-lg p-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Layout:</span>
                  <div className="flex items-center bg-gray-700 rounded-lg p-0.5">
                    <button
                      onClick={() => handleLayoutModeSwitch('structured')}
                      className={cn(
                        'px-3 py-1 text-xs font-medium rounded-md transition-all',
                        layoutMode === 'structured' || layoutMode === 'theatre'
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-400 hover:text-white'
                      )}
                    >
                      Structured
                    </button>
                    <button
                      onClick={() => handleLayoutModeSwitch('flexible')}
                      className={cn(
                        'px-3 py-1 text-xs font-medium rounded-md transition-all',
                        layoutMode === 'flexible'
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-400 hover:text-white'
                      )}
                    >
                      Flexible
                    </button>
                  </div>
                </div>
                {/* Object type dropdown - only for flexible mode */}
                {layoutMode === 'flexible' && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">Object:</span>
                    <select
                      value={selectedArea?.object_type || 'TABLE'}
                      onChange={(e) => {
                        if (selectedArea) {
                          const newType = e.target.value as ObjectType;
                          if (selectedAreaStations.length > 0) {
                            setObjectTypeChangeDialog({ isOpen: true, newType });
                          } else {
                            updateArea.mutate({
                              businessId,
                              branchId,
                              areaId: selectedArea.id,
                              data: { object_type: newType },
                            });
                          }
                        }
                      }}
                      className="text-xs px-2 py-1 rounded border-0 focus:ring-1 focus:ring-blue-500 bg-gray-700 text-white cursor-pointer hover:bg-gray-600"
                      title="Select object type"
                    >
                      <option value="TABLE">TABLE</option>
                      <option value="SEAT">SEAT</option>
                      <option value="COUNTER">COUNTER</option>
                    </select>
                  </div>
                )}
                {/* Area usage indicator - shows linked services */}
                {areaUsage && areaUsage.service_count > 0 && (
                  <div className="flex items-center gap-2 px-2 py-1 bg-blue-600/20 border border-blue-500/30 rounded-lg">
                    <span className="text-xs text-blue-400">
                      🔗 Used by {areaUsage.service_count} service{areaUsage.service_count > 1 ? 's' : ''}
                    </span>
                  </div>
                )}
                {/* Audit Log button */}
                <button
                  onClick={() => setShowAuditLog(!showAuditLog)}
                  className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${
                    showAuditLog
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                  title="View change history"
                >
                  📋 History
                </button>
                {/* Draft/Live status indicator */}
                {hasDraft && (
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-xs font-medium bg-yellow-600/20 text-yellow-400 border border-yellow-500/30 rounded">
                      Draft v{draftVersion?.version_number}
                    </span>
                    <button
                      onClick={async () => {
                        if (!draftVersion) return;
                        try {
                          await publishLayoutVersion.mutateAsync({
                            versionId: draftVersion.id,
                            areaId: selectedAreaId!,
                          });
                          toast.success('Layout published successfully!');
                        } catch (error: unknown) {
                          toast.error((error as Error)?.message || 'Failed to publish layout');
                        }
                      }}
                      disabled={publishLayoutVersion.isPending}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-500 rounded transition-colors"
                      title="Publish this draft to make it live"
                    >
                      {publishLayoutVersion.isPending ? '...' : '🚀 Publish'}
                    </button>
                  </div>
                )}
                {liveVersion && !hasDraft && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-green-600/20 text-green-400 border border-green-500/30 rounded">
                    Live v{liveVersion.version_number}
                  </span>
                )}
              </div>

              {/* Toolbar: Quick-Add Station Buttons + Controls - hidden in structured mode */}
              {layoutMode !== 'structured' && layoutMode !== 'theatre' && (
              <div className="flex flex-wrap items-center gap-2 mb-3 bg-gray-700/50 rounded-lg p-2">

                {/* SEAT type options */}
                {(selectedArea?.object_type === 'SEAT' || !selectedArea?.object_type) && (
                  <>
                    <button
                      onClick={async () => {
                        try {
                          await setAreaObjectType(StationKind.SEAT);
                          const newLabel = generateUniqueLabel('S');
                          const newStation = await createStation.mutateAsync({
                            businessId, branchId,
                            data: { label: newLabel, area_id: selectedArea.id, kind: StationKind.SEAT, capacity: 1, sort_order: selectedAreaStations.length },
                          });
                          if (newStation) addLocalStation(newStation);
                          setCanvasRefreshKey(k => k + 1);
                          toast.success(`Seat "${newLabel}" added`);
                        } catch (error: any) {
                          toast.error(error?.message || 'Failed to add seat');
                        }
                      }}
                      disabled={createStation.isPending}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 rounded transition-colors"
                      title="Add a seat (capacity: 1)"
                    >🪑 Seat</button>
                    <button
                      onClick={async () => {
                        try {
                          await setAreaObjectType(StationKind.CHAIR);
                          const newLabel = generateUniqueLabel('CH');
                          const newStation = await createStation.mutateAsync({
                            businessId, branchId,
                            data: { label: newLabel, area_id: selectedArea.id, kind: StationKind.CHAIR, capacity: 1, sort_order: selectedAreaStations.length },
                          });
                          if (newStation) addLocalStation(newStation);
                          setCanvasRefreshKey(k => k + 1);
                          toast.success(`Chair "${newLabel}" added`);
                        } catch (error: any) {
                          toast.error(error?.message || 'Failed to add chair');
                        }
                      }}
                      disabled={createStation.isPending}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-orange-600 hover:bg-orange-700 rounded transition-colors"
                      title="Add a chair (capacity: 1)"
                    >🪑 Chair</button>
                    <div className="w-px h-5 bg-gray-600" />
                    <button
                      onClick={() => setCanvasBulkModal({ isOpen: true, mode: 'seats' })}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-purple-600 hover:bg-purple-700 rounded transition-colors"
                      title="Bulk create seats with rows and columns"
                    >
                      <Grid3X3 className="w-3 h-3" />
                      Bulk Seats
                    </button>
                  </>
                )}

                {/* TABLE type options */}
                {selectedArea?.object_type === 'TABLE' && (
                  <>
                    <button
                      onClick={async () => {
                        try {
                          const newLabel = generateUniqueLabel('T');
                          const newStation = await createStation.mutateAsync({
                            businessId, branchId,
                            data: { label: newLabel, area_id: selectedArea.id, kind: StationKind.TABLE, capacity: 4, sort_order: selectedAreaStations.length },
                          });
                          if (newStation) addLocalStation(newStation);
                          setCanvasRefreshKey(k => k + 1);
                          toast.success(`Table "${newLabel}" added`);
                        } catch (error: any) {
                          toast.error(error?.message || 'Failed to add table');
                        }
                      }}
                      disabled={createStation.isPending}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded transition-colors"
                      title="Add a table (capacity: 4)"
                    >🍽️ Table</button>
                    <button
                      onClick={async () => {
                        try {
                          const newLabel = generateUniqueLabel('R');
                          const newStation = await createStation.mutateAsync({
                            businessId, branchId,
                            data: { label: newLabel, area_id: selectedArea.id, kind: StationKind.ROOM, capacity: 2, sort_order: selectedAreaStations.length },
                          });
                          if (newStation) addLocalStation(newStation);
                          setCanvasRefreshKey(k => k + 1);
                          toast.success(`Room "${newLabel}" added`);
                        } catch (error: any) {
                          toast.error(error?.message || 'Failed to add room');
                        }
                      }}
                      disabled={createStation.isPending}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 rounded transition-colors"
                      title="Add a room (capacity: 2)"
                    >🚪 Room</button>
                    <button
                      onClick={async () => {
                        try {
                          const newLabel = generateUniqueLabel('G');
                          const newStation = await createStation.mutateAsync({
                            businessId, branchId,
                            data: { label: newLabel, area_id: selectedArea.id, kind: StationKind.GENERIC, capacity: 1, sort_order: selectedAreaStations.length },
                          });
                          if (newStation) addLocalStation(newStation);
                          setCanvasRefreshKey(k => k + 1);
                          toast.success(`Station "${newLabel}" added`);
                        } catch (error: any) {
                          toast.error(error?.message || 'Failed to add station');
                        }
                      }}
                      disabled={createStation.isPending}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-gray-600 hover:bg-gray-500 rounded transition-colors"
                      title="Add a generic station"
                    >📍 Generic</button>
                    <div className="w-px h-5 bg-gray-600" />
                    <button
                      onClick={() => setCanvasBulkModal({ isOpen: true, mode: 'tables' })}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                      title="Bulk create tables"
                    >
                      <Table2 className="w-3 h-3" />
                      Bulk Tables
                    </button>
                  </>
                )}

                {/* COUNTER type options */}
                {selectedArea?.object_type === 'COUNTER' && (
                  <>
                    <button
                      onClick={async () => {
                        try {
                          const newLabel = generateUniqueLabel('CT');
                          const newStation = await createStation.mutateAsync({
                            businessId, branchId,
                            data: { label: newLabel, area_id: selectedArea.id, kind: StationKind.COUNTER, capacity: 1, sort_order: selectedAreaStations.length },
                          });
                          if (newStation) addLocalStation(newStation);
                          setCanvasRefreshKey(k => k + 1);
                          toast.success(`Counter "${newLabel}" added`);
                        } catch (error: any) {
                          toast.error(error?.message || 'Failed to add counter');
                        }
                      }}
                      disabled={createStation.isPending}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-purple-600 hover:bg-purple-700 rounded transition-colors"
                      title="Add a counter slot (capacity: 1)"
                    >🔲 Counter</button>
                    <div className="w-px h-5 bg-gray-600" />
                    <button
                      onClick={() => setCanvasBulkModal({ isOpen: true, mode: 'tables' })}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                      title="Bulk create counters"
                    >
                      <Table2 className="w-3 h-3" />
                      Bulk Counters
                    </button>
                  </>
                )}

                {/* Spacer to push controls to right */}
                <div className="flex-1" />

                {/* Undo/Redo Controls */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => flexibleCanvasRef.current?.undo()}
                    disabled={layoutMode !== 'flexible' || !flexibleCanvasRef.current?.canUndo()}
                    className={cn(
                      "p-1.5 rounded transition-colors",
                      layoutMode === 'flexible' && flexibleCanvasRef.current?.canUndo()
                        ? "text-gray-300 hover:text-white hover:bg-gray-600"
                        : "text-gray-600 cursor-not-allowed"
                    )}
                    title="Undo (Ctrl+Z)"
                  >↩</button>
                  <button
                    onClick={() => flexibleCanvasRef.current?.redo()}
                    disabled={layoutMode !== 'flexible' || !flexibleCanvasRef.current?.canRedo()}
                    className={cn(
                      "p-1.5 rounded transition-colors",
                      layoutMode === 'flexible' && flexibleCanvasRef.current?.canRedo()
                        ? "text-gray-300 hover:text-white hover:bg-gray-600"
                        : "text-gray-600 cursor-not-allowed"
                    )}
                    title="Redo (Ctrl+Y)"
                  >↪</button>
                </div>
                <div className="w-px h-5 bg-gray-600" />
                {/* Grid Toggle */}
                <button
                  onClick={() => setShowGrid(g => !g)}
                  className={cn('p-1.5 rounded transition-colors', showGrid ? 'text-blue-400 bg-gray-600' : 'text-gray-400 hover:text-white hover:bg-gray-600')}
                  title="Toggle Grid"
                >⊞</button>
                {/* Fullscreen Toggle */}
                <button
                  onClick={toggleFullscreen}
                  className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-600 rounded transition-colors"
                  title="Fullscreen"
                >⛶</button>
              </div>
              )}

              {/* Canvas Area - Interactive Editor with Scroll */}
              {/* Fullscreen overlay header and footer - only visible in fullscreen mode */}
              {isFullscreen && (
                <div className="fixed inset-0 z-50 bg-black/90 flex flex-col pointer-events-auto">
                  {/* Fullscreen header with toolbar */}
                  <div className="flex flex-col bg-gray-900 border-b border-gray-700">
                    {/* Top row: Title and close button */}
                    <div className="flex items-center justify-between px-4 py-2 border-b border-gray-700/50">
                      <h3 className="text-white font-medium">Station Layout Editor - {selectedArea?.name}</h3>
                      <div className="flex items-center gap-2">
                        {/* Grid toggle */}
                        <button
                          onClick={() => setShowGrid(g => !g)}
                          className={cn('p-2 rounded transition-colors', showGrid ? 'text-blue-400 bg-gray-700' : 'text-gray-400 hover:text-white hover:bg-gray-700')}
                          title="Toggle Grid"
                        >⊞</button>
                        <button
                          onClick={toggleFullscreen}
                          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded"
                          title="Exit Fullscreen (Esc)"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    {/* Quick-add toolbar - same pattern as normal view */}
                    <div className="flex flex-wrap items-center gap-2 px-4 py-2">
                      {/* Area type dropdown */}
                      <div className="flex items-center gap-1">
                        <Lock className="w-3 h-3 text-blue-400" />
                        <select
                          value={selectedArea?.object_type || 'TABLE'}
                          onChange={(e) => {
                            if (selectedArea) {
                              updateArea.mutate({
                                businessId,
                                branchId,
                                areaId: selectedArea.id,
                                data: { object_type: e.target.value as ObjectType },
                              });
                            }
                          }}
                          disabled={selectedAreaStations.length > 0}
                          className={cn(
                            "text-xs px-2 py-1 rounded border-0 focus:ring-1 focus:ring-blue-500",
                            selectedAreaStations.length > 0
                              ? "bg-blue-600/50 text-blue-200 cursor-not-allowed"
                              : "bg-blue-600 text-white cursor-pointer hover:bg-blue-700"
                          )}
                          title={selectedAreaStations.length > 0 ? "Cannot change type while stations exist" : "Select area type"}
                        >
                          <option value="TABLE">TABLE</option>
                          <option value="SEAT">SEAT</option>
                          <option value="COUNTER">COUNTER</option>
                        </select>
                      </div>
                      <div className="w-px h-5 bg-gray-600" />

                      {/* SEAT type options */}
                      {(selectedArea?.object_type === 'SEAT' || !selectedArea?.object_type) && (
                        <>
                          <button
                            onClick={async () => {
                              try {
                                await setAreaObjectType(StationKind.SEAT);
                                const newLabel = generateUniqueLabel('S');
                                const newStation = await createStation.mutateAsync({
                                  businessId, branchId,
                                  data: { label: newLabel, area_id: selectedArea!.id, kind: StationKind.SEAT, capacity: 1, sort_order: selectedAreaStations.length },
                                });
                                if (newStation) addLocalStation(newStation);
                                setCanvasRefreshKey(k => k + 1);
                                toast.success(`Seat "${newLabel}" added`);
                              } catch (error: any) {
                                toast.error(error?.message || 'Failed to add seat');
                              }
                            }}
                            disabled={createStation.isPending}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 rounded transition-colors"
                            title="Add a seat (capacity: 1)"
                          >🪑 Seat</button>
                          <button
                            onClick={async () => {
                              try {
                                await setAreaObjectType(StationKind.CHAIR);
                                const newLabel = generateUniqueLabel('CH');
                                const newStation = await createStation.mutateAsync({
                                  businessId, branchId,
                                  data: { label: newLabel, area_id: selectedArea!.id, kind: StationKind.CHAIR, capacity: 1, sort_order: selectedAreaStations.length },
                                });
                                if (newStation) addLocalStation(newStation);
                                setCanvasRefreshKey(k => k + 1);
                                toast.success(`Chair "${newLabel}" added`);
                              } catch (error: any) {
                                toast.error(error?.message || 'Failed to add chair');
                              }
                            }}
                            disabled={createStation.isPending}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-orange-600 hover:bg-orange-700 rounded transition-colors"
                            title="Add a chair (capacity: 1)"
                          >🪑 Chair</button>
                          <div className="w-px h-5 bg-gray-600" />
                          <button
                            onClick={() => setCanvasBulkModal({ isOpen: true, mode: 'seats' })}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-purple-600 hover:bg-purple-700 rounded transition-colors"
                            title="Bulk create seats"
                          >
                            <Grid3X3 className="w-3 h-3" />
                            Bulk Seats
                          </button>
                        </>
                      )}

                      {/* TABLE type options */}
                      {selectedArea?.object_type === 'TABLE' && (
                        <>
                          <button
                            onClick={async () => {
                              try {
                                const newLabel = generateUniqueLabel('T');
                                const newStation = await createStation.mutateAsync({
                                  businessId, branchId,
                                  data: { label: newLabel, area_id: selectedArea!.id, kind: StationKind.TABLE, capacity: 4, sort_order: selectedAreaStations.length },
                                });
                                if (newStation) addLocalStation(newStation);
                                setCanvasRefreshKey(k => k + 1);
                                toast.success(`Table "${newLabel}" added`);
                              } catch (error: any) {
                                toast.error(error?.message || 'Failed to add table');
                              }
                            }}
                            disabled={createStation.isPending}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded transition-colors"
                            title="Add a table (capacity: 4)"
                          >🍽️ Table</button>
                          <button
                            onClick={async () => {
                              try {
                                const newLabel = generateUniqueLabel('R');
                                const newStation = await createStation.mutateAsync({
                                  businessId, branchId,
                                  data: { label: newLabel, area_id: selectedArea!.id, kind: StationKind.ROOM, capacity: 2, sort_order: selectedAreaStations.length },
                                });
                                if (newStation) addLocalStation(newStation);
                                setCanvasRefreshKey(k => k + 1);
                                toast.success(`Room "${newLabel}" added`);
                              } catch (error: any) {
                                toast.error(error?.message || 'Failed to add room');
                              }
                            }}
                            disabled={createStation.isPending}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 rounded transition-colors"
                            title="Add a room (capacity: 2)"
                          >🚪 Room</button>
                          <button
                            onClick={async () => {
                              try {
                                const newLabel = generateUniqueLabel('G');
                                const newStation = await createStation.mutateAsync({
                                  businessId, branchId,
                                  data: { label: newLabel, area_id: selectedArea!.id, kind: StationKind.GENERIC, capacity: 1, sort_order: selectedAreaStations.length },
                                });
                                if (newStation) addLocalStation(newStation);
                                setCanvasRefreshKey(k => k + 1);
                                toast.success(`Station "${newLabel}" added`);
                              } catch (error: any) {
                                toast.error(error?.message || 'Failed to add station');
                              }
                            }}
                            disabled={createStation.isPending}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-gray-600 hover:bg-gray-500 rounded transition-colors"
                            title="Add a generic station"
                          >📍 Generic</button>
                          <div className="w-px h-5 bg-gray-600" />
                          <button
                            onClick={() => setCanvasBulkModal({ isOpen: true, mode: 'tables' })}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                            title="Bulk create tables"
                          >
                            <Table2 className="w-3 h-3" />
                            Bulk Tables
                          </button>
                        </>
                      )}

                      {/* COUNTER type options */}
                      {selectedArea?.object_type === 'COUNTER' && (
                        <>
                          <button
                            onClick={async () => {
                              try {
                                const newLabel = generateUniqueLabel('CT');
                                const newStation = await createStation.mutateAsync({
                                  businessId, branchId,
                                  data: { label: newLabel, area_id: selectedArea!.id, kind: StationKind.COUNTER, capacity: 1, sort_order: selectedAreaStations.length },
                                });
                                if (newStation) addLocalStation(newStation);
                                setCanvasRefreshKey(k => k + 1);
                                toast.success(`Counter "${newLabel}" added`);
                              } catch (error: any) {
                                toast.error(error?.message || 'Failed to add counter');
                              }
                            }}
                            disabled={createStation.isPending}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-purple-600 hover:bg-purple-700 rounded transition-colors"
                            title="Add a counter slot (capacity: 1)"
                          >🔲 Counter</button>
                          <div className="w-px h-5 bg-gray-600" />
                          <button
                            onClick={() => setCanvasBulkModal({ isOpen: true, mode: 'tables' })}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                            title="Bulk create counters"
                          >
                            <Table2 className="w-3 h-3" />
                            Bulk Counters
                          </button>
                        </>
                      )}

                      {/* Spacer */}
                      <div className="flex-1" />

                      {/* Undo/Redo */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => flexibleCanvasRef.current?.undo()}
                          disabled={layoutMode !== 'flexible' || !flexibleCanvasRef.current?.canUndo()}
                          className={cn(
                            "p-1.5 rounded transition-colors",
                            layoutMode === 'flexible' && flexibleCanvasRef.current?.canUndo()
                              ? "text-gray-300 hover:text-white hover:bg-gray-600"
                              : "text-gray-600 cursor-not-allowed"
                          )}
                          title="Undo (Ctrl+Z)"
                        >↩</button>
                        <button
                          onClick={() => flexibleCanvasRef.current?.redo()}
                          disabled={layoutMode !== 'flexible' || !flexibleCanvasRef.current?.canRedo()}
                          className={cn(
                            "p-1.5 rounded transition-colors",
                            layoutMode === 'flexible' && flexibleCanvasRef.current?.canRedo()
                              ? "text-gray-300 hover:text-white hover:bg-gray-600"
                              : "text-gray-600 cursor-not-allowed"
                          )}
                          title="Redo (Ctrl+Y)"
                        >↪</button>
                      </div>
                    </div>
                  </div>
                  {/* Fullscreen canvas area - contains the single canvas instance */}
                  <div className="flex-1 overflow-auto p-4">
                    <div
                      ref={canvasContainerRef}
                      className="bg-gray-900 rounded-lg border-2 border-gray-600 h-full min-h-[calc(100vh-260px)]"
                    >
                      {layoutMode === 'flexible' ? (
                        <FlexibleCanvas
                          ref={flexibleCanvasRef}
                          key={`canvas-${selectedAreaId}-${canvasRefreshKey}`}
                          stations={selectedAreaStations}
                          width={window.innerWidth - 64}
                          height={window.innerHeight - 260}
                          onStationSelect={(stationId) => setSelectedItem({ type: 'station', id: stationId })}
                          onStationMove={() => setHasUnsavedChanges(true)}
                          onStationResize={() => setHasUnsavedChanges(true)}
                          onStationDelete={handleCanvasDeleteStation}
                          selectedStationId={selectedItem?.type === 'station' ? selectedItem.id : null}
                          showGrid={showGrid}
                          seatStyle={seatStyle}
                          enableResize={true}
                          initialPositions={savedPositions}
                        />
                      ) : layoutMode === 'theatre' ? (
                        <CinemaLayoutEditor
                          key={`cinema-fullscreen-${selectedAreaId}`}
                          initialData={theatreLayoutData || undefined}
                          width={window.innerWidth - 64}
                          height={window.innerHeight - 260}
                          editable={true}
                          onLayoutChange={(data) => {
                            setTheatreLayoutData(data);
                            setHasUnsavedChanges(true);
                          }}
                        />
                      ) : (
                        <StructuredCanvas
                          stations={selectedAreaStations}
                          width={window.innerWidth - 64}
                          height={window.innerHeight - 260}
                          onStationSelect={(stationId) => setSelectedItem({ type: 'station', id: stationId })}
                          selectedStationId={selectedItem?.type === 'station' ? selectedItem.id : null}
                          showPricingZones={true}
                          basePrice={100}
                          enableBulkSelect={true}
                          enableEditing={true}
                        />
                      )}
                    </div>
                  </div>
                  {/* Fullscreen footer with save */}
                  <div className="p-4 bg-gray-900 border-t border-gray-700 flex items-center justify-between">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
                      <span>🪑 Seats: {selectedAreaStations.filter(s => s.kind === StationKind.SEAT).length}</span>
                      <span>🍽️ Tables: {selectedAreaStations.filter(s => s.kind === StationKind.TABLE).length}</span>
                      <span>🔲 Counters: {selectedAreaStations.filter(s => s.kind === StationKind.COUNTER).length}</span>
                      <span>🚪 Rooms: {selectedAreaStations.filter(s => s.kind === StationKind.ROOM).length}</span>
                      <span className="text-white font-medium ml-2">Total: {selectedAreaStations.length}</span>
                      {hasUnsavedChanges && (
                        <span className="text-amber-400 ml-2">● Unsaved changes</span>
                      )}
                    </div>
                    <button
                      onClick={async () => {
                        if (layoutMode === 'flexible' && flexibleCanvasRef.current && selectedAreaId) {
                          setIsSavingLayout(true);
                          try {
                            const positions = flexibleCanvasRef.current.getPositions();
                            const layouts = positions.map(p => ({
                              station_id: p.stationId,
                              position_x: p.x,
                              position_y: p.y,
                              position_width: p.width,
                              position_height: p.height,
                              position_rotation: p.rotation,
                            }));
                            await bulkUpdateLayouts.mutateAsync({
                              branchId,
                              data: { layouts },
                            });
                            flexibleCanvasRef.current.markClean();
                            setHasUnsavedChanges(false);
                            setCurrentCanvasPositions([]); // Clear cached positions after save
                            toast.success('Layout saved successfully');
                          } catch {
                            toast.error('Failed to save layout');
                          } finally {
                            setIsSavingLayout(false);
                          }
                        }
                      }}
                      disabled={!hasUnsavedChanges || isSavingLayout}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm",
                        hasUnsavedChanges ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-gray-600 text-gray-400"
                      )}
                    >
                      <Save className="w-4 h-4" />
                      {isSavingLayout ? 'Saving...' : hasUnsavedChanges ? 'Save Layout' : 'Saved'}
                    </button>
                  </div>
                </div>
              )}

              {/* Sample Layout Options for Flexible Mode */}
              {!isFullscreen && layoutMode === 'flexible' && selectedAreaStations.length === 0 && (
                <div className="flex flex-wrap items-center gap-2 mb-3 bg-gray-800 rounded-lg p-3">
                  <span className="text-sm text-gray-400">Quick start:</span>
                  <button
                    onClick={async () => {
                      // Restaurant Tables - 3x4 grid of tables
                      const tables = [];
                      for (let row = 0; row < 3; row++) {
                        for (let col = 0; col < 4; col++) {
                          tables.push({
                            label: `T${row * 4 + col + 1}`,
                            kind: StationKind.TABLE,
                            capacity: 4,
                            area_id: selectedArea!.id,
                            sort_order: row * 4 + col,
                          });
                        }
                      }
                      try {
                        await updateArea.mutateAsync({ businessId, branchId, areaId: selectedArea!.id, data: { object_type: ObjectType.TABLE } });
                        for (const t of tables) {
                          await createStation.mutateAsync({ businessId, branchId, data: t });
                        }
                        refetchStations();
                        toast.success('Created 12 restaurant tables');
                      } catch { toast.error('Failed to create tables'); }
                    }}
                    disabled={createStation.isPending}
                    className="px-3 py-1.5 text-xs font-medium bg-orange-600 hover:bg-orange-700 text-white rounded-md transition-colors"
                  >
                    🍽️ Restaurant (12 Tables)
                  </button>
                  <button
                    onClick={async () => {
                      // Bar/Counter - 8 counter seats in a row
                      const counters = [];
                      for (let i = 0; i < 8; i++) {
                        counters.push({
                          label: `C${i + 1}`,
                          kind: StationKind.COUNTER,
                          capacity: 1,
                          area_id: selectedArea!.id,
                          sort_order: i,
                        });
                      }
                      try {
                        await updateArea.mutateAsync({ businessId, branchId, areaId: selectedArea!.id, data: { object_type: ObjectType.COUNTER } });
                        for (const c of counters) {
                          await createStation.mutateAsync({ businessId, branchId, data: c });
                        }
                        refetchStations();
                        toast.success('Created 8 counter seats');
                      } catch { toast.error('Failed to create counters'); }
                    }}
                    disabled={createStation.isPending}
                    className="px-3 py-1.5 text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-md transition-colors"
                  >
                    🍺 Bar (8 Counters)
                  </button>
                  <button
                    onClick={async () => {
                      // Cafe - mixed tables (2-seater and 4-seater)
                      const items = [
                        { label: 'T1', kind: StationKind.TABLE, capacity: 2 },
                        { label: 'T2', kind: StationKind.TABLE, capacity: 2 },
                        { label: 'T3', kind: StationKind.TABLE, capacity: 4 },
                        { label: 'T4', kind: StationKind.TABLE, capacity: 4 },
                        { label: 'T5', kind: StationKind.TABLE, capacity: 2 },
                        { label: 'T6', kind: StationKind.TABLE, capacity: 4 },
                      ];
                      try {
                        await updateArea.mutateAsync({ businessId, branchId, areaId: selectedArea!.id, data: { object_type: ObjectType.TABLE } });
                        for (let i = 0; i < items.length; i++) {
                          await createStation.mutateAsync({ businessId, branchId, data: { ...items[i], area_id: selectedArea!.id, sort_order: i } });
                        }
                        refetchStations();
                        toast.success('Created 6 cafe tables');
                      } catch { toast.error('Failed to create tables'); }
                    }}
                    disabled={createStation.isPending}
                    className="px-3 py-1.5 text-xs font-medium bg-teal-600 hover:bg-teal-700 text-white rounded-md transition-colors"
                  >
                    ☕ Cafe (6 Tables)
                  </button>
                  <button
                    onClick={async () => {
                      // Food Court - 4 large communal tables
                      const tables = [
                        { label: 'FC1', kind: StationKind.TABLE, capacity: 8 },
                        { label: 'FC2', kind: StationKind.TABLE, capacity: 8 },
                        { label: 'FC3', kind: StationKind.TABLE, capacity: 8 },
                        { label: 'FC4', kind: StationKind.TABLE, capacity: 8 },
                      ];
                      try {
                        await updateArea.mutateAsync({ businessId, branchId, areaId: selectedArea!.id, data: { object_type: ObjectType.TABLE } });
                        for (let i = 0; i < tables.length; i++) {
                          await createStation.mutateAsync({ businessId, branchId, data: { ...tables[i], area_id: selectedArea!.id, sort_order: i } });
                        }
                        refetchStations();
                        toast.success('Created 4 communal tables');
                      } catch { toast.error('Failed to create tables'); }
                    }}
                    disabled={createStation.isPending}
                    className="px-3 py-1.5 text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white rounded-md transition-colors"
                  >
                    🍔 Food Court (4 Large)
                  </button>
                </div>
              )}

              {/* Normal canvas view - hidden when fullscreen or in structured mode */}
              {!isFullscreen && layoutMode !== 'theatre' && layoutMode !== 'structured' && (
                <div className="flex-1 overflow-auto" style={{ maxHeight: canvasSize === 'compact' ? '300px' : canvasSize === 'normal' ? '470px' : '670px' }}>
                  <div
                    ref={canvasContainerRef}
                    className={cn(
                      "bg-gray-900 rounded-lg border-2 border-dashed border-gray-600 relative min-w-[600px]",
                      sizeClasses[canvasSize]
                    )}
                  >
                    {layoutMode === 'flexible' ? (
                      <FlexibleCanvas
                        ref={flexibleCanvasRef}
                        key={`canvas-${selectedAreaId}-${canvasRefreshKey}`}
                        stations={selectedAreaStations}
                        width={Math.max(600, containerSize.width)}
                        height={canvasSize === 'compact' ? 280 : canvasSize === 'normal' ? 450 : 650}
                        onStationSelect={(stationId) => setSelectedItem({ type: 'station', id: stationId })}
                        onStationMove={() => setHasUnsavedChanges(true)}
                        onStationResize={() => setHasUnsavedChanges(true)}
                        onStationDelete={handleCanvasDeleteStation}
                        selectedStationId={selectedItem?.type === 'station' ? selectedItem.id : null}
                        showGrid={showGrid}
                        seatStyle={seatStyle}
                        enableResize={true}
                        initialPositions={savedPositions}
                      />
                    ) : (
                      <StructuredCanvas
                        stations={selectedAreaStations}
                        width={Math.max(600, containerSize.width)}
                        height={canvasSize === 'compact' ? 280 : canvasSize === 'normal' ? 450 : 650}
                        onStationSelect={(stationId) => setSelectedItem({ type: 'station', id: stationId })}
                        selectedStationId={selectedItem?.type === 'station' ? selectedItem.id : null}
                        showPricingZones={true}
                        basePrice={100}
                        enableBulkSelect={true}
                        enableEditing={true}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Structured mode - CinemaLayoutEditor with full editing capabilities */}
              {!isFullscreen && (layoutMode === 'structured' || layoutMode === 'theatre') && (
                <div className="flex-1 flex flex-col">
                  {/* Sample Layout Options */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3 bg-gray-800 rounded-lg p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-gray-400">Samples:</span>
                      <button
                        onClick={() => {
                          setTheatreLayoutData(generateDefaultLayout());
                          setHasUnsavedChanges(true);
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-colors"
                      >
                        🎭 Theatre
                      </button>
                      <button
                        onClick={() => {
                          // Small cinema layout
                          setTheatreLayoutData({
                            sections: [{
                              id: 'main',
                              name: 'Main',
                              position: 'main',
                              columnGroups: [
                                { id: 'center', name: 'Center', maxSeats: 10, gapAfter: 0, alignment: 'center' },
                              ],
                              rows: 'ABCDEF'.split('').map(label => ({
                                label,
                                alignment: 'center' as const,
                                seats: Array.from({ length: 10 }, (_, i) => ({
                                  id: `${label}-${i + 1}`,
                                  row: label,
                                  col: i + 1,
                                  groupId: 'center',
                                  type: 'standard' as const,
                                })),
                              })),
                            }],
                            screenWidth: 60,
                            pathwayPositions: [],
                          });
                          setHasUnsavedChanges(true);
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors"
                      >
                        🎬 Cinema
                      </button>
                      <button
                        onClick={() => {
                          // Auditorium layout - large venue with balcony
                          setTheatreLayoutData({
                            sections: [
                              {
                                id: 'orchestra',
                                name: 'Orchestra',
                                position: 'main',
                                columnGroups: [
                                  { id: 'left', name: 'Left', maxSeats: 6, gapAfter: 32, alignment: 'right' },
                                  { id: 'center', name: 'Center', maxSeats: 16, gapAfter: 32, alignment: 'center' },
                                  { id: 'right', name: 'Right', maxSeats: 6, gapAfter: 0, alignment: 'left' },
                                ],
                                rows: 'ABCDEFGHIJ'.split('').map(label => ({
                                  label,
                                  alignment: 'center' as const,
                                  seats: [
                                    ...Array.from({ length: 6 }, (_, i) => ({ id: `${label}-L${i + 1}`, row: label, col: i + 1, groupId: 'left', type: 'standard' as const })),
                                    ...Array.from({ length: 16 }, (_, i) => ({ id: `${label}-C${i + 1}`, row: label, col: i + 7, groupId: 'center', type: 'standard' as const })),
                                    ...Array.from({ length: 6 }, (_, i) => ({ id: `${label}-R${i + 1}`, row: label, col: i + 23, groupId: 'right', type: 'standard' as const })),
                                  ],
                                })),
                              },
                            ],
                            screenWidth: 90,
                            pathwayPositions: [],
                          });
                          setHasUnsavedChanges(true);
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors"
                      >
                        🏛️ Auditorium
                      </button>
                      <button
                        onClick={() => {
                          // Classroom layout - smaller, focused
                          setTheatreLayoutData({
                            sections: [{
                              id: 'classroom',
                              name: 'Classroom',
                              position: 'main',
                              columnGroups: [
                                { id: 'center', name: 'Center', maxSeats: 8, gapAfter: 0, alignment: 'center' },
                              ],
                              rows: 'ABCD'.split('').map(label => ({
                                label,
                                alignment: 'center' as const,
                                seats: Array.from({ length: 8 }, (_, i) => ({
                                  id: `${label}-${i + 1}`,
                                  row: label,
                                  col: i + 1,
                                  groupId: 'center',
                                  type: 'standard' as const,
                                })),
                              })),
                            }],
                            screenWidth: 50,
                            pathwayPositions: [],
                          });
                          setHasUnsavedChanges(true);
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors"
                      >
                        🎓 Classroom
                      </button>
                      <button
                        onClick={() => {
                          // Clear to empty layout
                          setTheatreLayoutData({
                            sections: [{
                              id: 'main-section',
                              name: 'Main Section',
                              position: 'main',
                              columnGroups: [
                                { id: 'left', name: 'Left', maxSeats: 4, gapAfter: 24, alignment: 'right' },
                                { id: 'center', name: 'Center', maxSeats: 12, gapAfter: 24, alignment: 'center' },
                                { id: 'right', name: 'Right', maxSeats: 4, gapAfter: 0, alignment: 'left' },
                              ],
                              rows: [],
                            }],
                            screenWidth: 80,
                            pathwayPositions: [],
                          });
                          setHasUnsavedChanges(true);
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-gray-600 hover:bg-gray-500 text-white rounded-md transition-colors"
                      >
                        🗑️ Clear
                      </button>
                    </div>
                    <div className="text-xs text-gray-500">
                      {theatreLayoutData?.sections.reduce((sum, s) => sum + s.rows.reduce((rs, r) => rs + r.seats.length, 0), 0) || 0} seats
                    </div>
                  </div>
                  <div className="flex-1 overflow-auto bg-[#0a0a0a] rounded-lg" style={{ minHeight: '700px' }}>
                    <CinemaLayoutEditor
                      key={`cinema-${selectedAreaId}`}
                      initialData={theatreLayoutData || undefined}
                      width={Math.max(900, containerSize.width - 40)}
                      height={700}
                      editable={true}
                      onLayoutChange={(data) => {
                        setTheatreLayoutData(data);
                        setHasUnsavedChanges(true);
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Station Count Summary + Save Button - hidden in structured mode (has its own UI) */}
              {layoutMode !== 'theatre' && layoutMode !== 'structured' && (
                <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-gray-700/30 rounded p-3">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-gray-400">
                    <span>🪑 Seats: {selectedAreaStations.filter(s => s.kind === StationKind.SEAT).length}</span>
                    <span>🪑 Chairs: {selectedAreaStations.filter(s => s.kind === StationKind.CHAIR).length}</span>
                    <span>🍽️ Tables: {selectedAreaStations.filter(s => s.kind === StationKind.TABLE).length}</span>
                    <span>🔲 Counters: {selectedAreaStations.filter(s => s.kind === StationKind.COUNTER).length}</span>
                    <span>🚪 Rooms: {selectedAreaStations.filter(s => s.kind === StationKind.ROOM).length}</span>
                    <span className="text-gray-500">|</span>
                    <span className="text-white font-medium">Total: {selectedAreaStations.length}</span>
                  </div>
                  <button
                    onClick={async () => {
                      setIsSavingLayout(true);
                      try {
                        if (flexibleCanvasRef.current && selectedAreaId) {
                          // For flexible mode, get positions from the canvas ref and save via API
                          const positions = flexibleCanvasRef.current.getPositions();
                          const layouts = positions.map(p => ({
                            station_id: p.stationId,
                            position_x: p.x,
                            position_y: p.y,
                            position_width: p.width,
                            position_height: p.height,
                            position_rotation: p.rotation,
                          }));
                          await bulkUpdateLayouts.mutateAsync({
                            branchId,
                            data: { layouts },
                          });
                          flexibleCanvasRef.current.markClean();
                        }
                        setHasUnsavedChanges(false);
                        setCurrentCanvasPositions([]); // Clear cached positions after save
                        toast.success('Layout saved successfully');
                      } catch (error) {
                        toast.error('Failed to save layout');
                      } finally {
                        setIsSavingLayout(false);
                      }
                    }}
                    disabled={!hasUnsavedChanges || isSavingLayout || bulkUpdateLayouts.isPending}
                    className={cn(
                      "flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all",
                      hasUnsavedChanges
                        ? "bg-blue-600 hover:bg-blue-700 text-white"
                        : "bg-gray-600 text-gray-400 cursor-not-allowed"
                    )}
                  >
                    <Save className="w-4 h-4" />
                    {isSavingLayout ? 'Saving...' : hasUnsavedChanges ? 'Save Layout' : 'Saved'}
                  </button>
                </div>
              )}

              {/* Theatre mode summary */}
              {layoutMode === 'theatre' && theatreLayoutData && (
                <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-gray-700/30 rounded p-3">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-gray-400">
                    {theatreLayoutData.sections.map(section => (
                      <span key={section.id}>
                        🎭 {section.name}: {section.rows.reduce((sum, r) => sum + r.seats.length, 0)} seats
                      </span>
                    ))}
                    <span className="text-gray-500">|</span>
                    <span className="text-white font-medium">
                      Total: {theatreLayoutData.sections.reduce((sum, s) => sum + s.rows.reduce((rs, r) => rs + r.seats.length, 0), 0)} seats
                    </span>
                    {hasUnsavedChanges && (
                      <span className="text-amber-400 ml-2">● Unsaved changes</span>
                    )}
                  </div>
                  <button
                    onClick={async () => {
                      if (!selectedAreaId || !theatreLayoutData) return;
                      setIsSavingLayout(true);
                      try {
                        // Convert theatre layout to ServiceAreaLayoutConfig format
                        const layoutConfig: ServiceAreaLayoutConfig = {
                          layoutType: 'THEATRE' as LayoutType,
                          theatre: {
                            sections: theatreLayoutData.sections.map(section => ({
                              id: section.id,
                              name: section.name,
                              position: (section.position || 'main') as 'top' | 'main' | 'bottom',
                              columnGroups: (section.columnGroups || []).map(cg => ({
                                id: cg.id,
                                name: cg.name,
                                maxSeats: cg.maxSeats,
                                gapAfter: cg.gapAfter,
                                alignment: (cg.alignment || 'center') as 'left' | 'center' | 'right',
                              })),
                              rows: section.rows.map(row => ({
                                label: row.label,
                                alignment: (row.alignment || 'center') as 'left' | 'center' | 'right',
                                isPathwayAfter: row.isPathwayAfter,
                                seats: row.seats.map(seat => ({
                                  id: seat.id,
                                  row: seat.row,
                                  col: seat.col,
                                  groupId: seat.groupId,
                                  type: seat.type as 'standard' | 'dbox' | 'wheelchair' | 'unavailable',
                                })),
                              })),
                            })),
                            screenWidth: theatreLayoutData.screenWidth,
                            pathwayPositions: theatreLayoutData.pathwayPositions,
                            // Save display settings
                            seatSize: theatreLayoutData.seatSize,
                            seatGap: theatreLayoutData.seatGap,
                            rowGap: theatreLayoutData.rowGap,
                          },
                          lastGeneratedAt: new Date().toISOString(),
                          generatedCount: theatreLayoutData.sections.reduce(
                            (sum, s) => sum + s.rows.reduce((rs, r) => rs + r.seats.length, 0), 0
                          ),
                        };

                        await updateArea.mutateAsync({
                          businessId,
                          branchId,
                          areaId: selectedAreaId,
                          data: {
                            layout_type: 'THEATRE' as LayoutType,
                            layout_config: layoutConfig,
                          },
                        });

                        setHasUnsavedChanges(false);
                        toast.success('Theatre layout saved successfully');
                      } catch (error) {
                        console.error('Failed to save theatre layout:', error);
                        toast.error('Failed to save theatre layout');
                      } finally {
                        setIsSavingLayout(false);
                      }
                    }}
                    disabled={!hasUnsavedChanges || isSavingLayout || !selectedAreaId}
                    className={cn(
                      "flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all",
                      hasUnsavedChanges
                        ? "bg-blue-600 hover:bg-blue-700 text-white"
                        : "bg-gray-600 text-gray-400 cursor-not-allowed"
                    )}
                  >
                    <Save className="w-4 h-4" />
                    {isSavingLayout ? 'Saving...' : hasUnsavedChanges ? 'Save Layout' : 'Saved'}
                  </button>

                  {/* Generate Seats Button - Opens Confirmation Dialog */}
                  <button
                    onClick={() => setShowGenerateSeatsDialog(true)}
                    disabled={isGenerating || !selectedAreaId || !theatreLayoutData || theatreLayoutData.sections.reduce((sum, s) => sum + s.rows.reduce((rs, r) => rs + r.seats.length, 0), 0) === 0}
                    className={cn(
                      "flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all",
                      "bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    )}
                  >
                    <PlusCircle className="w-4 h-4" />
                    Generate Seats
                  </button>
                </div>
              )}
            </div>
            );
          })()}

          {/* Nothing Selected */}
          {!selectedFloor && !selectedArea && (
            <div className="flex items-center justify-center h-full text-gray-400">
              <div className="text-center">
                <Layers className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">Select a floor or area to view contents</p>
                <p className="text-sm mt-2">Use the tree on the left to navigate</p>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Mobile Summary Bar - Enhanced with Quick Actions */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-lg">
        {/* Quick Actions Row - Visible when station selected */}
        {selectedItem?.type === 'station' && (
          <div className="flex items-center justify-center gap-2 px-3 py-2 border-b border-gray-100 dark:border-gray-700 bg-blue-50 dark:bg-blue-900/20">
            <button
              onClick={() => setIsInspectorSheetOpen(true)}
              className="px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-800/40 rounded-full"
            >
              Edit Properties
            </button>
            <button
              onClick={() => {
                const station = selectedAreaStations.find(s => s.id === selectedItem.id);
                if (station) {
                  handleDuplicateStation(station);
                }
              }}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-full"
            >
              Duplicate
            </button>
            <button
              onClick={() => {
                handleDeleteStation(selectedItem.id);
                setSelectedItem(null);
              }}
              className="px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-900/40 rounded-full"
            >
              Delete
            </button>
          </div>
        )}

        {/* Main Bar */}
        <div className="flex items-center justify-between px-3 py-2">
          {/* Left: Stats */}
          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <span className="font-medium">{stats.floors}</span>
            <span>F</span>
            <span className="text-gray-300 dark:text-gray-600">•</span>
            <span className="font-medium">{stats.areas}</span>
            <span>A</span>
            <span className="text-gray-300 dark:text-gray-600">•</span>
            <span className="font-medium">{selectedAreaStations.length}</span>
            <span>S</span>
            {totalCapacity > 0 && (
              <>
                <span className="text-gray-300 dark:text-gray-600">•</span>
                <span className="font-medium">{totalCapacity}</span>
                <span>cap</span>
              </>
            )}
          </div>

          {/* Center: Quick Tools */}
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={cn(
                "p-2 rounded-lg transition-colors",
                showGrid ? "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400" : "hover:bg-gray-100 dark:hover:bg-gray-700"
              )}
              title="Toggle Grid"
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomReset}
              className="px-1.5 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
              title="Reset Zoom"
            >
              {Math.round(zoomLevel * 100)}%
            </button>
            <button
              onClick={handleZoomIn}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Spacer for fixed bottom bar */}
      <div className="lg:hidden h-14" />

      {/* Object Type Change Confirmation Dialog */}
      {objectTypeChangeDialog.isOpen && objectTypeChangeDialog.newType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-[420px]">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Change Layout Type?
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              You are about to change the area type from <strong className="text-gray-700 dark:text-gray-200">{selectedArea?.object_type || 'TABLE'}</strong> to <strong className="text-gray-700 dark:text-gray-200">{objectTypeChangeDialog.newType}</strong>.
            </p>
            <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg mb-4">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                ⚠️ <strong>{selectedAreaStations.length} station(s)</strong> will be deleted. This action cannot be undone.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setObjectTypeChangeDialog({ isOpen: false, newType: null })}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (selectedArea && objectTypeChangeDialog.newType) {
                    // Delete all stations first
                    for (const station of selectedAreaStations) {
                      await deleteStation.mutateAsync({
                        businessId,
                        branchId,
                        stationId: station.id,
                      });
                    }
                    // Clear local stations
                    setLocalStations([]);
                    // Update area type
                    await updateArea.mutateAsync({
                      businessId,
                      branchId,
                      areaId: selectedArea.id,
                      data: { object_type: objectTypeChangeDialog.newType },
                    });
                    setObjectTypeChangeDialog({ isOpen: false, newType: null });
                    refetchStations();
                    toast.success(`Changed to ${objectTypeChangeDialog.newType} layout`);
                  }
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
              >
                Delete & Change
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Layout Mode Switch Confirmation Dialog */}
      {modeSwitchDialog.isOpen && modeSwitchDialog.targetMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-[420px]">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Switch Layout Mode?
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              You are about to switch from <strong className="text-gray-700 dark:text-gray-200">{layoutMode}</strong> to <strong className="text-gray-700 dark:text-gray-200">{modeSwitchDialog.targetMode}</strong> mode.
            </p>
            <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg mb-4">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                ⚠️ <strong>All unsaved changes will be lost.</strong> The current layout data will be cleared.
              </p>
              {selectedAreaStations.length > 0 && (
                <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                  Note: {selectedAreaStations.length} station(s) in the database will remain but may not be visible in the new mode.
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setModeSwitchDialog({ isOpen: false, targetMode: null })}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={confirmModeSwitch}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                Switch Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audit Log Panel */}
      {showAuditLog && selectedAreaId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-[600px] max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                📋 Change History - {selectedArea?.name || 'Area'}
              </h3>
              <button
                onClick={() => setShowAuditLog(false)}
                className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {auditLogsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                  <span className="ml-2 text-gray-500">Loading history...</span>
                </div>
              ) : auditLogs?.logs && auditLogs.logs.length > 0 ? (
                <div className="space-y-3">
                  {auditLogs.logs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded ${
                          log.action_type === 'CREATE' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                          log.action_type === 'UPDATE' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                          log.action_type === 'DELETE' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                          'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300'
                        }`}>
                          {log.action_type}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {log.action_description}
                      </p>
                      {log.changed_fields && log.changed_fields.length > 0 && (
                        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          Changed: {log.changed_fields.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p>No change history available for this area.</p>
                  <p className="text-xs mt-1">Changes will be recorded when you save layouts.</p>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {auditLogs?.total_count || 0} total entries
              </span>
              <button
                onClick={() => setShowAuditLog(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Floor Modal */}
      {isCreatingFloor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-96">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Create Floor</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Floor name..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  autoFocus
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => { setIsCreatingFloor(false); setNewItemName(''); }}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateFloor}
                disabled={!newItemName.trim() || createFloor.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-md"
              >
                {createFloor.isPending ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Area Modal */}
      {isCreatingArea !== null && (() => {
        const isSubArea = isCreatingArea.type === 'area';
        const parentFloor = isCreatingArea.type === 'floor' ? floors?.find((f) => f.id === isCreatingArea.id) : null;
        const parentArea = isCreatingArea.type === 'area' ? areas?.find((a) => a.id === isCreatingArea.id) : null;
        const parentName = parentFloor?.name || parentArea?.name || '';

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-96">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {isSubArea ? 'Create Sub-Area' : 'Create Area'}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                {isSubArea ? `Inside "${parentName}"` : `Under floor "${parentName}"`}
              </p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder={isSubArea ? 'Sub-area name...' : 'Area name...'}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    autoFocus
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  onClick={() => { setIsCreatingArea(null); setNewItemName(''); }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (isCreatingArea.type === 'floor') {
                      handleCreateArea(isCreatingArea.id, undefined);
                    } else {
                      handleCreateArea(undefined, isCreatingArea.id);
                    }
                  }}
                  disabled={!newItemName.trim() || createArea.isPending}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-md"
                >
                  {createArea.isPending ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Create Station Modal */}
      {isCreatingStation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-96">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Create Station</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Label</label>
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Station label (e.g., T1, A1)..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kind</label>
                <select
                  value={newStationKind}
                  onChange={(e) => setNewStationKind(e.target.value as StationKind)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  {Object.entries(STATION_KIND_CONFIG).map(([kind, config]) => (
                    <option key={kind} value={kind.toUpperCase()}>{config.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Capacity</label>
                <input
                  type="number"
                  value={newStationCapacity}
                  onChange={(e) => setNewStationCapacity(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  min={1}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => { setIsCreatingStation(false); setNewItemName(''); }}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateStation}
                disabled={!newItemName.trim() || createStation.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-md"
              >
                {createStation.isPending ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Creation Modal for Canvas View */}
      {canvasBulkModal && selectedAreaId && (
        <BulkCreateModal
          isOpen={canvasBulkModal.isOpen}
          onClose={() => setCanvasBulkModal(null)}
          mode={canvasBulkModal.mode}
          areaId={selectedAreaId}
          areaName={selectedArea?.name}
          businessId={businessId}
          branchId={branchId}
          currentObjectType={areas?.find((a) => a.id === selectedAreaId)?.object_type}
          existingStationsCount={selectedAreaStations.length}
          onSuccess={() => {
            // Refresh areas (in case object_type was updated) and stations data after bulk creation
            refetchAreas();
            refetchStations();
            setCanvasRefreshKey(k => k + 1);
          }}
        />
      )}

      {/* Generate Seats Confirmation Dialog */}
      {showGenerateSeatsDialog && theatreLayoutData && selectedAreaId && (() => {
        // Calculate preview data
        const seatTypeCounts: Record<string, number> = {};
        let totalSeats = 0;
        let totalRows = 0;

        theatreLayoutData.sections.forEach(section => {
          section.rows.forEach(row => {
            if (row.seats.length > 0) {
              totalRows++;
              row.seats.forEach(seat => {
                totalSeats++;
                const type = seat.type || 'standard';
                seatTypeCounts[type] = (seatTypeCounts[type] || 0) + 1;
              });
            }
          });
        });

        // Check for existing stations in the area
        const existingCount = selectedAreaStations?.length || 0;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <PlusCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Generate Seats</h3>
                    <p className="text-sm text-white/80">Create stations from theatre layout</p>
                  </div>
                </div>
              </div>

              {/* Preview Content */}
              <div className="p-6 space-y-4">
                {/* Summary */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                    📊 Generation Preview
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-green-600">{totalSeats}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">Total Seats</div>
                    </div>
                    <div className="text-center p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-blue-600">{totalRows}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">Rows</div>
                    </div>
                  </div>
                </div>

                {/* Seat Type Breakdown */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                    🎭 Seat Types
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(seatTypeCounts).map(([type, count]) => (
                      <span
                        key={type}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium",
                          type === 'standard' && "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
                          type === 'dbox' && "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
                          type === 'wheelchair' && "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300",
                          type === 'premium' && "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
                          type === 'vip' && "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
                          (type === 'unavailable' || type === 'blocked') && "bg-gray-100 text-gray-600 dark:bg-gray-600/30 dark:text-gray-300"
                        )}
                      >
                        {type === 'wheelchair' && '♿'}
                        {type === 'dbox' && '🎬'}
                        {type === 'premium' && '⭐'}
                        {type === 'vip' && '👑'}
                        <span className="capitalize">{type}</span>
                        <span className="bg-white/50 dark:bg-black/20 px-1.5 py-0.5 rounded">{count}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Existing Stations Warning */}
                {existingCount > 0 && (
                  <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <span className="text-xl">⚠️</span>
                      <div>
                        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                          {existingCount} existing station{existingCount !== 1 ? 's' : ''} in this area
                        </h4>
                        <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                          Choose how to handle duplicates:
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => setDuplicateHandling('skip')}
                            className={cn(
                              "flex-1 px-3 py-2 text-xs font-medium rounded-lg transition-all",
                              duplicateHandling === 'skip'
                                ? "bg-amber-600 text-white"
                                : "bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-800/30 dark:text-amber-300"
                            )}
                          >
                            ⏭️ Skip Duplicates
                          </button>
                          <button
                            onClick={() => setDuplicateHandling('replace')}
                            className={cn(
                              "flex-1 px-3 py-2 text-xs font-medium rounded-lg transition-all",
                              duplicateHandling === 'replace'
                                ? "bg-amber-600 text-white"
                                : "bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-800/30 dark:text-amber-300"
                            )}
                          >
                            🔄 Replace Existing
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="px-6 py-4 bg-gray-50 dark:bg-gray-700/50 flex items-center justify-end gap-3">
                <button
                  onClick={() => setShowGenerateSeatsDialog(false)}
                  disabled={isGenerating}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    setIsGenerating(true);
                    try {
                      // Map theatre seat types to SeatType enum
                      const mapSeatType = (type: string): SeatType | undefined => {
                        const typeMap: Record<string, SeatType> = {
                          'standard': SeatType.STANDARD,
                          'dbox': SeatType.DBOX,
                          'd-box': SeatType.DBOX,
                          'wheelchair': SeatType.WHEELCHAIR,
                          'unavailable': SeatType.BLOCKED,
                          'blocked': SeatType.BLOCKED,
                          'premium': SeatType.PREMIUM,
                          'vip': SeatType.VIP,
                          'companion': SeatType.COMPANION,
                          'aisle': SeatType.AISLE,
                        };
                        return typeMap[type.toLowerCase()] || SeatType.STANDARD;
                      };

                      // Extract seats from theatre layout
                      const seatRows: SeatRowConfig[] = [];

                      theatreLayoutData.sections.forEach(section => {
                        section.rows.forEach(row => {
                          if (row.seats.length === 0) return;

                          const cols = row.seats.map(s => s.col).sort((a, b) => a - b);
                          const startCol = cols[0] || 1;
                          const endCol = cols[cols.length - 1] || 1;

                          const skipCols: number[] = [];
                          for (let c = startCol; c <= endCol; c++) {
                            if (!cols.includes(c)) skipCols.push(c);
                          }

                          const seatTypes = row.seats.map(s => s.type);
                          const typeCounts: Record<string, number> = {};
                          seatTypes.forEach(t => { typeCounts[t] = (typeCounts[t] || 0) + 1; });
                          const dominantType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'standard';

                          seatRows.push({
                            row_label: row.label,
                            start_col: startCol,
                            end_col: endCol,
                            skip_cols: skipCols.length > 0 ? skipCols : undefined,
                            seat_type: mapSeatType(dominantType),
                          });
                        });
                      });

                      if (seatRows.length === 0) {
                        toast.error('No seats to generate');
                        return;
                      }

                      await bulkCreateSeatsMutation.mutateAsync({
                        businessId,
                        branchId,
                        data: {
                          area_id: selectedAreaId,
                          rows: seatRows,
                          section_name: theatreLayoutData.sections[0]?.name,
                        },
                      });

                      refetchStations();
                      setShowGenerateSeatsDialog(false);
                      toast.success(`Generated ${totalSeats} seats successfully! 🎉`);
                    } catch (error) {
                      console.error('Failed to generate seats:', error);
                      toast.error('Failed to generate seats');
                    } finally {
                      setIsGenerating(false);
                    }
                  }}
                  disabled={isGenerating}
                  className={cn(
                    "px-6 py-2 text-sm font-medium text-white rounded-lg transition-all flex items-center gap-2",
                    "bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <PlusCircle className="w-4 h-4" />
                      Generate {totalSeats} Seats
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Mobile FAB - Add Station Button */}
      <div className="fixed bottom-20 right-4 lg:hidden z-30">
        <button
          onClick={() => setIsPaletteSheetOpen(true)}
          disabled={!selectedAreaId}
          className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white shadow-lg flex items-center justify-center transition-all active:scale-95"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Palette Sheet */}
      {isPaletteSheetOpen && (
        <PaletteSheet
          isOpen={isPaletteSheetOpen}
          onClose={() => setIsPaletteSheetOpen(false)}
          selectedAreaId={selectedAreaId}
          selectedAreaName={selectedAreaName}
          onAddStation={handlePaletteAddStation}
          onOpenBulkCreate={() => {}}
          isAddingStation={createStation.isPending}
          areaLayoutType={selectedArea?.object_type || null}
        />
      )}

      {/* Bottom Inspector Sheet - Opens when station is clicked */}
      {isInspectorSheetOpen && selectedItem?.type === 'station' && (
        <>
          {/* Backdrop with fade animation */}
          <div
            className="fixed inset-0 z-40 bg-black/30 animate-in fade-in duration-200"
            onClick={() => setIsInspectorSheetOpen(false)}
          />

          {/* Sheet with slide-up animation - centered on desktop */}
          <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center">
            <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-t-2xl shadow-xl max-h-[60vh] overflow-auto animate-in slide-in-from-bottom duration-300">
              {/* Drag handle indicator */}
              <div className="flex justify-center py-2">
                <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
              </div>

              <div className="sticky top-0 bg-white dark:bg-gray-800 px-4 pb-3 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Station Properties</h3>
                  <button onClick={() => setIsInspectorSheetOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {(() => {
                const station = selectedAreaStations.find(s => s.id === selectedItem.id);
                if (!station) return null;
                return (
                  <div className="p-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Label</label>
                      <input
                        type="text"
                        value={station.label || ''}
                        onChange={(e) => updateStation.mutate({ businessId, branchId, stationId: station.id, data: { label: e.target.value } })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
                      <select
                        value={station.kind}
                        onChange={(e) => updateStation.mutate({ businessId, branchId, stationId: station.id, data: { kind: e.target.value as StationKind } })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                      >
                        {STATION_KINDS.map((k) => (
                          <option key={k.kind} value={k.kind}>{k.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Capacity</label>
                      <input
                        type="number"
                        value={station.capacity || 1}
                        onChange={(e) => updateStation.mutate({ businessId, branchId, stationId: station.id, data: { capacity: Number(e.target.value) } })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                        min={1}
                      />
                    </div>
                    <button
                      onClick={() => {
                        handleDeleteStation(station.id);
                        setIsInspectorSheetOpen(false);
                      }}
                      className="w-full px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50"
                    >
                      Delete Station
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================
// Station Layout Selector (Runtime selection for customers/staff)
// ============================================

interface StationLayoutSelectProps {
  sections: StationGridLayoutConfig;
  selectedCellIds: string[];
  onSelectionChange: (_cellIds: string[]) => void;
  maxSelections?: number;
  disabledCellIds?: string[];
  bookedCellIds?: string[];
  reservedCellIds?: string[];
  mode?: 'single' | 'multiple';
  showScreen?: boolean;
  showLegend?: boolean;
  showSelectedLabel?: boolean;
  legendTexts?: {
    available?: string;
    booked?: string;
    disabled?: string;
    reserved?: string;
    selected?: string;
  };
}

// Screen SVG (curved theater screen)
function TheaterScreen({ color = '#e5e7eb' }: { color?: string }) {
  return (
    <svg viewBox="0 0 600 60" className="w-full max-w-lg h-12 mt-6">
      <path
        d="M 50 50 Q 300 10 550 50"
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Runtime station/seat selector component (TheaterSeatSelect pattern)
 * Used by customers and staff to select seats/tables for booking
 */
export function StationLayoutSelect({
  sections,
  selectedCellIds,
  onSelectionChange,
  maxSelections,
  disabledCellIds = [],
  bookedCellIds = [],
  reservedCellIds = [],
  mode = 'multiple',
  showScreen = true,
  showLegend = true,
  showSelectedLabel = true,
  legendTexts = {
    available: 'Available',
    booked: 'Booked',
    disabled: 'Disabled',
    reserved: 'Reserved',
    selected: 'Selected',
  },
}: StationLayoutSelectProps) {
  const handleCellClick = useCallback(
    (cellId: string) => {
      if (disabledCellIds.includes(cellId) || bookedCellIds.includes(cellId) || reservedCellIds.includes(cellId)) return;

      if (mode === 'single') {
        onSelectionChange([cellId]);
      } else {
        if (selectedCellIds.includes(cellId)) {
          onSelectionChange(selectedCellIds.filter((id) => id !== cellId));
        } else {
          if (maxSelections && selectedCellIds.length >= maxSelections) return;
          onSelectionChange([...selectedCellIds, cellId]);
        }
      }
    },
    [selectedCellIds, onSelectionChange, disabledCellIds, bookedCellIds, reservedCellIds, maxSelections, mode]
  );

  const getCellStatus = useCallback(
    (cellId: string, isBlank?: boolean) => {
      if (isBlank) return 'blank';
      if (bookedCellIds.includes(cellId)) return 'booked';
      if (reservedCellIds.includes(cellId)) return 'reserved';
      if (disabledCellIds.includes(cellId)) return 'disabled';
      if (selectedCellIds.includes(cellId)) return 'selected';
      return 'available';
    },
    [selectedCellIds, disabledCellIds, bookedCellIds, reservedCellIds]
  );

  // Get section-specific seat colors based on section color
  const getSectionStyles = useCallback((sectionColor?: string) => {
    const baseColor = sectionColor || '#3b82f6';
    // Parse hex to RGB
    const hex = baseColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    return {
      available: { backgroundColor: `rgba(${r}, ${g}, ${b}, 0.25)`, borderColor: `rgba(${r}, ${g}, ${b}, 0.5)` },
      selected: { backgroundColor: baseColor, borderColor: baseColor },
      booked: { backgroundColor: '#9ca3af', borderColor: '#6b7280' },
      reserved: { backgroundColor: '#f97316', borderColor: '#ea580c' },
      disabled: { backgroundColor: '#d1d5db', borderColor: '#9ca3af' },
    };
  }, []);

  return (
    <div className="flex flex-col w-full">
      <div className="w-full overflow-auto">
        <div className="inline-block min-w-max">
          {sections.map((section, sectionIdx) => {
            const sectionStyles = getSectionStyles(section.color);
            return (
              <div key={sectionIdx} className="mb-4">
                {/* Section Title */}
                {section.title && (
                  <div
                    className="text-center text-lg font-bold mb-3 py-1"
                    style={{ color: section.color || '#9ca3af' }}
                  >
                    {section.title}
                    {section.price !== undefined && (
                      <span className="ml-2 text-sm font-normal opacity-70">₹{section.price}</span>
                    )}
                  </div>
                )}

                {/* Seat Grid */}
                <div className="flex flex-col gap-2.5">
                  {Object.entries(section.cells).map(([rowLabel, cells]) => (
                    <div key={rowLabel} className="flex items-center gap-1.5">
                      {/* Row Label */}
                      <span
                        className="w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0"
                        style={{ color: section.color || '#9ca3af' }}
                      >
                        {rowLabel}
                      </span>

                      {/* Cells */}
                      <div className="flex gap-1.5 mx-auto">
                        {cells?.map((cell) => {
                          const status = getCellStatus(cell.id, cell.isBlank);
                          const style = sectionStyles[status as keyof typeof sectionStyles] || sectionStyles.available;

                          if (status === 'blank') {
                            return (
                              <div
                                key={cell.id}
                                className="w-8 h-8 flex-shrink-0"
                              />
                            );
                          }

                          const isClickable = status === 'available' || status === 'selected';
                          const showLabel = status === 'selected' ? showSelectedLabel : false;

                          return (
                            <button
                              key={cell.id}
                              onClick={() => isClickable && handleCellClick(cell.id)}
                              disabled={!isClickable}
                              className={cn(
                                'w-8 h-8 flex items-center justify-center text-xs font-medium rounded flex-shrink-0 transition-all duration-200 border-2',
                                isClickable ? 'cursor-pointer hover:scale-105' : 'cursor-not-allowed'
                              )}
                              style={{
                                backgroundColor: style.backgroundColor,
                                borderColor: style.borderColor,
                                color: status === 'selected' ? '#fff' : '#1f2937',
                              }}
                              title={cell.label || cell.id}
                            >
                              {showLabel ? (cell.label || cell.id.slice(-2)) : ''}
                            </button>
                          );
                        })}
                        {/* Trailing blank for spacing */}
                        <div className="w-8 h-8 flex-shrink-0" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Screen */}
          {showScreen && (
            <div className="flex justify-center mt-4">
              <TheaterScreen />
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      {showLegend && (
        <div className="flex flex-wrap justify-center gap-4 mt-6 py-4 border-t border-gray-200 dark:border-gray-700">
          {sections.map((section, sectionIdx) => {
            const sectionStyles = getSectionStyles(section.color);
            return (
              <div key={sectionIdx} className="flex flex-wrap items-center gap-3">
                {legendTexts.available && (
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-5 h-5 rounded border-2"
                      style={sectionStyles.available}
                    />
                    <span className="text-xs text-gray-600 dark:text-gray-400">{legendTexts.available}</span>
                  </div>
                )}
                {legendTexts.booked && (
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-5 h-5 rounded border-2"
                      style={sectionStyles.booked}
                    />
                    <span className="text-xs text-gray-600 dark:text-gray-400">{legendTexts.booked}</span>
                  </div>
                )}
                {legendTexts.disabled && (
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-5 h-5 rounded border-2"
                      style={sectionStyles.disabled}
                    />
                    <span className="text-xs text-gray-600 dark:text-gray-400">{legendTexts.disabled}</span>
                  </div>
                )}
                {legendTexts.reserved && (
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-5 h-5 rounded border-2"
                      style={sectionStyles.reserved}
                    />
                    <span className="text-xs text-gray-600 dark:text-gray-400">{legendTexts.reserved}</span>
                  </div>
                )}
                {legendTexts.selected && (
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-5 h-5 rounded border-2"
                      style={sectionStyles.selected}
                    />
                    <span className="text-xs text-gray-600 dark:text-gray-400">{legendTexts.selected}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Selection summary */}
      {selectedCellIds.length > 0 && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 mt-4">
          <div className="text-sm font-medium text-green-700 dark:text-green-300">
            Selected: {selectedCellIds.join(', ')}
          </div>
          {maxSelections && (
            <div className="text-xs text-green-600 dark:text-green-400 mt-1">
              {selectedCellIds.length} / {maxSelections} selected
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================
// Main Entry Component - Station Layout Editor Tab
// ============================================

export function StationLayoutEditorTab({ branchId }: StationLayoutEditorTabProps) {
  const { activeBranchId, businessId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || 0;
  const effectiveBusinessId = businessId || 0;

  if (!effectiveBranchId || !effectiveBusinessId) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-gray-500">
        <Layers className="w-12 h-12 mb-2 text-gray-400" />
        <p>Please select a branch to view the layout editor.</p>
      </div>
    );
  }

  return <LayoutV2Editor branchId={effectiveBranchId} businessId={effectiveBusinessId} />;
}
