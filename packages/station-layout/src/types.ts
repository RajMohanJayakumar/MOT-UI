/**
 * @mot/station-layout - Types
 * Station-specific types for the layout adapter
 */

import type { CanvasObject } from '@mot/canvas';
import type { Station, StationKind, SeatType, StationArea } from '@mot/types';

/**
 * Station canvas object - extends CanvasObject with station-specific metadata
 */
export interface StationCanvasObject extends CanvasObject {
  metadata: {
    stationId?: number;
    stationKind: StationKind;
    seatType?: SeatType;
    capacity?: number;
    areaId?: number;
    rowLabel?: string;
    colNumber?: number;
    sectionName?: string;
    sectionColor?: string;
    priceModifier?: number;
    isBookable?: boolean;
    logicalKey?: string;
  };
}

/**
 * Station layout editor mode
 */
export type StationLayoutMode = 'edit' | 'view' | 'select';

/**
 * Station layout editor props
 */
export interface StationLayoutEditorProps {
  /** Branch ID for the layout */
  branchId: number;
  /** Optional area ID to filter stations */
  areaId?: number;
  /** Initial stations to display */
  stations?: Station[];
  /** Areas for the branch */
  areas?: StationArea[];
  /** Editor mode */
  mode?: StationLayoutMode;
  /** Canvas width */
  width?: number;
  /** Canvas height */
  height?: number;
  /** Callback when stations change */
  onStationsChange?: (stations: Station[]) => void;
  /** Callback when a station is created */
  onStationCreate?: (station: Partial<Station>) => Promise<Station>;
  /** Callback when a station is updated */
  onStationUpdate?: (id: number, updates: Partial<Station>) => Promise<Station>;
  /** Callback when a station is deleted */
  onStationDelete?: (id: number) => Promise<void>;
  /** Callback when selection changes */
  onSelectionChange?: (stationIds: number[]) => void;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Station layout viewer props (read-only)
 */
export interface StationLayoutViewerProps {
  /** Stations to display */
  stations: Station[];
  /** Areas for context */
  areas?: StationArea[];
  /** Canvas width */
  width?: number;
  /** Canvas height */
  height?: number;
  /** Callback when a station is clicked */
  onStationClick?: (station: Station) => void;
  /** Selected station IDs */
  selectedStationIds?: number[];
  /** Additional CSS classes */
  className?: string;
}

/**
 * Quick add button configuration
 */
export interface QuickAddButton {
  kind: StationKind;
  label: string;
  icon: string;
  defaultCapacity?: number;
}

/**
 * Default quick add buttons
 */
export const DEFAULT_QUICK_ADD_BUTTONS: QuickAddButton[] = [
  { kind: 'seat' as StationKind, label: 'Seat', icon: '🪑', defaultCapacity: 1 },
  { kind: 'chair' as StationKind, label: 'Chair', icon: '🪑', defaultCapacity: 1 },
  { kind: 'table' as StationKind, label: 'Table', icon: '🍽️', defaultCapacity: 4 },
  { kind: 'counter' as StationKind, label: 'Counter', icon: '🍺', defaultCapacity: 1 },
  { kind: 'room' as StationKind, label: 'Room', icon: '🚪', defaultCapacity: 10 },
  { kind: 'generic' as StationKind, label: 'Generic', icon: '📦', defaultCapacity: 1 },
];

