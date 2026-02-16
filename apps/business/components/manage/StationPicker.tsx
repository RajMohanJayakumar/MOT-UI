'use client';

import { useState, useMemo, useCallback } from 'react';
import { useAuth } from '@mot/auth';
import { useStations, useStationAreas, useStationStatuses, useLayoutsV2, useLayoutV2 } from '../../hooks/useStations';
import type { Station, StationStatus } from '@mot/types';
import { MapPin, Users, Loader2, Zap, Hand, X, Check, Grid3X3, List } from 'lucide-react';
import { cn, StationLayoutSelect } from '@mot/ui';

export interface StationPickerValue {
  stationId?: number;
  cellId?: string; // For layout-based selection
  assignmentMode: 'unassigned' | 'user_chosen' | 'auto_assigned';
}

interface StationPickerProps {
  value: StationPickerValue;
  onChange: (_value: StationPickerValue) => void;
  branchId?: number;
  stationKind?: string;
  disabled?: boolean;
  className?: string;
  showLayoutView?: boolean; // Enable visual layout picker
}

export function StationPicker({
  value,
  onChange,
  branchId,
  stationKind,
  disabled = false,
  className,
  showLayoutView = false,
}: StationPickerProps) {
  const { businessId, activeBranchId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || 0;

  const [showPicker, setShowPicker] = useState(false);
  const [filterAreaId, setFilterAreaId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'layout'>('grid');
  const [selectedLayoutId, setSelectedLayoutId] = useState<number | null>(null);
  const [selectedCellIds, setSelectedCellIds] = useState<string[]>([]);

  // Queries
  const { data: stationsData, isLoading: stationsLoading } = useStations(
    businessId || 0,
    effectiveBranchId,
    undefined,
    { enabled: !!businessId && !!effectiveBranchId }
  );
  const { data: areasData } = useStationAreas(
    businessId || 0,
    effectiveBranchId,
    { enabled: !!businessId && !!effectiveBranchId }
  );
  const { data: statusesData } = useStationStatuses(businessId || 0, { enabled: !!businessId });

  // Layout queries
  const { data: layoutsData } = useLayoutsV2(effectiveBranchId, showLayoutView && !!effectiveBranchId);
  const { data: selectedLayoutData } = useLayoutV2(selectedLayoutId || 0, !!selectedLayoutId);

  const stations = Array.isArray(stationsData) ? stationsData : [];
  const areas = Array.isArray(areasData) ? areasData : [];
  const statuses = Array.isArray(statusesData) ? statusesData : [];
  const layouts = Array.isArray(layoutsData) ? layoutsData : [];

  // Convert layout rows to StationGridLayoutConfig format
  const layoutSections = useMemo(() => {
    if (!selectedLayoutData?.rows) return [];
    // Group rows by section_index
    const sectionMap = new Map<number, { title?: string; rows: typeof selectedLayoutData.rows }>();
    for (const row of selectedLayoutData.rows) {
      const sectionIdx = row.section_index ?? 0;
      if (!sectionMap.has(sectionIdx)) {
        sectionMap.set(sectionIdx, { title: row.section_title, rows: [] });
      }
      sectionMap.get(sectionIdx)!.rows.push(row);
    }
    // Convert to StationSection[]
    return Array.from(sectionMap.entries()).map(([, { title, rows }]) => {
      const cells: Record<string, { id: string; label?: string; isBlank?: boolean; kind: 'seat' | 'table' | 'counter' | 'serviceArea'; capacity?: number }[]> = {};
      for (const row of rows) {
        const rowCells = [];
        for (let i = 0; i < row.seat_count; i++) {
          const isSkipped = row.skip_columns?.includes(i);
          rowCells.push({
            id: `${row.row_label}${i + 1}`,
            label: isSkipped ? undefined : `${row.row_label}${i + 1}`,
            isBlank: isSkipped,
            kind: 'seat' as const,
            capacity: 1,
          });
        }
        cells[row.row_label] = rowCells;
      }
      return { title, cells, color: '#eab308' }; // Default yellow color
    });
  }, [selectedLayoutData]);

  // Get booked cells based on station status (occupied stations)
  const bookedCellIds = useMemo(() => {
    return stations
      .filter(s => {
        const status = statuses.find(st => st.id === s.status_id);
        return status && !status.is_available;
      })
      .map(s => s.label);
  }, [stations, statuses]);

  // Filter stations by kind and availability
  const availableStations = useMemo(() => {
    return stations.filter((station) => {
      if (stationKind && station.kind !== stationKind) return false;
      if (filterAreaId && station.area_id !== filterAreaId) return false;
      // Only show available stations - use is_available flag from status
      const status = statuses.find((s) => s.id === station.status_id);
      return status?.is_available === true;
    });
  }, [stations, stationKind, filterAreaId, statuses]);

  const selectedStation = stations.find((s) => s.id === value.stationId);

  const getStatusColor = (status?: StationStatus) => {
    if (!status) return 'bg-gray-100 text-gray-600';
    const colorMap: Record<string, string> = {
      available: 'bg-green-100 text-green-700',
      occupied: 'bg-blue-100 text-blue-700',
      reserved: 'bg-amber-100 text-amber-700',
    };
    return colorMap[status.name.toLowerCase()] || 'bg-gray-100 text-gray-600';
  };

  // Handle layout cell selection
  const handleLayoutSelectionChange = useCallback((cellIds: string[]) => {
    setSelectedCellIds(cellIds);
    if (cellIds.length === 1) {
      // Find station by label
      const station = stations.find(s => s.label === cellIds[0]);
      if (station) {
        onChange({ stationId: station.id, cellId: cellIds[0], assignmentMode: 'user_chosen' });
      } else {
        // No station found, just store the cell ID
        onChange({ stationId: undefined, cellId: cellIds[0], assignmentMode: 'user_chosen' });
      }
    } else if (cellIds.length === 0) {
      onChange({ stationId: undefined, cellId: undefined, assignmentMode: 'user_chosen' });
    }
  }, [stations, onChange]);

  const getAreaName = (areaId?: number) => {
    if (!areaId) return 'Unassigned';
    const area = areas.find((a) => a.id === areaId);
    return area?.name || 'Unknown';
  };

  const handleModeChange = (mode: 'unassigned' | 'user_chosen' | 'auto_assigned') => {
    if (mode === 'auto_assigned') {
      onChange({ stationId: undefined, assignmentMode: 'auto_assigned' });
      setShowPicker(false);
    } else if (mode === 'user_chosen') {
      setShowPicker(true);
      onChange({ ...value, assignmentMode: 'user_chosen' });
    } else {
      onChange({ stationId: undefined, assignmentMode: 'unassigned' });
      setShowPicker(false);
    }
  };

  const handleStationSelect = (station: Station) => {
    onChange({ stationId: station.id, assignmentMode: 'user_chosen' });
    setShowPicker(false);
  };

  const handleClear = () => {
    onChange({ stationId: undefined, assignmentMode: 'unassigned' });
    setShowPicker(false);
  };

  if (!businessId || !effectiveBranchId) {
    return (
      <div className={cn('text-sm text-gray-500', className)}>
        Select a branch to assign stations
      </div>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>
      {/* Mode Selection */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleModeChange('unassigned')}
          disabled={disabled}
          className={cn(
            'flex items-center gap-2 px-3 py-2 text-sm rounded-lg border transition-colors',
            value.assignmentMode === 'unassigned'
              ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
              : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <X className="w-4 h-4" />
          None
        </button>
        <button
          type="button"
          onClick={() => handleModeChange('auto_assigned')}
          disabled={disabled}
          className={cn(
            'flex items-center gap-2 px-3 py-2 text-sm rounded-lg border transition-colors',
            value.assignmentMode === 'auto_assigned'
              ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
              : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <Zap className="w-4 h-4" />
          Auto
        </button>
        <button
          type="button"
          onClick={() => handleModeChange('user_chosen')}
          disabled={disabled}
          className={cn(
            'flex items-center gap-2 px-3 py-2 text-sm rounded-lg border transition-colors',
            value.assignmentMode === 'user_chosen'
              ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
              : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <Hand className="w-4 h-4" />
          Choose
        </button>
      </div>

      {/* Selected Station Display */}
      {value.assignmentMode === 'auto_assigned' && (
        <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
          <Zap className="w-4 h-4 text-amber-600" />
          <span className="text-sm text-amber-700 dark:text-amber-400">
            Station will be auto-assigned when order is created
          </span>
        </div>
      )}

      {value.assignmentMode === 'user_chosen' && selectedStation && (
        <div className="flex items-center justify-between px-3 py-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
          <div className="flex items-center gap-3">
            <div className="font-medium text-green-700 dark:text-green-400">{selectedStation.label}</div>
            <div className="flex items-center gap-1 text-xs text-green-600 dark:text-green-500">
              <MapPin className="w-3 h-3" />
              {getAreaName(selectedStation.area_id)}
            </div>
            {selectedStation.capacity && (
              <div className="flex items-center gap-1 text-xs text-green-600 dark:text-green-500">
                <Users className="w-3 h-3" />
                {selectedStation.capacity}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="p-1 text-green-600 hover:text-green-800 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Station Picker Grid */}
      {showPicker && (
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
          {/* View Mode Toggle & Filters */}
          <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2">
              {/* Area Filter */}
              {areas.length > 0 && viewMode === 'grid' && (
                <>
                  <span className="text-xs text-gray-500">Area:</span>
                  <select
                    value={filterAreaId || ''}
                    onChange={(e) => setFilterAreaId(e.target.value ? Number(e.target.value) : null)}
                    className="px-2 py-1 text-xs border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                  >
                    <option value="">All Areas</option>
                    {areas.map((area) => (
                      <option key={area.id} value={area.id}>{area.name}</option>
                    ))}
                  </select>
                </>
              )}

              {/* Layout Selector (when in layout mode) */}
              {showLayoutView && viewMode === 'layout' && layouts.length > 0 && (
                <>
                  <span className="text-xs text-gray-500">Layout:</span>
                  <select
                    value={selectedLayoutId || ''}
                    onChange={(e) => setSelectedLayoutId(e.target.value ? Number(e.target.value) : null)}
                    className="px-2 py-1 text-xs border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                  >
                    <option value="">Select Layout</option>
                    {layouts.map((layout) => (
                      <option key={layout.id} value={layout.id}>{layout.name}</option>
                    ))}
                  </select>
                </>
              )}
            </div>

            {/* View Mode Toggle */}
            {showLayoutView && layouts.length > 0 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    'p-1.5 rounded',
                    viewMode === 'grid' ? 'bg-primary-100 text-primary-700' : 'text-gray-500 hover:bg-gray-100'
                  )}
                  title="Grid View"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('layout')}
                  className={cn(
                    'p-1.5 rounded',
                    viewMode === 'layout' ? 'bg-primary-100 text-primary-700' : 'text-gray-500 hover:bg-gray-100'
                  )}
                  title="Layout View"
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Stations Grid View */}
          {viewMode === 'grid' && (
            <div className="p-2 max-h-60 overflow-y-auto">
              {stationsLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                </div>
              ) : availableStations.length === 0 ? (
                <div className="text-center py-4 text-sm text-gray-500">
                  No available stations
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {availableStations.map((station) => {
                    const status = statuses.find((s) => s.id === station.status_id);
                    const isSelected = value.stationId === station.id;
                    return (
                      <button
                        key={station.id}
                        type="button"
                        onClick={() => handleStationSelect(station)}
                        className={cn(
                          'p-2 rounded-lg border-2 text-center transition-all',
                          isSelected
                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                            : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                        )}
                      >
                        <div className="font-medium text-sm">{station.label}</div>
                        <div className={cn('text-xs px-1.5 py-0.5 rounded-full mt-1', getStatusColor(status))}>
                          {status?.name || 'Unknown'}
                        </div>
                        {station.capacity && (
                          <div className="flex items-center justify-center gap-1 mt-1 text-xs text-gray-400">
                            <Users className="w-3 h-3" />
                            {station.capacity}
                          </div>
                        )}
                        {isSelected && (
                          <Check className="w-4 h-4 text-primary-600 mx-auto mt-1" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Layout View (Theatre-style seat selector) */}
          {viewMode === 'layout' && (
            <div className="p-3 max-h-80 overflow-auto bg-gray-800">
              {!selectedLayoutId ? (
                <div className="text-center py-4 text-sm text-gray-400">
                  Select a layout above to view seats
                </div>
              ) : layoutSections.length === 0 ? (
                <div className="text-center py-4 text-sm text-gray-400">
                  No seats in this layout
                </div>
              ) : (
                <StationLayoutSelect
                  sections={layoutSections}
                  selectedCellIds={selectedCellIds}
                  onSelectionChange={handleLayoutSelectionChange}
                  bookedCellIds={bookedCellIds}
                  mode="single"
                  showScreen={true}
                  showLegend={true}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

