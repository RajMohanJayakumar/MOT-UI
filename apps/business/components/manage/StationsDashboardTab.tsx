'use client';

import { useState, useMemo, memo } from 'react';
import { useAuth } from '@mot/auth';
import {
  useStationAreas,
  useStationStatuses,
  useCreateStation,
  useUpdateStation,
  useDeleteStation,
  useCreateStationArea,
  useStationGroupsBoard,
  useSeatsForGroup,
  useFloors,
} from '../../hooks/useStations';
import {
  StationKind,
  ObjectType,
  type Station,
  type StationArea,
  type StationStatus,
  type Floor,
  type CreateStationRequest,
  type UpdateStationRequest,
  type CreateStationAreaRequest,
  type UpdateStationAreaRequest,
} from '@mot/types';
import {
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  Users,
  AlertCircle,
  Filter,
  LayoutGrid,
  List,
  Loader2,
  FolderOpen,
  Settings,
  MapPin,
  ChevronRight,
  Monitor,
  Grid3X3,
  X,
  Building,
} from 'lucide-react';
import { cn } from '@mot/ui';
import { LayoutV2Editor } from './KonvaLayoutEditor';

interface StationsDashboardTabProps {
  branchId?: number;
}

type ViewMode = 'grid' | 'list';
type ManageMode = 'view' | 'manage';
type TabMode = 'dashboard' | 'configuration' | 'seat-layout';

// Tab configuration for consistent rendering
// - Overview: Quick operational view of station status (for staff during operations)
// - Configuration: Combined station/floor/area management with integrated floor plan editor
const TAB_CONFIG = [
  { id: 'dashboard' as TabMode, label: 'Overview', icon: null },
  { id: 'configuration' as TabMode, label: 'Configuration', icon: Settings },
] as const;

