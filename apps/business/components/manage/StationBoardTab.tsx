'use client';

import { useState, useMemo, memo } from 'react';
import { useAuth } from '@mot/auth';
import {
  useStationAreas,
  useStationStatuses,
  useUpdateStation,
  useTransitionsFromStatus,
  useStationGroupsBoard,
  useSeatsForGroup,
} from '../../hooks/useStations';
import type {
  Station,
  StationStatus,
  StationGroup,
} from '@mot/types';
import {
  RefreshCw,
  Users,
  Clock,
  AlertCircle,
  Filter,
  LayoutGrid,
  List,
  ChevronDown,
  Play,
  Loader2,
  Check,
} from 'lucide-react';
import { cn } from '@mot/ui';

interface StationBoardTabProps {
  branchId?: number;
}

export function StationBoardTab({ branchId }: StationBoardTabProps) {
  const { businessId, activeBranchId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || 0;

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterAreaId, setFilterAreaId] = useState<number | null>(null);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<StationGroup | null>(null);

  // Queries - use hierarchy-aware hooks
  const { data: groupsBoardData, isLoading: groupsLoading, refetch } = useStationGroupsBoard(
    businessId || 0,
    effectiveBranchId,
    { enabled: !!businessId && !!effectiveBranchId, refetchInterval: 30000 }
  );

  // Seats for selected group (drill-down)
  const { data: seatsData, isLoading: seatsLoading } = useSeatsForGroup(
    selectedGroup?.id || 0,
    { enabled: !!selectedGroup }
  );

  const { data: areasData } = useStationAreas(businessId || 0, effectiveBranchId, { enabled: !!businessId && !!effectiveBranchId });
  const { data: statusesData } = useStationStatuses(businessId || 0, { enabled: !!businessId });

  // Normalize data
  const groups = groupsBoardData?.groups || [];
  const seats = seatsData || [];
  const areas = Array.isArray(areasData) ? areasData : [];
  const statuses = groupsBoardData?.statuses || (Array.isArray(statusesData) ? statusesData : []);

  const updateStationMutation = useUpdateStation();

  const isLoading = groupsLoading;

  // Filter groups
  const filteredGroups = useMemo(() => {
    return groups.filter((group) => {
      if (filterAreaId && group.area_id !== filterAreaId) return false;
      return true;
    });
  }, [groups, filterAreaId]);

  // Group summary by occupancy
  const occupancySummary = useMemo(() => {
    let available = 0;
    let partial = 0;
    let full = 0;
    groups.forEach((group) => {
      if (group.occupied_seats === 0) available++;
      else if (group.occupied_seats >= group.total_seats) full++;
      else partial++;
    });
    return { available, partial, full, total: groups.length };
  }, [groups]);

  // Handle group click (drill-down)
  const handleGroupClick = (group: StationGroup) => {
    if (selectedGroup?.id === group.id) {
      setSelectedGroup(null);
      setSelectedStation(null);
    } else {
      setSelectedGroup(group);
      setSelectedStation(null);
    }
  };

  // Handle back to groups
  const handleBackToGroups = () => {
    setSelectedGroup(null);
    setSelectedStation(null);
  };

  const handleStatusChange = async (station: Station, newStatusId: number) => {
    if (!businessId || !effectiveBranchId) return;
    await updateStationMutation.mutateAsync({
      businessId,
      branchId: effectiveBranchId,
      stationId: station.id,
      data: { status_id: newStatusId },
    });
    setSelectedStation(null);
  };

  if (!businessId || !effectiveBranchId) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="w-12 h-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Branch Required</h3>
        <p className="text-sm text-gray-500">Please select a branch to view the station board.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Station Board</h2>
          <p className="text-sm text-gray-500">Real-time view of all stations</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
            Refresh
          </button>
          <div className="flex items-center border border-gray-200 dark:border-gray-700 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                'p-2 rounded transition-colors',
                viewMode === 'grid' ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600' : 'text-gray-400 hover:text-gray-600'
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'p-2 rounded transition-colors',
                viewMode === 'list' ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600' : 'text-gray-400 hover:text-gray-600'
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Occupancy Summary */}
      <div className="flex items-center gap-3 overflow-x-auto pb-2">
        <span className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-gray-900 dark:bg-white text-white dark:text-gray-900 whitespace-nowrap">
          All ({occupancySummary.total})
        </span>
        <span className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-green-500" />
          Available ({occupancySummary.available})
        </span>
        <span className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          Partial ({occupancySummary.partial})
        </span>
        <span className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-red-500" />
          Full ({occupancySummary.full})
        </span>
      </div>

      {/* Selected Group Header */}
      {selectedGroup && (
        <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <button
            onClick={handleBackToGroups}
            className="px-2 py-1 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 border border-blue-300 dark:border-blue-600 rounded-lg transition-colors"
          >
            ← Back
          </button>
          <div>
            <span className="font-medium text-blue-900 dark:text-blue-100">{selectedGroup.label}</span>
            <span className="ml-2 text-sm text-blue-600 dark:text-blue-400">
              {selectedGroup.available_seats}/{selectedGroup.total_seats} seats available
            </span>
          </div>
        </div>
      )}

      {/* Area Filter (only when viewing groups) */}
      {!selectedGroup && areas.length > 0 && (
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={filterAreaId || ''}
            onChange={(e) => setFilterAreaId(e.target.value ? parseInt(e.target.value) : null)}
            className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Areas</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>{area.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Content: Groups or Seats */}
      {selectedGroup ? (
        /* Seats within selected group */
        seatsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          </div>
        ) : seats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
            <LayoutGrid className="w-12 h-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Seats Found</h3>
            <p className="text-sm text-gray-500">This group has no seats configured.</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3">
            {seats.map((seat) => (
              <BoardStationCard
                key={seat.id}
                station={seat}
                statuses={statuses}
                onSelect={() => setSelectedStation(seat)}
                isSelected={selectedStation?.id === seat.id}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {seats.map((seat) => (
              <BoardStationRow
                key={seat.id}
                station={seat}
                statuses={statuses}
                areas={areas}
                onSelect={() => setSelectedStation(seat)}
                isSelected={selectedStation?.id === seat.id}
              />
            ))}
          </div>
        )
      ) : (
        /* Station Groups */
        isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
            <LayoutGrid className="w-12 h-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Station Groups Found</h3>
            <p className="text-sm text-gray-500">
              {groups.length === 0 ? 'Create station groups to see them here.' : 'No groups match your filters.'}
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filteredGroups.map((group) => (
              <BoardGroupCard
                key={group.id}
                group={group}
                onSelect={() => handleGroupClick(group)}
                isSelected={false}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredGroups.map((group) => (
              <BoardGroupRow
                key={group.id}
                group={group}
                areas={areas}
                onSelect={() => handleGroupClick(group)}
                isSelected={false}
              />
            ))}
          </div>
        )
      )}

      {/* Status Change Modal */}
      {selectedStation && (
        <StationStatusModal
          station={selectedStation}
          statuses={statuses}
          businessId={businessId || 0}
          onClose={() => setSelectedStation(null)}
          onChangeStatus={handleStatusChange}
          isLoading={updateStationMutation.isPending}
        />
      )}
    </div>
  );
}


// ============================================
// Board Station Card (Grid View)
// ============================================

interface BoardStationCardProps {
  station: Station;
  statuses: StationStatus[];
  onSelect: () => void;
  isSelected: boolean;
}

const BoardStationCard = memo(function BoardStationCard({ station, statuses, onSelect, isSelected }: BoardStationCardProps) {
  const status = station.status || statuses.find((s) => s.id === station.status_id);
  const statusColor = status?.color || '#6b7280';
  const statusName = status?.display_name || 'Unknown';
  const hasActiveSession = !!station.active_session;

  return (
    <button
      onClick={onSelect}
      className={cn(
        'relative p-4 rounded-xl border-2 transition-all text-left',
        isSelected
          ? 'border-primary-500 ring-2 ring-primary-200 dark:ring-primary-800'
          : 'border-transparent hover:border-gray-200 dark:hover:border-gray-700'
      )}
      style={{ backgroundColor: `${statusColor}15` }}
    >
      {/* Status Badge */}
      <div
        className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs font-medium text-white"
        style={{ backgroundColor: statusColor }}
      >
        {statusName}
      </div>

      {/* Station Label */}
      <div
        className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-lg mb-3"
        style={{ backgroundColor: statusColor }}
      >
        {station.label.substring(0, 2).toUpperCase()}
      </div>

      <h4 className="font-semibold text-gray-900 dark:text-white truncate">{station.label}</h4>

      {/* Session Info */}
      {hasActiveSession && (
        <div className="mt-2 flex items-center gap-1 text-xs text-gray-500">
          <Clock className="w-3 h-3" />
          <span>Active session</span>
        </div>
      )}

      {/* Capacity */}
      {station.capacity && (
        <div className="mt-1 flex items-center gap-1 text-xs text-gray-400">
          <Users className="w-3 h-3" />
          <span>{station.capacity}</span>
        </div>
      )}
    </button>
  );
});

// ============================================
// Board Station Row (List View)
// ============================================

interface BoardStationRowProps {
  station: Station;
  statuses: StationStatus[];
  areas: { id: number; name: string }[];
  onSelect: () => void;
  isSelected: boolean;
}

const BoardStationRow = memo(function BoardStationRow({ station, statuses, areas, onSelect, isSelected }: BoardStationRowProps) {
  const status = station.status || statuses.find((s) => s.id === station.status_id);
  const statusColor = status?.color || '#6b7280';
  const statusName = status?.display_name || 'Unknown';
  const area = areas.find((a) => a.id === station.area_id);

  return (
    <button
      onClick={onSelect}
      className={cn(
        'w-full flex items-center gap-4 p-4 rounded-xl border transition-all text-left',
        isSelected
          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
      )}
    >
      {/* Status Indicator */}
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
        style={{ backgroundColor: statusColor }}
      >
        {station.label.substring(0, 2).toUpperCase()}
      </div>

      {/* Station Info */}
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-gray-900 dark:text-white">{station.label}</h4>
        {area && <p className="text-xs text-gray-500">{area.name}</p>}
      </div>

      {/* Status */}
      <div
        className="px-3 py-1 rounded-full text-xs font-medium text-white shrink-0"
        style={{ backgroundColor: statusColor }}
      >
        {statusName}
      </div>

      {/* Capacity */}
      {station.capacity && (
        <div className="flex items-center gap-1 text-sm text-gray-500 shrink-0">
          <Users className="w-4 h-4" />
          <span>{station.capacity}</span>
        </div>
      )}

      {/* Session Indicator */}
      {station.active_session && (
        <div className="flex items-center gap-1 text-xs text-primary-600 shrink-0">
          <Play className="w-3 h-3 fill-current" />
          <span>Active</span>
        </div>
      )}
    </button>
  );
});


// ============================================
// Station Status Modal
// ============================================

interface StationStatusModalProps {
  station: Station;
  statuses: StationStatus[];
  businessId: number;
  onClose: () => void;
  onChangeStatus: (_station: Station, _newStatusId: number) => void;
  isLoading: boolean;
}

const StationStatusModal = memo(function StationStatusModal({ station, statuses, businessId, onClose, onChangeStatus, isLoading }: StationStatusModalProps) {
  const currentStatus = station.status || statuses.find((s) => s.id === station.status_id);

  // Get available transitions from current status
  const { data: transitions = [] } = useTransitionsFromStatus(
    businessId,
    currentStatus?.id || 0,
    { enabled: !!currentStatus?.id }
  );

  const sortedStatuses = [...statuses].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          {/* Station Header */}
          <div className="flex items-center gap-4 mb-6">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-xl"
              style={{ backgroundColor: currentStatus?.color || '#6b7280' }}
            >
              {station.label.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{station.label}</h3>
              <p className="text-sm text-gray-500">
                Current: <span style={{ color: currentStatus?.color }}>{currentStatus?.display_name || 'Unknown'}</span>
              </p>
            </div>
          </div>

          {/* Quick Transitions */}
          {transitions.length > 0 && (
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Quick Actions</h4>
              <div className="flex flex-wrap gap-2">
                {transitions.map((transition) => {
                  const toStatus = transition.to_status || statuses.find((s) => s.id === transition.to_status_id);
                  if (!toStatus) return null;
                  return (
                    <button
                      key={transition.id}
                      onClick={() => onChangeStatus(station, toStatus.id)}
                      disabled={isLoading}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-medium transition-opacity disabled:opacity-50"
                      style={{ backgroundColor: toStatus.color }}
                    >
                      {transition.name || toStatus.display_name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* All Statuses */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Change Status</h4>
            <div className="grid grid-cols-2 gap-2">
              {sortedStatuses.map((status) => (
                <button
                  key={status.id}
                  onClick={() => onChangeStatus(station, status.id)}
                  disabled={isLoading || status.id === currentStatus?.id}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-all disabled:opacity-50',
                    status.id === currentStatus?.id
                      ? 'border-2 border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  )}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: status.color }}
                  />
                  <span className="truncate">{status.display_name}</span>
                  {status.id === currentStatus?.id && (
                    <Check className="w-4 h-4 text-primary-600 ml-auto shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Close Button */}
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={onClose}
              className="w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});


// ============================================
// Board Group Card (Grid View for Station Groups)
// ============================================

interface BoardGroupCardProps {
  group: StationGroup;
  onSelect: () => void;
  isSelected: boolean;
}

const BoardGroupCard = memo(function BoardGroupCard({ group, onSelect, isSelected }: BoardGroupCardProps) {
  const occupancyPercent = group.total_seats > 0 ? Math.round((group.occupied_seats / group.total_seats) * 100) : 0;
  const statusColor = occupancyPercent === 0 ? '#22c55e' : occupancyPercent === 100 ? '#ef4444' : '#f59e0b';

  return (
    <button
      onClick={onSelect}
      className={cn(
        'relative p-4 rounded-xl border-2 transition-all text-left',
        isSelected
          ? 'border-primary-500 ring-2 ring-primary-200 dark:ring-primary-800'
          : 'border-transparent hover:border-gray-200 dark:hover:border-gray-700'
      )}
      style={{ backgroundColor: `${statusColor}15` }}
    >
      {/* Occupancy Badge */}
      <div
        className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs font-medium text-white"
        style={{ backgroundColor: statusColor }}
      >
        {occupancyPercent}%
      </div>

      {/* Group Label */}
      <div className="text-lg font-bold text-gray-900 dark:text-white mb-1">
        {group.label}
      </div>

      {/* Kind */}
      <div className="text-xs text-gray-500 dark:text-gray-400 mb-2 capitalize">
        {group.kind}
      </div>

      {/* Occupancy Bar */}
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
        <div
          className="h-2 rounded-full transition-all"
          style={{ width: `${occupancyPercent}%`, backgroundColor: statusColor }}
        />
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" />
          {group.available_seats}/{group.total_seats}
        </span>
        <span>Click to view seats</span>
      </div>
    </button>
  );
});


// ============================================
// Board Group Row (List View for Station Groups)
// ============================================

interface BoardGroupRowProps {
  group: StationGroup;
  areas: { id: number; name: string }[];
  onSelect: () => void;
  isSelected: boolean;
}

const BoardGroupRow = memo(function BoardGroupRow({ group, areas, onSelect, isSelected }: BoardGroupRowProps) {
  const occupancyPercent = group.total_seats > 0 ? Math.round((group.occupied_seats / group.total_seats) * 100) : 0;
  const statusColor = occupancyPercent === 0 ? '#22c55e' : occupancyPercent === 100 ? '#ef4444' : '#f59e0b';
  const area = areas.find((a) => a.id === group.area_id);

  return (
    <button
      onClick={onSelect}
      className={cn(
        'w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left',
        isSelected
          ? 'border-primary-500 ring-2 ring-primary-200 dark:ring-primary-800 bg-primary-50 dark:bg-primary-900/10'
          : 'border-transparent hover:border-gray-200 dark:hover:border-gray-700 bg-white dark:bg-gray-800'
      )}
    >
      {/* Status Indicator */}
      <div
        className="w-3 h-3 rounded-full shrink-0"
        style={{ backgroundColor: statusColor }}
      />

      {/* Group Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900 dark:text-white">{group.label}</span>
          <span className="text-xs text-gray-500 capitalize">({group.kind})</span>
        </div>
        {area && (
          <span className="text-xs text-gray-500">{area.name}</span>
        )}
      </div>

      {/* Occupancy */}
      <div className="flex items-center gap-3">
        <div className="w-24 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="h-2 rounded-full transition-all"
            style={{ width: `${occupancyPercent}%`, backgroundColor: statusColor }}
          />
        </div>
        <span className="text-sm text-gray-600 dark:text-gray-400 w-16 text-right">
          {group.available_seats}/{group.total_seats}
        </span>
      </div>

      {/* Arrow */}
      <ChevronDown className="w-4 h-4 text-gray-400 -rotate-90" />
    </button>
  );
});