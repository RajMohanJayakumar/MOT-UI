'use client';

import { useState, memo } from 'react';
import { useAuth } from '@mot/auth';
import {
  useStationStatuses,
  useCreateStationStatus,
  useUpdateStationStatus,
  useDeleteStationStatus,
  useSeedDefaultStationStatuses,
  useStationTransitions,
  useCreateStationTransition,
  useUpdateStationTransition,
  useDeleteStationTransition,
  useSeedDefaultTransitions,
} from '../../hooks/useStations';
import type {
  StationStatus,
  StationStatusTransition,
  CreateStationStatusRequest,
  UpdateStationStatusRequest,
  CreateStationStatusTransitionRequest,
  UpdateStationStatusTransitionRequest,
  AutoTriggerEvent,
} from '@mot/types';
import {
  Plus,
  Edit,
  Trash2,
  GripVertical,
  Check,
  X,
  AlertCircle,
  EyeOff,
  Lock,
  Circle,
  CheckCircle,
  Users,
  Sparkles,
  ArrowRight,
  Zap,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { cn, Spinner } from '@mot/ui';

/**
 * StationStatusTab Component
 *
 * Manages custom station statuses for a business:
 * - View all statuses with colors and icons
 * - Create, edit, delete custom statuses
 * - System statuses (is_system=true) cannot be deleted
 * - Configure is_occupied, is_available, is_initial flags
 * - Drag-and-drop reordering (future)
 *
 * Business-level only - statuses are shared across all branches.
 */
export function StationStatusTab() {
  const { businessId } = useAuth();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingStatus, setEditingStatus] = useState<StationStatus | null>(null);
  const [deletingStatus, setDeletingStatus] = useState<StationStatus | null>(null);

  // Transitions state
  const [showTransitions, setShowTransitions] = useState(false);
  const [showCreateTransitionModal, setShowCreateTransitionModal] = useState(false);
  const [editingTransition, setEditingTransition] = useState<StationStatusTransition | null>(null);
  const [deletingTransition, setDeletingTransition] = useState<StationStatusTransition | null>(null);

  // Fetch statuses
  const { data: statuses, isLoading, error } = useStationStatuses(businessId || 0, {
    enabled: !!businessId,
  });

  // Fetch transitions
  const { data: transitions, isLoading: transitionsLoading } = useStationTransitions(businessId || 0, {
    enabled: !!businessId && showTransitions,
  });

  // Status Mutations
  const createMutation = useCreateStationStatus();
  const updateMutation = useUpdateStationStatus();
  const deleteMutation = useDeleteStationStatus();
  const seedMutation = useSeedDefaultStationStatuses();

  // Transition Mutations
  const createTransitionMutation = useCreateStationTransition();
  const updateTransitionMutation = useUpdateStationTransition();
  const deleteTransitionMutation = useDeleteStationTransition();
  const seedTransitionsMutation = useSeedDefaultTransitions();

  const handleCreate = async (data: CreateStationStatusRequest | UpdateStationStatusRequest) => {
    if (!businessId) return;
    try {
      await createMutation.mutateAsync({ businessId, data: data as CreateStationStatusRequest });
      setShowCreateModal(false);
    } catch (error) {
      console.error('Failed to create status:', error);
      alert('Failed to create status. Please try again.');
    }
  };

  const handleUpdate = async (statusId: number, data: CreateStationStatusRequest | UpdateStationStatusRequest) => {
    try {
      await updateMutation.mutateAsync({ statusId, data });
      setEditingStatus(null);
    } catch (error) {
      console.error('Failed to update status:', error);
      alert('Failed to update status. Please try again.');
    }
  };

  const handleDelete = async (statusId: number) => {
    try {
      await deleteMutation.mutateAsync(statusId);
      setDeletingStatus(null);
    } catch (error) {
      console.error('Failed to delete status:', error);
      alert('Failed to delete status. It may be in use by stations.');
    }
  };

  const handleSeedDefaults = async () => {
    if (!businessId) return;
    try {
      await seedMutation.mutateAsync(businessId);
    } catch (error) {
      console.error('Failed to seed defaults:', error);
      alert('Failed to create default statuses.');
    }
  };

  // Transition handlers
  const handleCreateTransition = async (data: CreateStationStatusTransitionRequest | UpdateStationStatusTransitionRequest) => {
    if (!businessId) return;
    try {
      await createTransitionMutation.mutateAsync({ businessId, data: data as CreateStationStatusTransitionRequest });
      setShowCreateTransitionModal(false);
    } catch (error) {
      console.error('Failed to create transition:', error);
      alert('Failed to create transition. Please try again.');
    }
  };

  const handleUpdateTransition = async (transitionId: number, data: CreateStationStatusTransitionRequest | UpdateStationStatusTransitionRequest) => {
    try {
      await updateTransitionMutation.mutateAsync({ transitionId, data });
      setEditingTransition(null);
    } catch (error) {
      console.error('Failed to update transition:', error);
      alert('Failed to update transition. Please try again.');
    }
  };

  const handleDeleteTransition = async (transitionId: number) => {
    try {
      await deleteTransitionMutation.mutateAsync(transitionId);
      setDeletingTransition(null);
    } catch (error) {
      console.error('Failed to delete transition:', error);
      alert('Failed to delete transition.');
    }
  };

  const handleSeedTransitions = async () => {
    if (!businessId) return;
    try {
      await seedTransitionsMutation.mutateAsync(businessId);
    } catch (error) {
      console.error('Failed to seed transitions:', error);
      alert('Failed to create default transitions.');
    }
  };

  // Sort statuses by sort_order
  const sortedStatuses = [...(statuses || [])].sort((a, b) => a.sort_order - b.sort_order);
  const sortedTransitions = [...(transitions || [])].sort((a, b) => a.sort_order - b.sort_order);

  if (!businessId) {
    return (
      <div className="flex items-center justify-center py-12 text-gray-500">
        <AlertCircle className="w-5 h-5 mr-2" />
        Please select a business first.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Station Statuses</h2>
          <p className="text-sm text-gray-500">
            Define custom statuses for your stations (tables, chairs, bays, etc.)
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(!statuses || statuses.length === 0) && (
            <button
              onClick={handleSeedDefaults}
              disabled={seedMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {seedMutation.isPending ? 'Creating...' : 'Create Defaults'}
            </button>
          )}
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Status
          </button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex items-center justify-center py-12 text-red-500">
          <AlertCircle className="w-5 h-5 mr-2" />
          Failed to load statuses. Please try again.
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && sortedStatuses.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
          <Circle className="w-12 h-12 mx-auto text-gray-400 mb-3" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No Statuses Yet</h3>
          <p className="text-gray-500 mb-4">
            Create custom statuses to track the state of your stations.
          </p>
          <button
            onClick={handleSeedDefaults}
            disabled={seedMutation.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            {seedMutation.isPending ? 'Creating...' : 'Create Default Statuses'}
          </button>
        </div>
      )}

      {/* Status List */}
      {!isLoading && !error && sortedStatuses.length > 0 && (
        <div className="space-y-2">
          {sortedStatuses.map((status) => (
            <StatusCard
              key={status.id}
              status={status}
              onEdit={() => setEditingStatus(status)}
              onDelete={() => setDeletingStatus(status)}
            />
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <StatusFormModal
          title="Create Station Status"
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreate}
          isLoading={createMutation.isPending}
        />
      )}

      {/* Edit Modal */}
      {editingStatus && (
        <StatusFormModal
          title="Edit Station Status"
          initialData={editingStatus}
          onClose={() => setEditingStatus(null)}
          onSubmit={(data) => handleUpdate(editingStatus.id, data)}
          isLoading={updateMutation.isPending}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingStatus && (
        <DeleteConfirmModal
          status={deletingStatus}
          onClose={() => setDeletingStatus(null)}
          onConfirm={() => handleDelete(deletingStatus.id)}
          isLoading={deleteMutation.isPending}
        />
      )}

      {/* Transitions Section */}
      <div className="border-t pt-6 mt-6">
        <button
          onClick={() => setShowTransitions(!showTransitions)}
          className="flex items-center justify-between w-full text-left"
        >
          <div>
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <ArrowRight className="w-5 h-5" />
              Status Transitions
            </h2>
            <p className="text-sm text-gray-500">
              Define allowed transitions between statuses and auto-triggers
            </p>
          </div>
          {showTransitions ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>

        {showTransitions && (
          <div className="mt-4 space-y-4">
            {/* Transitions Header */}
            <div className="flex items-center justify-end gap-2">
              {(!transitions || transitions.length === 0) && statuses && statuses.length > 0 && (
                <button
                  onClick={handleSeedTransitions}
                  disabled={seedTransitionsMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {seedTransitionsMutation.isPending ? 'Creating...' : 'Create Defaults'}
                </button>
              )}
              <button
                onClick={() => setShowCreateTransitionModal(true)}
                disabled={!statuses || statuses.length < 2}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                Add Transition
              </button>
            </div>

            {/* Transitions Loading */}
            {transitionsLoading && (
              <div className="flex items-center justify-center py-8">
                <Spinner size="md" />
              </div>
            )}

            {/* Transitions Empty State */}
            {!transitionsLoading && sortedTransitions.length === 0 && (
              <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
                <ArrowRight className="w-10 h-10 mx-auto text-gray-400 mb-2" />
                <h3 className="text-base font-medium text-gray-900 mb-1">No Transitions Defined</h3>
                <p className="text-sm text-gray-500">
                  {statuses && statuses.length >= 2
                    ? 'Create transitions to control how stations can change status.'
                    : 'Create at least 2 statuses first to define transitions.'}
                </p>
              </div>
            )}

            {/* Transitions List */}
            {!transitionsLoading && sortedTransitions.length > 0 && (
              <div className="space-y-2">
                {sortedTransitions.map((transition) => (
                  <TransitionCard
                    key={transition.id}
                    transition={transition}
                    onEdit={() => setEditingTransition(transition)}
                    onDelete={() => setDeletingTransition(transition)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Transition Modal */}
      {showCreateTransitionModal && statuses && (
        <TransitionFormModal
          title="Create Transition"
          statuses={statuses}
          onClose={() => setShowCreateTransitionModal(false)}
          onSubmit={handleCreateTransition}
          isLoading={createTransitionMutation.isPending}
        />
      )}

      {/* Edit Transition Modal */}
      {editingTransition && statuses && (
        <TransitionFormModal
          title="Edit Transition"
          statuses={statuses}
          initialData={editingTransition}
          onClose={() => setEditingTransition(null)}
          onSubmit={(data) => handleUpdateTransition(editingTransition.id, data)}
          isLoading={updateTransitionMutation.isPending}
        />
      )}

      {/* Delete Transition Confirmation */}
      {deletingTransition && (
        <DeleteTransitionConfirmModal
          transition={deletingTransition}
          onClose={() => setDeletingTransition(null)}
          onConfirm={() => handleDeleteTransition(deletingTransition.id)}
          isLoading={deleteTransitionMutation.isPending}
        />
      )}
    </div>
  );
}

// ============================================
// Status Card Component
// ============================================

interface StatusCardProps {
  status: StationStatus;
  onEdit: () => void;
  onDelete: () => void;
}

const StatusCard = memo(function StatusCard({ status, onEdit, onDelete }: StatusCardProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between p-4 bg-white border rounded-lg',
        status.is_active ? 'border-gray-200' : 'border-gray-200 opacity-60'
      )}
    >
      <div className="flex items-center gap-4">
        {/* Drag Handle (future) */}
        <GripVertical className="w-5 h-5 text-gray-400 cursor-grab" />

        {/* Color Indicator */}
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: status.color || '#94a3b8' }}
        >
          {status.icon ? (
            <span className="text-white text-sm">{status.icon}</span>
          ) : (
            <Circle className="w-4 h-4 text-white" />
          )}
        </div>

        {/* Status Info */}
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-900">{status.display_name}</span>
            {status.is_system && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                <Lock className="w-3 h-3" />
                System
              </span>
            )}
            {status.is_initial && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                <CheckCircle className="w-3 h-3" />
                Initial
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span className="text-xs text-gray-400">{status.name}</span>
            {status.is_occupied && (
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3" />
                Occupied
              </span>
            )}
            {status.is_available && (
              <span className="inline-flex items-center gap-1">
                <Check className="w-3 h-3" />
                Available
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={onEdit}
          aria-label="Edit status"
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Edit className="w-4 h-4" />
        </button>
        {!status.is_system && (
          <button
            onClick={onDelete}
            aria-label="Delete status"
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
});

// ============================================
// Status Form Modal
// ============================================

const PRESET_COLORS = [
  '#22c55e', // green
  '#3b82f6', // blue
  '#eab308', // yellow
  '#f97316', // orange
  '#ef4444', // red
  '#8b5cf6', // purple
  '#06b6d4', // cyan
  '#64748b', // slate
];

interface StatusFormModalProps {
  title: string;
  initialData?: StationStatus;
  onClose: () => void;
  onSubmit: (_data: CreateStationStatusRequest | UpdateStationStatusRequest) => void;
  isLoading: boolean;
}

const StatusFormModal = memo(function StatusFormModal({ title, initialData, onClose, onSubmit, isLoading }: StatusFormModalProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [displayName, setDisplayName] = useState(initialData?.display_name || '');
  const [color, setColor] = useState(initialData?.color || '#64748b');
  const [icon, setIcon] = useState(initialData?.icon || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [isOccupied, setIsOccupied] = useState(initialData?.is_occupied || false);
  const [isAvailable, setIsAvailable] = useState(initialData?.is_available || false);
  const [isInitial, setIsInitial] = useState(initialData?.is_initial || false);
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: CreateStationStatusRequest | UpdateStationStatusRequest = {
      name: name.toLowerCase().replace(/\s+/g, '_'),
      display_name: displayName,
      color,
      icon: icon || undefined,
      description: description || undefined,
      is_occupied: isOccupied,
      is_available: isAvailable,
      is_initial: isInitial,
    };
    if (initialData) {
      (data as UpdateStationStatusRequest).is_active = isActive;
    }
    onSubmit(data);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Display Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Display Name *
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (!initialData) {
                  setName(e.target.value.toLowerCase().replace(/\s+/g, '_'));
                }
              }}
              placeholder="e.g., Occupied"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Internal Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Internal Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
              placeholder="e.g., occupied"
              required
              disabled={initialData?.is_system}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 mt-1">Used internally. Lowercase, no spaces.</p>
          </div>

          {/* Color Picker */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Color
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    'w-8 h-8 rounded-lg transition-transform',
                    color === c ? 'ring-2 ring-offset-2 ring-primary-500 scale-110' : ''
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-8 h-8 rounded-lg cursor-pointer border-0"
              />
            </div>
          </div>

          {/* Icon (optional) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Icon (optional)
            </label>
            <input
              type="text"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="e.g., 🍽️ or emoji"
              maxLength={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this status mean?"
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Flags */}
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isOccupied}
                onChange={(e) => setIsOccupied(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">Is Occupied</span>
                <p className="text-xs text-gray-500">Station is in use by a customer</p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">Is Available</span>
                <p className="text-xs text-gray-500">Station can accept new sessions</p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isInitial}
                onChange={(e) => setIsInitial(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">Is Initial</span>
                <p className="text-xs text-gray-500">Default status for new stations</p>
              </div>
            </label>

            {initialData && (
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-700">Active</span>
                  <p className="text-xs text-gray-500">Show in status selection lists</p>
                </div>
              </label>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !name || !displayName}
              className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : initialData ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

// ============================================
// Delete Confirmation Modal
// ============================================

interface DeleteConfirmModalProps {
  status: StationStatus;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}

const DeleteConfirmModal = memo(function DeleteConfirmModal({ status, onClose, onConfirm, isLoading }: DeleteConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4">
        <div className="p-6 text-center">
          <div className="w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <Trash2 className="w-6 h-6 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Status</h3>
          <p className="text-gray-500 mb-4">
            Are you sure you want to delete <strong>{status.display_name}</strong>? Stations using this status will need to be updated.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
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

// ============================================
// Transition Card Component
// ============================================

interface TransitionCardProps {
  transition: StationStatusTransition;
  onEdit: () => void;
  onDelete: () => void;
}

const TransitionCard = memo(function TransitionCard({ transition, onEdit, onDelete }: TransitionCardProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between p-3 bg-white border rounded-lg',
        transition.is_active ? 'border-gray-200' : 'border-gray-200 opacity-60'
      )}
    >
      <div className="flex items-center gap-3">
        {/* From Status */}
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: transition.from_status?.color || '#9CA3AF' }}
          />
          <span className="text-sm font-medium">{transition.from_status?.display_name || 'Unknown'}</span>
        </div>

        {/* Arrow */}
        <ArrowRight className="w-4 h-4 text-gray-400" />

        {/* To Status */}
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: transition.to_status?.color || '#9CA3AF' }}
          />
          <span className="text-sm font-medium">{transition.to_status?.display_name || 'Unknown'}</span>
        </div>

        {/* Name */}
        {transition.name && (
          <span className="text-xs text-gray-500 ml-2">({transition.name})</span>
        )}

        {/* Badges */}
        <div className="flex items-center gap-1 ml-2">
          {transition.auto_trigger_event && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-yellow-100 text-yellow-700 rounded">
              <Zap className="w-3 h-3" />
              {transition.auto_trigger_event}
            </span>
          )}
          {transition.requires_confirmation && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-orange-100 text-orange-700 rounded">
              <AlertCircle className="w-3 h-3" />
              Confirm
            </span>
          )}
          {!transition.is_active && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded">
              <EyeOff className="w-3 h-3" />
              Inactive
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1">
        <button
          onClick={onEdit}
          aria-label="Edit transition"
          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={onDelete}
          aria-label="Delete transition"
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});


// ============================================
// Transition Form Modal
// ============================================

const AUTO_TRIGGER_OPTIONS: { value: AutoTriggerEvent; label: string }[] = [
  { value: 'session_start', label: 'Session Start' },
  { value: 'session_end', label: 'Session End' },
  { value: 'order_placed', label: 'Order Placed' },
  { value: 'order_completed', label: 'Order Completed' },
  { value: 'payment_received', label: 'Payment Received' },
  { value: 'manual_clean', label: 'Manual Clean' },
];

interface TransitionFormModalProps {
  title: string;
  statuses: StationStatus[];
  initialData?: StationStatusTransition;
  onClose: () => void;
  onSubmit: (_data: CreateStationStatusTransitionRequest | UpdateStationStatusTransitionRequest) => void;
  isLoading: boolean;
}

const TransitionFormModal = memo(function TransitionFormModal({ title, statuses, initialData, onClose, onSubmit, isLoading }: TransitionFormModalProps) {
  const [fromStatusId, setFromStatusId] = useState<number>(initialData?.from_status_id || 0);
  const [toStatusId, setToStatusId] = useState<number>(initialData?.to_status_id || 0);
  const [name, setName] = useState(initialData?.name || '');
  const [requiresConfirmation, setRequiresConfirmation] = useState(initialData?.requires_confirmation || false);
  const [autoTriggerEvent, setAutoTriggerEvent] = useState<AutoTriggerEvent | ''>(initialData?.auto_trigger_event || '');
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (initialData) {
      // Update
      onSubmit({
        name: name || undefined,
        requires_confirmation: requiresConfirmation,
        auto_trigger_event: autoTriggerEvent || undefined,
        is_active: isActive,
      });
    } else {
      // Create
      onSubmit({
        from_status_id: fromStatusId,
        to_status_id: toStatusId,
        name: name || undefined,
        requires_confirmation: requiresConfirmation,
        auto_trigger_event: autoTriggerEvent || undefined,
      });
    }
  };

  const sortedStatuses = [...statuses].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* From Status */}
            {!initialData && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">From Status *</label>
                <select
                  value={fromStatusId}
                  onChange={(e) => setFromStatusId(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required
                >
                  <option value={0}>Select status...</option>
                  {sortedStatuses.map((s) => (
                    <option key={s.id} value={s.id}>{s.display_name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* To Status */}
            {!initialData && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">To Status *</label>
                <select
                  value={toStatusId}
                  onChange={(e) => setToStatusId(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required
                >
                  <option value={0}>Select status...</option>
                  {sortedStatuses.filter(s => s.id !== fromStatusId).map((s) => (
                    <option key={s.id} value={s.id}>{s.display_name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name (optional)</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Start Session"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            {/* Auto Trigger */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Auto Trigger Event</label>
              <select
                value={autoTriggerEvent}
                onChange={(e) => setAutoTriggerEvent(e.target.value as AutoTriggerEvent | '')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">None (manual only)</option>
                {AUTO_TRIGGER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Automatically trigger this transition when the event occurs
              </p>
            </div>

            {/* Requires Confirmation */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={requiresConfirmation}
                onChange={(e) => setRequiresConfirmation(e.target.checked)}
                className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">Requires confirmation</span>
            </label>

            {/* Is Active (edit only) */}
            {initialData && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Active</span>
              </label>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading || (!initialData && (!fromStatusId || !toStatusId))}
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
// Delete Transition Confirmation Modal
// ============================================

interface DeleteTransitionConfirmModalProps {
  transition: StationStatusTransition;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}

const DeleteTransitionConfirmModal = memo(function DeleteTransitionConfirmModal({ transition, onClose, onConfirm, isLoading }: DeleteTransitionConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4">
        <div className="p-6 text-center">
          <div className="w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <Trash2 className="w-6 h-6 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Transition</h3>
          <p className="text-gray-500 mb-4">
            Are you sure you want to delete the transition from{' '}
            <strong>{transition.from_status?.display_name}</strong> to{' '}
            <strong>{transition.to_status?.display_name}</strong>?
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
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