// Reusable Tab Switcher Component
function TabSwitcher({ currentTab, onTabChange }: { currentTab: TabMode; onTabChange: (_tab: TabMode) => void }) {
  return (
    <div className="flex items-center gap-1 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4">
      {TAB_CONFIG.map((tab) => {
        const isActive = currentTab === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
              isActive
                ? "text-primary-600 dark:text-primary-400 border-primary-600 dark:border-primary-400"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 border-transparent"
            )}
          >
            {Icon && <Icon className="w-4 h-4" />}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function StationsDashboardTab({ branchId }: StationsDashboardTabProps) {
  const { businessId, activeBranchId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || 0;

  // Tab state - switch between dashboard, layout editor, and seat layout
  const [tabMode, setTabMode] = useState<TabMode>('dashboard');

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [manageMode, setManageMode] = useState<ManageMode>('view');
  const [filterStatusId, setFilterStatusId] = useState<number | null>(null);
  const [filterAreaId, setFilterAreaId] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Selected group for seat layout view
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);

  // Selected floor for configuration navigation
  const [selectedFloorId, setSelectedFloorId] = useState<number | null>(null);

  // Modal state
  const [showCreateStationModal, setShowCreateStationModal] = useState(false);
  const [showCreateAreaModal, setShowCreateAreaModal] = useState(false);
  const [editingStation, setEditingStation] = useState<Station | null>(null);
  const [deletingStation, setDeletingStation] = useState<Station | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);

  // Queries - Use hierarchy-aware hooks (groups only, not all stations)
  const { data: groupsBoardData, isLoading: groupsLoading, refetch } = useStationGroupsBoard(
    businessId || 0,
    effectiveBranchId,
    { enabled: !!businessId && !!effectiveBranchId, refetchInterval: 30000 }
  );
  const { data: areasData, isLoading: areasLoading } = useStationAreas(
    businessId || 0,
    effectiveBranchId,
    { enabled: !!businessId && !!effectiveBranchId }
  );
  const { data: statusesData } = useStationStatuses(businessId || 0, { enabled: !!businessId });
  const { data: floorsData } = useFloors(
    effectiveBranchId,
    { enabled: !!effectiveBranchId }
  );



  // Fetch seats for selected group (only when viewing seat layout)
  const { data: seatsData, isLoading: seatsLoading } = useSeatsForGroup(
    selectedGroupId || 0,
    { enabled: !!selectedGroupId && tabMode === 'seat-layout' }
  );

  // Extract data from groups board response
  const groups = groupsBoardData?.groups || [];
  const areas = groupsBoardData?.areas || areasData || [];
  const statuses = groupsBoardData?.statuses || statusesData || [];
  const seats = seatsData || [];
  const floors = floorsData || [];

  // Mutations
  const createStationMutation = useCreateStation();
  const updateStationMutation = useUpdateStation();
  const deleteStationMutation = useDeleteStation();
  const createAreaMutation = useCreateStationArea();

  const isLoading = groupsLoading || areasLoading;

  // Filter groups (not individual stations)
  const filteredGroups = useMemo(() => {
    return groups.filter((group) => {
      if (filterStatusId && group.status_id !== filterStatusId) return false;
      if (filterAreaId && group.area_id !== filterAreaId) return false;
      return true;
    });
  }, [groups, filterStatusId, filterAreaId]);

  // Group by status for summary (using groups, not individual stations)
  const statusSummary = useMemo(() => {
    const summary: Record<number, { status: StationStatus; count: number }> = {};
    statuses.forEach((status) => {
      summary[status.id] = { status, count: 0 };
    });
    groups.forEach((group) => {
      if (group.status_id && summary[group.status_id]) {
        summary[group.status_id].count++;
      }
    });
    return Object.values(summary).sort((a, b) => a.status.sort_order - b.status.sort_order);
  }, [groups, statuses]);

  // Get selected group for seat layout view
  const selectedGroup = useMemo(() => {
    return groups.find((g) => g.id === selectedGroupId);
  }, [groups, selectedGroupId]);

  // Handle opening seat layout for a group
  const handleOpenSeatLayout = (groupId: number) => {
    setSelectedGroupId(groupId);
    setTabMode('seat-layout');
  };

  // Handle going back from seat layout to dashboard
  const handleBackToDashboard = () => {
    setSelectedGroupId(null);
    setTabMode('dashboard');
  };

  // Handlers
  const handleCreateStation = async (data: CreateStationRequest | UpdateStationRequest) => {
    if (!businessId || !effectiveBranchId) return;
    // For create, we need label to be defined - the form validates this
    const createData = data as CreateStationRequest;
    const requestData = selectedAreaId ? { ...createData, area_id: selectedAreaId } : createData;
    await createStationMutation.mutateAsync({ businessId, branchId: effectiveBranchId, data: requestData });
    setShowCreateStationModal(false);
    setSelectedAreaId(null);
  };

  const handleUpdateStation = async (data: UpdateStationRequest) => {
    if (!editingStation || !businessId || !effectiveBranchId) return;
    await updateStationMutation.mutateAsync({ businessId, branchId: effectiveBranchId, stationId: editingStation.id, data });
    setEditingStation(null);
  };

  const handleDeleteStation = async () => {
    if (!deletingStation || !businessId || !effectiveBranchId) return;
    await deleteStationMutation.mutateAsync({ businessId, branchId: effectiveBranchId, stationId: deletingStation.id });
    setDeletingStation(null);
  };

  const handleCreateArea = async (data: CreateStationAreaRequest | UpdateStationAreaRequest) => {
    if (!businessId || !effectiveBranchId) return;
    // For create, we need name to be defined - the form validates this
    await createAreaMutation.mutateAsync({
      businessId,
      branchId: effectiveBranchId,
      data: data as CreateStationAreaRequest
    });
    setShowCreateAreaModal(false);
  };

  const getStatusColor = (status?: StationStatus) => {
    if (!status) return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400';
    const colorMap: Record<string, string> = {
      available: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      occupied: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      reserved: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
      cleaning: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
      maintenance: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    };
    return colorMap[status.name.toLowerCase()] || 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400';
  };

  const getAreaName = (areaId?: number | null) => {
    if (!areaId) return 'Unassigned';
    const area = areas.find((a) => a.id === areaId);
    return area?.name || 'Unknown Area';
  };

  // Get kind icon for station groups
  const getKindIcon = (kind: string) => {
    switch (kind) {
      case 'screen':
        return <Monitor className="w-4 h-4" />;
      case 'room':
        return <FolderOpen className="w-4 h-4" />;
      default:
        return <Grid3X3 className="w-4 h-4" />;
    }
  };

  if (!businessId || !effectiveBranchId) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="w-12 h-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Branch Required</h3>
        <p className="text-sm text-gray-500">Please select a branch to manage stations.</p>
      </div>
    );
  }

  // If in configuration mode, render the unified configuration workspace with integrated floor plan
  if (tabMode === 'configuration') {
    return (
      <div className="flex flex-col h-full">
        {/* Tab Switcher */}
        <TabSwitcher currentTab={tabMode} onTabChange={(tab) => { setTabMode(tab); if (tab !== 'configuration') setSelectedFloorId(null); }} />
        {/* Layout Editor V2 - TheaterSeatLayoutDesigner style */}
        <div className="flex-1 min-h-0">
          <LayoutV2Editor branchId={effectiveBranchId} businessId={businessId} initialFloorId={selectedFloorId} />
        </div>
      </div>
    );
  }

  // If in seat layout mode for a specific group
  if (tabMode === 'seat-layout' && selectedGroup) {
    return (
      <div className="space-y-4">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-sm">
          <button
            onClick={handleBackToDashboard}
            className="text-primary-600 dark:text-primary-400 hover:underline"
          >
            Dashboard
          </button>
          <ChevronRight className="w-4 h-4 text-gray-400" />
          <span className="text-gray-900 dark:text-white font-medium">
            {selectedGroup.label} - Seat Layout
          </span>
        </div>

        {/* Group Info Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {getKindIcon(selectedGroup.kind)}
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{selectedGroup.label}</h2>
                <p className="text-sm text-gray-500">
                  {selectedGroup.total_seats} seat{selectedGroup.total_seats !== 1 ? 's' : ''} •{' '}
                  {selectedGroup.available_seats} available •{' '}
                  {selectedGroup.occupied_seats} occupied
                </p>
              </div>
            </div>
            <button
              onClick={handleBackToDashboard}
              className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white border border-gray-300 dark:border-gray-600 rounded-lg transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        {/* Seats Grid */}
        {seatsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
          </div>
        ) : seats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Grid3X3 className="w-12 h-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Seats Configured</h3>
            <p className="text-sm text-gray-500 mb-4">This station group has no seats/tables configured yet.</p>
            <button
              onClick={() => setShowCreateStationModal(true)}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Add Seats
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
            {seats.map((seat) => {
              const status = statuses.find((s) => s.id === seat.status_id);
              return (
                <div
                  key={seat.id}
                  className={cn(
                    'p-3 rounded-lg border text-center cursor-pointer transition-all hover:shadow-md',
                    getStatusColor(status),
                    'border-gray-200 dark:border-gray-700'
                  )}
                >
                  <div className="font-medium text-sm">{seat.label}</div>
                  {seat.capacity && seat.capacity > 1 && (
                    <div className="text-xs opacity-75 flex items-center justify-center gap-1 mt-1">
                      <Users className="w-3 h-3" />
                      {seat.capacity}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Add Seat Modal - needs to be inside this early return */}
        {showCreateStationModal && (
          <StationFormModal
            title="Add Seat"
            areas={areas}
            statuses={statuses}
            defaultAreaId={selectedAreaId}
            parentGroupId={selectedGroup.id}
            onClose={() => { setShowCreateStationModal(false); setSelectedAreaId(null); }}
            onSubmit={handleCreateStation}
            isLoading={createStationMutation.isPending}
          />
        )}
      </div>
    );
  }

  // At this point, tabMode is 'dashboard' or 'seat-layout' (other modes return early)

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <TabSwitcher currentTab={tabMode} onTabChange={setTabMode} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Station Groups</h2>
          <p className="text-sm text-gray-500">
            {groups.length} group{groups.length !== 1 ? 's' : ''} • {areas.length} area{areas.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                'p-2 rounded-md transition-colors',
                viewMode === 'grid' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'hover:bg-gray-200 dark:hover:bg-gray-700'
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'p-2 rounded-md transition-colors',
                viewMode === 'list' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'hover:bg-gray-200 dark:hover:bg-gray-700'
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Manage Mode Toggle */}
          <button
            onClick={() => setManageMode(manageMode === 'view' ? 'manage' : 'view')}
            className={cn(
              'flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors',
              manageMode === 'manage'
                ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            )}
          >
            <Settings className="w-4 h-4" />
            {manageMode === 'manage' ? 'Done' : 'Manage'}
          </button>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors',
              showFilters || filterStatusId || filterAreaId
                ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            )}
          >
            <Filter className="w-4 h-4" />
            Filter
          </button>

          {/* Refresh */}
          <button
            onClick={() => refetch()}
            className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Add Actions (visible in manage mode) */}
          {manageMode === 'manage' && (
            <>
              <button
                onClick={() => setShowCreateAreaModal(true)}
                className="flex items-center gap-2 px-3 py-2 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                <FolderOpen className="w-4 h-4" />
                Add Area
              </button>
              <button
                onClick={() => setShowCreateStationModal(true)}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Station
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="flex flex-wrap items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 dark:text-gray-400">Status:</label>
            <select
              value={filterStatusId || ''}
              onChange={(e) => setFilterStatusId(e.target.value ? Number(e.target.value) : null)}
              className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
            >
              <option value="">All</option>
              {statuses.map((status) => (
                <option key={status.id} value={status.id}>{status.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 dark:text-gray-400">Area:</label>
            <select
              value={filterAreaId || ''}
              onChange={(e) => setFilterAreaId(e.target.value ? Number(e.target.value) : null)}
              className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
            >
              <option value="">All</option>
              {areas.map((area) => (
                <option key={area.id} value={area.id}>{area.name}</option>
              ))}
            </select>
          </div>
          {(filterStatusId || filterAreaId) && (
            <button
              onClick={() => { setFilterStatusId(null); setFilterAreaId(null); }}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Status Summary */}
      <div className="flex flex-wrap gap-2">
        {statusSummary.map(({ status, count }) => (
          <button
            key={status.id}
            onClick={() => setFilterStatusId(filterStatusId === status.id ? null : status.id)}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
              getStatusColor(status),
              filterStatusId === status.id && 'ring-2 ring-offset-2 ring-primary-500'
            )}
          >
            <span>{status.name}</span>
            <span className="px-1.5 py-0.5 bg-white/50 dark:bg-black/20 rounded-full text-xs">{count}</span>
          </button>
        ))}
      </div>

      {/* Floor Overview - Quick access to configure floors */}
      {floors.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-2">
              <Building className="w-4 h-4" />
              Floors
            </h3>
            <button
              onClick={() => setTabMode('configuration')}
              className="text-xs text-primary-600 hover:text-primary-700 dark:text-primary-400"
            >
              View All
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {floors.map((floor) => {
              const floorAreas = areas.filter((a) => a.floor_id === floor.id);
              const statusBadge = floor.setup_status || 'draft';
              const statusColors: Record<string, string> = {
                draft: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
                areas_configured: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
                mappings_configured: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
                active: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
              };
              return (
                <button
                  key={floor.id}
                  onClick={() => { setSelectedFloorId(floor.id); setTabMode('configuration'); }}
                  className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-left"
                >
                  <Building className="w-4 h-4 text-gray-500" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-white truncate">{floor.name}</div>
                    <div className="text-xs text-gray-500">{floorAreas.length} area{floorAreas.length !== 1 ? 's' : ''}</div>
                  </div>
                  <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-medium', statusColors[statusBadge] || statusColors.draft)}>
                    {statusBadge === 'draft' ? 'Draft' : statusBadge === 'areas_configured' ? 'Areas' : statusBadge === 'mappings_configured' ? 'Mapped' : 'Active'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
          <LayoutGrid className="w-12 h-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Station Groups Yet</h3>
          <p className="text-sm text-gray-500 mb-4">Create station groups (screens, rooms, zones) to organize your venue.</p>
          <button
            onClick={() => { setManageMode('manage'); setShowCreateStationModal(true); }}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create First Group
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid View - Station Groups */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredGroups.map((group) => {
            const occupancyPercent = group.total_seats > 0 ? Math.round((group.occupied_seats / group.total_seats) * 100) : 0;
            return (
              <div
                key={group.id}
                onClick={() => handleOpenSeatLayout(group.id)}
                className={cn(
                  'relative p-4 rounded-xl border-2 transition-all cursor-pointer hover:shadow-lg',
                  'bg-white dark:bg-gray-800',
                  occupancyPercent === 0
                    ? 'border-green-200 dark:border-green-800'
                    : occupancyPercent === 100
                    ? 'border-red-200 dark:border-red-800'
                    : 'border-amber-200 dark:border-amber-800'
                )}
              >
                {/* Group Header */}
                <div className="flex items-center gap-2 mb-3">
                  {getKindIcon(group.kind)}
                  <div className="flex-1 min-w-0">
                    <div className="text-lg font-bold text-gray-900 dark:text-white truncate">{group.label}</div>
                    <div className="text-xs text-gray-500 capitalize">{group.kind}</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>

                {/* Occupancy Stats */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Occupancy</span>
                    <span>{group.occupied_seats}/{group.total_seats} seats</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className={cn(
                        'h-2 rounded-full transition-all',
                        occupancyPercent === 0 ? 'bg-green-500' : occupancyPercent === 100 ? 'bg-red-500' : 'bg-amber-500'
                      )}
                      style={{ width: `${occupancyPercent}%` }}
                    />
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-green-50 dark:bg-green-900/20 rounded p-1.5">
                    <div className="font-semibold text-green-700 dark:text-green-400">{group.available_seats}</div>
                    <div className="text-green-600 dark:text-green-500">Available</div>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded p-1.5">
                    <div className="font-semibold text-blue-700 dark:text-blue-400">{group.occupied_seats}</div>
                    <div className="text-blue-600 dark:text-blue-500">Occupied</div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded p-1.5">
                    <div className="font-semibold text-gray-700 dark:text-gray-300">{group.total_capacity}</div>
                    <div className="text-gray-500">Capacity</div>
                  </div>
                </div>

                {/* Area */}
                <div className="flex items-center justify-center gap-1 mt-3 text-xs text-gray-400">
                  <MapPin className="w-3 h-3" />
                  <span>{getAreaName(group.area_id)}</span>
                </div>

                {/* Manage Actions */}
                {manageMode === 'manage' && (
                  <div className="absolute top-2 right-2 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setEditingStation(group as unknown as Station)}
                      className="p-1 text-gray-400 hover:text-primary-600 rounded bg-white dark:bg-gray-800"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingStation(group as unknown as Station)}
                      className="p-1 text-gray-400 hover:text-red-600 rounded bg-white dark:bg-gray-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* List View - Station Groups */
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Group</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Kind</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Area</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Seats</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Occupancy</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredGroups.map((group) => {
                const occupancyPercent = group.total_seats > 0 ? Math.round((group.occupied_seats / group.total_seats) * 100) : 0;
                return (
                  <tr
                    key={group.id}
                    onClick={() => handleOpenSeatLayout(group.id)}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {getKindIcon(group.kind)}
                        <span className="font-medium text-gray-900 dark:text-white">{group.label}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 capitalize">{group.kind}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{getAreaName(group.area_id)}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className="text-green-600">{group.available_seats}</span>
                      <span className="text-gray-400"> / </span>
                      <span className="text-gray-600 dark:text-gray-400">{group.total_seats}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className={cn(
                              'h-2 rounded-full',
                              occupancyPercent === 0 ? 'bg-green-500' : occupancyPercent === 100 ? 'bg-red-500' : 'bg-amber-500'
                            )}
                            style={{ width: `${occupancyPercent}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500">{occupancyPercent}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenSeatLayout(group.id)}
                          className="p-1 text-gray-400 hover:text-primary-600 rounded"
                          title="View Seats"
                        >
                          <Grid3X3 className="w-4 h-4" />
                        </button>
                        {manageMode === 'manage' && (
                          <>
                            <button
                              onClick={() => setEditingStation(group as unknown as Station)}
                              className="p-1 text-gray-400 hover:text-primary-600 rounded"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingStation(group as unknown as Station)}
                              className="p-1 text-gray-400 hover:text-red-600 rounded"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      {showCreateAreaModal && (
        <AreaFormModal
          title="Create Station Area"
          floors={floors}
          areas={areas}
          onClose={() => setShowCreateAreaModal(false)}
          onSubmit={handleCreateArea}
          isLoading={createAreaMutation.isPending}
        />
      )}

      {showCreateStationModal && (
        <StationFormModal
          title={selectedGroup ? "Add Seat" : "Create Station"}
          areas={areas}
          statuses={statuses}
          defaultAreaId={selectedAreaId}
          parentGroupId={selectedGroup?.id}
          onClose={() => { setShowCreateStationModal(false); setSelectedAreaId(null); }}
          onSubmit={handleCreateStation}
          isLoading={createStationMutation.isPending}
        />
      )}

      {editingStation && (
        <StationFormModal
          title="Edit Station"
          areas={areas}
          statuses={statuses}
          initialData={editingStation}
          onClose={() => setEditingStation(null)}
          onSubmit={handleUpdateStation}
          isLoading={updateStationMutation.isPending}
        />
      )}

      {deletingStation && (
        <DeleteConfirmModal
          title="Delete Station"
          message={`Are you sure you want to delete "${deletingStation.label}"? This action cannot be undone.`}
          onClose={() => setDeletingStation(null)}
          onConfirm={handleDeleteStation}
          isLoading={deleteStationMutation.isPending}
        />
      )}
    </div>
  );
}

// ============================================
// Nested Area Row Component (for recursive rendering)
// ============================================

// ============================================
// Area Form Modal
// ============================================

interface AreaFormModalProps {
  title: string;
  initialData?: StationArea;
  floors?: Floor[];
  areas?: StationArea[];
  defaultFloorId?: number | null;
  defaultParentAreaId?: number | null;
  onClose: () => void;
  onSubmit: (_data: CreateStationAreaRequest | UpdateStationAreaRequest) => void;
  isLoading: boolean;
}

const AreaFormModal = memo(function AreaFormModal({ title, initialData, floors = [], areas = [], defaultFloorId, defaultParentAreaId, onClose, onSubmit, isLoading }: AreaFormModalProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [sortOrder, setSortOrder] = useState(initialData?.sort_order || 0);
  const [floorId, setFloorId] = useState<number | undefined>(initialData?.floor_id || defaultFloorId || undefined);
  const [parentAreaId, setParentAreaId] = useState<number | undefined>(initialData?.parent_area_id || defaultParentAreaId || undefined);
  const [isServiceArea, setIsServiceArea] = useState(initialData?.is_service_area || false);
  const [objectType, setObjectType] = useState<string>(initialData?.object_type || '');

  // Filter areas to exclude current area (can't be parent of itself) and its descendants
  const availableParentAreas = useMemo(() => {
    if (!initialData) return areas.filter(a => !a.is_service_area); // Can't nest under service areas
    // Exclude self and any descendants
    const excludeIds = new Set<number>([initialData.id]);
    // Simple check - in real implementation would need recursive descendant check
    return areas.filter(a => !excludeIds.has(a.id) && !a.is_service_area);
  }, [areas, initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name,
      description: description || undefined,
      sort_order: sortOrder,
      floor_id: floorId,
      parent_area_id: parentAreaId,
      is_service_area: isServiceArea,
      object_type: isServiceArea && objectType ? (objectType as ObjectType) : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
            <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Area Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Main Hall, Outdoor Patio"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            {floors.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Floor
                </label>
                <select
                  value={floorId || ''}
                  onChange={(e) => setFloorId(e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">No Floor (Unassigned)</option>
                  {floors.map((floor) => (
                    <option key={floor.id} value={floor.id}>{floor.name}</option>
                  ))}
                </select>
              </div>
            )}

            {availableParentAreas.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Parent Area
                </label>
                <select
                  value={parentAreaId || ''}
                  onChange={(e) => setParentAreaId(e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">No Parent (Root Area)</option>
                  {availableParentAreas.map((area) => (
                    <option key={area.id} value={area.id}>{area.name}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">Nest this area inside another area</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isServiceArea}
                  onChange={(e) => setIsServiceArea(e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Service Area</span>
                  <p className="text-xs text-gray-500">Mark this as a terminal area where units (tables/seats/counters) can be placed</p>
                </div>
              </label>
            </div>

            {isServiceArea && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Object Type *
                </label>
                <select
                  value={objectType}
                  onChange={(e) => setObjectType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required={isServiceArea}
                >
                  <option value="">Select type...</option>
                  <option value="TABLE">Table</option>
                  <option value="SEAT">Seat</option>
                  <option value="COUNTER">Counter</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">All units in this area will be of this type</p>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading || !name.trim() || (isServiceArea && !objectType)}
                className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Saving...' : initialData ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
});

// ============================================
// Station Form Modal
// ============================================

interface StationFormModalProps {
  title: string;
  areas: StationArea[];
  statuses: StationStatus[];
  initialData?: Station;
  defaultAreaId?: number | null;
  parentGroupId?: number | null;
  defaultKind?: StationKind | null;
  onClose: () => void;
  onSubmit: (_data: CreateStationRequest | UpdateStationRequest) => void;
  isLoading: boolean;
}

const StationFormModal = memo(function StationFormModal({ title, areas, statuses, initialData, defaultAreaId, parentGroupId, defaultKind, onClose, onSubmit, isLoading }: StationFormModalProps) {
  const [label, setLabel] = useState(initialData?.label || '');
  const [capacity, setCapacity] = useState<number | undefined>(initialData?.capacity);
  const [stationAreaId, setStationAreaId] = useState<number | undefined>(initialData?.area_id || defaultAreaId || undefined);
  const [statusId, setStatusId] = useState<number | undefined>(initialData?.status_id);
  // eslint-disable-next-line no-unused-vars
  const [kind] = useState<StationKind | undefined>(initialData?.kind || defaultKind || undefined);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (initialData) {
      onSubmit({ label, capacity, area_id: stationAreaId, status_id: statusId, kind });
    } else {
      // Include parent_station_id if creating a seat inside a group
      onSubmit({
        label,
        capacity,
        area_id: stationAreaId,
        parent_station_id: parentGroupId || undefined,
        kind: kind || (parentGroupId ? StationKind.SEAT : undefined)
      });
    }
  };

  const initialStatus = statuses.find(s => s.is_initial);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md mx-4">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{title}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Station Label *
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g., Table 1, Counter A"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Area
              </label>
              <select
                value={stationAreaId || ''}
                onChange={(e) => setStationAreaId(e.target.value ? parseInt(e.target.value) : undefined)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">No area (unassigned)</option>
                {areas.map(area => (
                  <option key={area.id} value={area.id}>{area.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Capacity
              </label>
              <input
                type="number"
                value={capacity || ''}
                onChange={(e) => setCapacity(e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="e.g., 4"
                min="1"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            {initialData && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Status
                </label>
                <select
                  value={statusId || ''}
                  onChange={(e) => setStatusId(e.target.value ? parseInt(e.target.value) : undefined)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Default ({initialStatus?.display_name || 'None'})</option>
                  {statuses.map(status => (
                    <option key={status.id} value={status.id}>{status.display_name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading || !label.trim()}
                className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Saving...' : initialData ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
});

// ============================================
// Delete Confirmation Modal
// ============================================

interface DeleteConfirmModalProps {
  title: string;
  message: string;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}

const DeleteConfirmModal = memo(function DeleteConfirmModal({ title, message, onClose, onConfirm, isLoading }: DeleteConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-sm mx-4">
        <div className="p-6 text-center">
          <div className="w-12 h-12 mx-auto mb-4 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
            <Trash2 className="w-6 h-6 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{message}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={isLoading}
              className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
