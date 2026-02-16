'use client';

import { useState, memo } from 'react';
import { useAuth } from '@mot/auth';
import {
  useStations,
  useStationAreas,
  useCreateStation,
  useUpdateStation,
  useDeleteStation,
  useCreateStationArea,
  useUpdateStationArea,
  useDeleteStationArea,
  useStationStatuses,
} from '../../hooks/useStations';
import type {
  Station,
  StationArea,
  StationStatus,
  CreateStationRequest,
  UpdateStationRequest,
  CreateStationAreaRequest,
  UpdateStationAreaRequest,
} from '@mot/types';
import {
  Plus,
  Edit,
  Trash2,
  MapPin,
  LayoutGrid,
  Users,
  ChevronDown,
  ChevronRight,
  QrCode,
  AlertCircle,
  Loader2,
  FolderOpen,
} from 'lucide-react';

interface StationsTabProps {
  branchId?: number;
}

export function StationsTab({ branchId }: StationsTabProps) {
  const { businessId, activeBranchId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || 0;

  const [showCreateAreaModal, setShowCreateAreaModal] = useState(false);
  const [showCreateStationModal, setShowCreateStationModal] = useState(false);
  const [editingArea, setEditingArea] = useState<StationArea | null>(null);
  const [editingStation, setEditingStation] = useState<Station | null>(null);
  const [deletingArea, setDeletingArea] = useState<StationArea | null>(null);
  const [deletingStation, setDeletingStation] = useState<Station | null>(null);
  const [expandedAreas, setExpandedAreas] = useState<Set<number>>(new Set());
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);

  // Queries
  const { data: areasData, isLoading: areasLoading } = useStationAreas(
    businessId || 0,
    effectiveBranchId,
    { enabled: !!businessId && !!effectiveBranchId }
  );
  const { data: stationsData, isLoading: stationsLoading } = useStations(
    businessId || 0,
    effectiveBranchId,
    undefined,
    { enabled: !!businessId && !!effectiveBranchId }
  );
  const { data: statusesData } = useStationStatuses(businessId || 0, { enabled: !!businessId });

  // Ensure arrays are always defined (handle null/undefined from API)
  const areas = Array.isArray(areasData) ? areasData : [];
  const stations = Array.isArray(stationsData) ? stationsData : [];
  const statuses = Array.isArray(statusesData) ? statusesData : [];

  // Mutations
  const createAreaMutation = useCreateStationArea();
  const updateAreaMutation = useUpdateStationArea();
  const deleteAreaMutation = useDeleteStationArea();
  const createStationMutation = useCreateStation();
  const updateStationMutation = useUpdateStation();
  const deleteStationMutation = useDeleteStation();

  const isLoading = areasLoading || stationsLoading;

  // Group stations by area
  const stationsByArea = stations.reduce((acc, station) => {
    const areaId = station.area_id || 0;
    if (!acc[areaId]) acc[areaId] = [];
    acc[areaId].push(station);
    return acc;
  }, {} as Record<number, Station[]>);

  const unassignedStations = stationsByArea[0] || [];

  const toggleAreaExpand = (areaId: number) => {
    setExpandedAreas((prev) => {
      const next = new Set(prev);
      if (next.has(areaId)) next.delete(areaId);
      else next.add(areaId);
      return next;
    });
  };

  // Handlers
  const handleCreateArea = async (data: CreateStationAreaRequest | UpdateStationAreaRequest) => {
    if (!businessId || !effectiveBranchId) return;
    await createAreaMutation.mutateAsync({ businessId, branchId: effectiveBranchId, data: data as CreateStationAreaRequest });
    setShowCreateAreaModal(false);
  };

  const handleUpdateArea = async (data: CreateStationAreaRequest | UpdateStationAreaRequest) => {
    if (!editingArea || !businessId || !effectiveBranchId) return;
    await updateAreaMutation.mutateAsync({ businessId, branchId: effectiveBranchId, areaId: editingArea.id, data });
    setEditingArea(null);
  };

  const handleDeleteArea = async () => {
    if (!deletingArea || !businessId || !effectiveBranchId) return;
    await deleteAreaMutation.mutateAsync({ businessId, branchId: effectiveBranchId, areaId: deletingArea.id });
    setDeletingArea(null);
  };

  const handleCreateStation = async (data: CreateStationRequest | UpdateStationRequest) => {
    if (!businessId || !effectiveBranchId) return;
    const requestData = selectedAreaId ? { ...data, stationAreaId: selectedAreaId } : data;
    await createStationMutation.mutateAsync({ businessId, branchId: effectiveBranchId, data: requestData as CreateStationRequest });
    setShowCreateStationModal(false);
    setSelectedAreaId(null);
  };

  const handleUpdateStation = async (data: CreateStationRequest | UpdateStationRequest) => {
    if (!editingStation || !businessId || !effectiveBranchId) return;
    await updateStationMutation.mutateAsync({ businessId, branchId: effectiveBranchId, stationId: editingStation.id, data });
    setEditingStation(null);
  };

  const handleDeleteStation = async () => {
    if (!deletingStation || !businessId || !effectiveBranchId) return;
    await deleteStationMutation.mutateAsync({ businessId, branchId: effectiveBranchId, stationId: deletingStation.id });
    setDeletingStation(null);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Stations</h2>
          <p className="text-sm text-gray-500">Manage station areas and individual stations</p>
        </div>
        <div className="flex items-center gap-2">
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
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
        </div>
      ) : areas.length === 0 && stations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
          <LayoutGrid className="w-12 h-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Stations Yet</h3>
          <p className="text-sm text-gray-500 mb-4">Create station areas and add stations to manage your floor layout.</p>
          <button
            onClick={() => setShowCreateAreaModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create First Area
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Station Areas */}
          {areas.map((area) => {
            const areaStations = stationsByArea[area.id] || [];
            const isExpanded = expandedAreas.has(area.id);
            return (
              <div key={area.id} className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                {/* Area Header */}
                <div
                  className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800/50 cursor-pointer"
                  onClick={() => toggleAreaExpand(area.id)}
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    )}
                    <FolderOpen className="w-5 h-5 text-primary-500" />
                    <span className="font-medium text-gray-900 dark:text-white">{area.name}</span>
                    <span className="text-sm text-gray-500">({areaStations.length} stations)</span>
                  </div>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => { setSelectedAreaId(area.id); setShowCreateStationModal(true); }}
                      className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors"
                      title="Add station to this area"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingArea(area)}
                      className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingArea(area)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {/* Area Stations */}
                {isExpanded && (
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {areaStations.length === 0 ? (
                      <p className="col-span-full text-sm text-gray-500 text-center py-4">No stations in this area</p>
                    ) : (
                      areaStations.map((station) => (
                        <StationCard
                          key={station.id}
                          station={station}
                          onEdit={() => setEditingStation(station)}
                          onDelete={() => setDeletingStation(station)}
                        />
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Unassigned Stations */}
          {unassignedStations.length > 0 && (
            <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/50">
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-gray-400" />
                  <span className="font-medium text-gray-900 dark:text-white">Unassigned Stations</span>
                  <span className="text-sm text-gray-500">({unassignedStations.length})</span>
                </div>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {unassignedStations.map((station) => (
                  <StationCard
                    key={station.id}
                    station={station}
                    onEdit={() => setEditingStation(station)}
                    onDelete={() => setDeletingStation(station)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {showCreateAreaModal && (
        <AreaFormModal
          title="Create Station Area"
          onClose={() => setShowCreateAreaModal(false)}
          onSubmit={handleCreateArea}
          isLoading={createAreaMutation.isPending}
        />
      )}

      {editingArea && (
        <AreaFormModal
          title="Edit Station Area"
          initialData={editingArea}
          onClose={() => setEditingArea(null)}
          onSubmit={handleUpdateArea}
          isLoading={updateAreaMutation.isPending}
        />
      )}

      {deletingArea && (
        <DeleteConfirmModal
          title="Delete Area"
          message={`Are you sure you want to delete "${deletingArea.name}"? Stations in this area will become unassigned.`}
          onClose={() => setDeletingArea(null)}
          onConfirm={handleDeleteArea}
          isLoading={deleteAreaMutation.isPending}
        />
      )}

      {showCreateStationModal && (
        <StationFormModal
          title="Create Station"
          areas={areas}
          statuses={statuses}
          defaultAreaId={selectedAreaId}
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
          message={`Are you sure you want to delete station "${deletingStation.label}"?`}
          onClose={() => setDeletingStation(null)}
          onConfirm={handleDeleteStation}
          isLoading={deleteStationMutation.isPending}
        />
      )}
    </div>
  );
}

// ============================================
// Station Card Component
// ============================================

interface StationCardProps {
  station: Station;
  onEdit: () => void;
  onDelete: () => void;
}

const StationCard = memo(function StationCard({ station, onEdit, onDelete }: StationCardProps) {
  const statusColor = station.status?.color || '#6b7280';
  const statusName = station.status?.display_name || 'Unknown';

  return (
    <div className="relative p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      {/* Status Indicator */}
      <div
        className="absolute top-3 right-3 w-3 h-3 rounded-full"
        style={{ backgroundColor: statusColor }}
        title={statusName}
      />

      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm"
          style={{ backgroundColor: statusColor }}
        >
          {station.label.substring(0, 2).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 dark:text-white truncate">{station.label}</h4>
          <p className="text-xs text-gray-500 mt-0.5">{statusName}</p>
          {station.capacity && (
            <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
              <Users className="w-3 h-3" />
              <span>Capacity: {station.capacity}</span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
        <button
          onClick={onEdit}
          className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
        >
          <Edit className="w-3 h-3" />
          Edit
        </button>
        <button
          className="flex items-center justify-center gap-1 px-2 py-1.5 text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
          title="View QR Code"
        >
          <QrCode className="w-3 h-3" />
        </button>
        <button
          onClick={onDelete}
          className="flex items-center justify-center gap-1 px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
});


// ============================================
// Area Form Modal
// ============================================

interface AreaFormModalProps {
  title: string;
  initialData?: StationArea;
  onClose: () => void;
  onSubmit: (_data: CreateStationAreaRequest | UpdateStationAreaRequest) => void;
  isLoading: boolean;
}

const AreaFormModal = memo(function AreaFormModal({ title, initialData, onClose, onSubmit, isLoading }: AreaFormModalProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [sortOrder, setSortOrder] = useState(initialData?.sort_order || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, sort_order: sortOrder });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md mx-4">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{title}</h3>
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
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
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
                disabled={isLoading || !name.trim()}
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
  onClose: () => void;
  onSubmit: (_data: CreateStationRequest | UpdateStationRequest) => void;
  isLoading: boolean;
}

const StationFormModal = memo(function StationFormModal({ title, areas, statuses, initialData, defaultAreaId, onClose, onSubmit, isLoading }: StationFormModalProps) {
  const [label, setLabel] = useState(initialData?.label || '');
  const [capacity, setCapacity] = useState<number | undefined>(initialData?.capacity);
  const [stationAreaId, setStationAreaId] = useState<number | undefined>(initialData?.area_id || defaultAreaId || undefined);
  const [statusId, setStatusId] = useState<number | undefined>(initialData?.status_id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (initialData) {
      onSubmit({ label, capacity, area_id: stationAreaId, status_id: statusId });
    } else {
      onSubmit({ label, capacity, area_id: stationAreaId });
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