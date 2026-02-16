'use client';

/**
 * @mot/station-layout - StationLayoutViewer Component
 * Read-only station layout viewer for customer-facing displays
 */

import { useCallback, useMemo } from 'react';
import { clsx } from 'clsx';
import { CanvasEditor, type CanvasObject } from '@mot/canvas';
import type { Station } from '@mot/types';
import type { StationLayoutViewerProps } from './types';
import { stationsToCanvasObjects, extractStationIds } from './mapping';

export function StationLayoutViewer({
  stations,
  areas = [],
  width = 800,
  height = 600,
  onStationClick,
  selectedStationIds = [],
  className,
}: StationLayoutViewerProps) {
  // Convert stations to canvas objects
  const canvasObjects = useMemo(
    () => stationsToCanvasObjects(stations),
    [stations]
  );

  // Handle selection change
  const handleSelectionChange = useCallback(
    (selectedObjects: CanvasObject[]) => {
      if (!onStationClick) return;

      const stationIds = extractStationIds(selectedObjects.map(o => o.id));
      if (stationIds.length > 0) {
        const station = stations.find(s => s.id === stationIds[0]);
        if (station) {
          onStationClick(station);
        }
      }
    },
    [onStationClick, stations]
  );

  return (
    <div className={clsx('relative', className)}>
      <CanvasEditor
        initialObjects={canvasObjects}
        width={width}
        height={height}
        onSelectionChange={handleSelectionChange}
        readOnly
        showToolbar={false}
        className="rounded-lg overflow-hidden"
      />

      {/* Legend */}
      {areas.length > 0 && (
        <div className="absolute bottom-4 left-4 bg-white/90 dark:bg-gray-900/90 rounded-lg p-3 shadow-lg">
          <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Areas</h4>
          <div className="space-y-1">
            {areas.map(area => (
              <div key={area.id} className="flex items-center gap-2 text-xs">
                <div
                  className="w-3 h-3 rounded"
                  style={{ backgroundColor: area.color || '#6b7280' }}
                />
                <span className="text-gray-600 dark:text-gray-400">{area.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Station count */}
      <div className="absolute top-4 right-4 bg-white/90 dark:bg-gray-900/90 rounded-lg px-3 py-2 shadow-lg">
        <span className="text-xs text-gray-600 dark:text-gray-400">
          {stations.length} stations
        </span>
      </div>
    </div>
  );
}

export default StationLayoutViewer;

