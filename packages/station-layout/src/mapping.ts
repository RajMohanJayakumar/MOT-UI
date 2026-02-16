/**
 * @mot/station-layout - Mapping Utilities
 * Functions to convert between Station and CanvasObject
 */

import type { CanvasObject, CanvasObjectType, CanvasObjectShape } from '@mot/canvas';
import { OBJECT_TYPE_DEFAULTS, generateObjectId } from '@mot/canvas';
import type { Station } from '@mot/types';
import { StationKind, StationShape } from '@mot/types';
import type { StationCanvasObject } from './types';

/**
 * Map StationKind to CanvasObjectType
 */
export function stationKindToCanvasType(kind: StationKind): CanvasObjectType {
  const mapping: Record<StationKind, CanvasObjectType> = {
    [StationKind.SEAT]: 'SEAT',
    [StationKind.CHAIR]: 'SEAT',
    [StationKind.TABLE]: 'TABLE',
    [StationKind.COUNTER]: 'COUNTER',
    [StationKind.ROOM]: 'ROOM',
    [StationKind.SCREEN]: 'ROOM',
    [StationKind.BAY]: 'GENERIC',
    [StationKind.GENERIC]: 'GENERIC',
  };
  return mapping[kind] || 'GENERIC';
}

/**
 * Map CanvasObjectType to StationKind
 */
export function canvasTypeToStationKind(type: CanvasObjectType): StationKind {
  const mapping: Record<CanvasObjectType, StationKind> = {
    SEAT: StationKind.SEAT,
    TABLE: StationKind.TABLE,
    COUNTER: StationKind.COUNTER,
    ROOM: StationKind.ROOM,
    ZONE: StationKind.GENERIC,
    GENERIC: StationKind.GENERIC,
    TEXT: StationKind.GENERIC,
    IMAGE: StationKind.GENERIC,
  };
  return mapping[type] || StationKind.GENERIC;
}

/**
 * Map StationShape to CanvasObjectShape
 */
export function stationShapeToCanvasShape(shape?: StationShape): CanvasObjectShape {
  if (!shape) return 'RECTANGLE';
  const mapping: Record<StationShape, CanvasObjectShape> = {
    [StationShape.RECTANGLE]: 'RECTANGLE',
    [StationShape.CIRCLE]: 'CIRCLE',
    [StationShape.SQUARE]: 'RECTANGLE',
    [StationShape.OVAL]: 'ELLIPSE',
  };
  return mapping[shape] || 'RECTANGLE';
}

/**
 * Map CanvasObjectShape to StationShape
 */
export function canvasShapeToStationShape(shape: CanvasObjectShape): StationShape {
  const mapping: Record<CanvasObjectShape, StationShape> = {
    RECTANGLE: StationShape.RECTANGLE,
    CIRCLE: StationShape.CIRCLE,
    ELLIPSE: StationShape.OVAL,
    POLYGON: StationShape.RECTANGLE,
  };
  return mapping[shape] || StationShape.RECTANGLE;
}

/**
 * Convert a Station to a CanvasObject
 */
export function stationToCanvasObject(station: Station): StationCanvasObject {
  const canvasType = stationKindToCanvasType(station.kind);
  const defaults = OBJECT_TYPE_DEFAULTS[canvasType];

  // Use stored position or calculate from grid position
  const x = (station as any).pos_x ?? (station.col_number ? station.col_number * 60 : 100);
  const y = (station as any).pos_y ?? (station.row_label ? (station.row_label.charCodeAt(0) - 65) * 60 : 100);
  const width = (station as any).width ?? defaults.width;
  const height = (station as any).height ?? defaults.height;

  return {
    id: `station_${station.id}`,
    type: canvasType,
    x,
    y,
    width,
    height,
    rotation: (station as any).rotation ?? 0,
    shape: stationShapeToCanvasShape((station as any).shape),
    fill: station.section_color || defaults.fill,
    stroke: defaults.stroke,
    strokeWidth: defaults.strokeWidth,
    opacity: station.is_active !== false ? 1 : 0.5,
    zIndex: station.sort_order ?? 0,
    locked: false,
    hidden: false,
    label: station.label,
    metadata: {
      stationId: station.id,
      stationKind: station.kind,
      seatType: station.seat_type,
      capacity: station.capacity,
      areaId: station.area_id,
      rowLabel: station.row_label,
      colNumber: station.col_number,
      sectionName: station.section_name,
      sectionColor: station.section_color,
      priceModifier: station.price_modifier,
      isBookable: station.is_bookable,
      logicalKey: station.logical_key,
    },
  };
}

/**
 * Convert a CanvasObject to Station update data
 */
export function canvasObjectToStationUpdate(obj: StationCanvasObject): Partial<Station> {
  return {
    label: obj.label,
    kind: obj.metadata.stationKind,
    capacity: obj.metadata.capacity,
    area_id: obj.metadata.areaId,
    row_label: obj.metadata.rowLabel,
    col_number: obj.metadata.colNumber,
    section_name: obj.metadata.sectionName,
    section_color: obj.metadata.sectionColor,
    seat_type: obj.metadata.seatType,
    price_modifier: obj.metadata.priceModifier,
    is_bookable: obj.metadata.isBookable,
    logical_key: obj.metadata.logicalKey,
    sort_order: obj.zIndex,
    is_active: obj.opacity > 0.5,
  };
}

/**
 * Create a new station canvas object for a given kind
 */
export function createStationCanvasObject(
  kind: StationKind,
  x: number,
  y: number,
  label: string,
  areaId?: number,
  capacity?: number
): StationCanvasObject {
  const canvasType = stationKindToCanvasType(kind);
  const defaults = OBJECT_TYPE_DEFAULTS[canvasType];

  return {
    id: generateObjectId(),
    type: canvasType,
    x,
    y,
    width: defaults.width,
    height: defaults.height,
    rotation: 0,
    shape: defaults.shape,
    fill: defaults.fill,
    stroke: defaults.stroke,
    strokeWidth: defaults.strokeWidth,
    opacity: 1,
    zIndex: 0,
    locked: false,
    hidden: false,
    label,
    metadata: {
      stationKind: kind,
      capacity: capacity ?? 1,
      areaId,
      isBookable: true,
    },
  };
}

/**
 * Convert multiple stations to canvas objects
 */
export function stationsToCanvasObjects(stations: Station[]): StationCanvasObject[] {
  return stations.map(stationToCanvasObject);
}

/**
 * Extract station IDs from canvas object IDs
 */
export function extractStationIds(canvasObjectIds: string[]): number[] {
  return canvasObjectIds
    .filter(id => id.startsWith('station_'))
    .map(id => parseInt(id.replace('station_', ''), 10))
    .filter(id => !isNaN(id));
}

