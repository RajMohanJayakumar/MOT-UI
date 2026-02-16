'use client';

import { useState } from 'react';
import { useAuth } from '@mot/auth';
import { Plus, Search, Tag as TagIcon, Edit, Trash2, Download, ChevronDown, ChevronRight, Palette } from 'lucide-react';
import {
  useServiceTags,
  useCreateServiceTag,
  useUpdateServiceTag,
  useDeleteServiceTag,
} from '../../hooks/useServices';
import {
  useLabelGroups,
  useCreateLabelGroup,
  useUpdateLabelGroup,
  useDeleteLabelGroup,
  useLabels,
  useCreateLabel,
  useUpdateLabel,
  useDeleteLabel,
  LabelGroup,
  Label,
} from '../../hooks/useBusinessMenu';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';

interface TagsTabProps {
  branchId?: number;
}

/**
 * TagsTab Component
 *
 * Common tags management for both services and orders
 * Tags are shared across services and orders
 */
export function TagsTab({ branchId }: TagsTabProps) {
  const { businessId } = useAuth();
  const isBranchContext = !!branchId;

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedTag, setSelectedTag] = useState<any>(null);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#3B82F6');

  // Fetch data - branch-specific or business-level
  const { data: tags, isLoading } = useServiceTags(businessId ?? 0, { enabled: !!businessId, branchId });
  // Also fetch business tags for import in branch context
  const { data: businessTags } = useServiceTags(businessId ?? 0, {
    enabled: isBranchContext && !!businessId,
  });

  // Mutations
  const createTagMutation = useCreateServiceTag();
  const updateTagMutation = useUpdateServiceTag();
  const deleteTagMutation = useDeleteServiceTag();

  // Filter tags based on search
  const filteredTags = (tags || []).filter((tag: any) =>
    tag.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Available business tags for import (not already imported)
  const availableForImport = (businessTags || []).filter((bt: any) =>
    !tags?.some((t: any) => t.parent_tag_id === bt.id)
  );

  // Handle create tag
  const handleCreateTag = async () => {
    if (!businessId || !newTagName.trim()) return;

    await createTagMutation.mutateAsync({
      business_id: businessId,
      branch_id: isBranchContext ? branchId : undefined,
      name: newTagName.trim(),
      tag_type: 'custom', // Required by backend - using 'custom' as default
      color: newTagColor,
      applies_to: 'service,order', // Tags are always common for both services and orders
    });

    setNewTagName('');
    setNewTagColor('#3B82F6');
    setShowCreateModal(false);
  };

  // Handle update tag
  const handleUpdateTag = async () => {
    if (!selectedTag || !businessId) return;

    await updateTagMutation.mutateAsync({
      tagId: selectedTag.id,
      data: {
        name: newTagName.trim(),
        color: newTagColor,
        applies_to: 'service,order', // Tags are always common for both services and orders
      },
    });

    setSelectedTag(null);
    setNewTagName('');
    setNewTagColor('#3B82F6');
    setShowEditModal(false);
  };

  // Handle delete tag
  const handleDeleteTag = async () => {
    if (!selectedTag || !businessId) return;

    await deleteTagMutation.mutateAsync({
      tagId: selectedTag.id,
      businessId,
    });

    setShowDeleteModal(false);
    setSelectedTag(null);
  };

  // Handle import from business
  const handleImportTag = async (tag: any) => {
    if (!businessId || !branchId) return;

    await createTagMutation.mutateAsync({
      business_id: businessId,
      branch_id: branchId,
      parent_tag_id: tag.id,
      name: tag.name,
      tag_type: tag.tag_type || 'custom', // Required by backend
      color: tag.color,
      applies_to: tag.applies_to || 'service,order',
    });

    setShowImportModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header with Search and Create Button */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Tags</h3>
          <p className="text-sm text-gray-500">Tags can be used for both services and orders</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div className="flex gap-2">
            {/* Import Button (branch context only) */}
            {isBranchContext && availableForImport.length > 0 && (
              <button
                onClick={() => setShowImportModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors min-h-touch"
              >
                <Download className="w-5 h-5" />
                <span className="hidden sm:inline">Import</span>
              </button>
            )}

            {/* Create Button */}
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors min-h-touch"
            >
              <Plus className="w-5 h-5" />
              <span>Add Tag</span>
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredTags.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <TagIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No tags found</h3>
          <p className="text-gray-600 mb-6">
            {searchQuery
              ? 'Try adjusting your search'
              : 'Create tags to organize your services and orders'}
          </p>
          {!searchQuery && (
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Tag
              </button>
              {isBranchContext && availableForImport.length > 0 && (
                <button
                  onClick={() => setShowImportModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <Download className="w-5 h-5" />
                  Import from Business
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tags Grid */}
      {!isLoading && filteredTags.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredTags.map((tag: any) => (
            <div
              key={tag.id}
              className="group relative bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: tag.color || '#6B7280' }}
                  />
                  <div className="min-w-0">
                    <div className="font-medium text-gray-900 truncate">{tag.name}</div>
                    {tag.parent_tag_id && (
                      <span className="text-xs text-blue-600">Imported from business</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => {
                      setSelectedTag(tag);
                      setNewTagName(tag.name);
                      setNewTagColor(tag.color || '#3B82F6');
                      setShowEditModal(true);
                    }}
                    className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors"
                    title="Edit tag"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setSelectedTag(tag);
                      setShowDeleteModal(true);
                    }}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    title="Delete tag"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Tag Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Tag</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Enter tag name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <input
                  type="color"
                  value={newTagColor}
                  onChange={(e) => setNewTagColor(e.target.value)}
                  className="w-full h-10 rounded-lg cursor-pointer"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setShowCreateModal(false); setNewTagName(''); setNewTagColor('#3B82F6'); }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTag}
                disabled={!newTagName.trim() || createTagMutation.isPending}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {createTagMutation.isPending ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Tag Modal */}
      {showEditModal && selectedTag && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Tag</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <input
                  type="color"
                  value={newTagColor}
                  onChange={(e) => setNewTagColor(e.target.value)}
                  className="w-full h-10 rounded-lg cursor-pointer"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setShowEditModal(false); setSelectedTag(null); }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateTag}
                disabled={!newTagName.trim() || updateTagMutation.isPending}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {updateTagMutation.isPending ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Tag Modal */}
      {showDeleteModal && selectedTag && (
        <DeleteConfirmationModal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setSelectedTag(null);
          }}
          onConfirm={handleDeleteTag}
          title="Delete Tag"
          message={`Are you sure you want to delete "${selectedTag.name}"? This action cannot be undone.`}
          itemName={selectedTag.name}
        />
      )}

      {/* Import from Business Modal */}
      {showImportModal && isBranchContext && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Import Tag from Business</h3>
            <p className="text-sm text-gray-500 mb-4">
              Select a tag to import. A copy will be created for this branch that you can customize.
            </p>
            {availableForImport.length === 0 ? (
              <p className="text-gray-500 text-center py-4">All business tags have already been imported.</p>
            ) : (
              <div className="space-y-2">
                {availableForImport.map((tag: any) => (
                  <button
                    key={tag.id}
                    onClick={() => handleImportTag(tag)}
                    disabled={createTagMutation.isPending}
                    className="w-full text-left p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors flex items-center gap-3 disabled:opacity-50"
                  >
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: tag.color || '#3B82F6' }}
                    />
                    <span className="font-medium text-gray-900">{tag.name}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex justify-end mt-6">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// LABELS TAB - Generic Label System for Items (Diet, Allergen, etc.)
// ============================================================================

interface LabelsTabProps {
  branchId?: number;
}

/**
 * LabelsTab Component
 *
 * Generic label system for categorizing items (e.g., VEG, NON_VEG, VEGAN, allergens, etc.)
 * Labels are organized into groups (e.g., DIET, ALLERGEN, SPICE_LEVEL)
 */
export function LabelsTab({ branchId: _branchId }: LabelsTabProps) {
  const { businessId } = useAuth();

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<number>>(new Set());
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showEditGroupModal, setShowEditGroupModal] = useState(false);
  const [showDeleteGroupModal, setShowDeleteGroupModal] = useState(false);
  const [showCreateLabelModal, setShowCreateLabelModal] = useState(false);
  const [showEditLabelModal, setShowEditLabelModal] = useState(false);
  const [showDeleteLabelModal, setShowDeleteLabelModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<LabelGroup | null>(null);
  const [selectedLabel, setSelectedLabel] = useState<Label | null>(null);

  // Form state for group
  const [groupForm, setGroupForm] = useState({
    code: '',
    name: '',
    description: '',
    selection_mode: 'single' as 'single' | 'multiple',
    applies_to: 'item',
    is_visible_to_customer: true,
  });

  // Form state for label
  const [labelForm, setLabelForm] = useState({
    code: '',
    name: '',
    short_name: '',
    icon: '',
    color: '#6366F1',
  });

  // Fetch data
  const { data: labelGroups, isLoading: groupsLoading } = useLabelGroups(businessId ?? undefined);
  // Note: labelsData is fetched per-group in LabelGroupCard component
  void useLabels(businessId ?? undefined, selectedGroup?.id);

  // Mutations
  const createGroupMutation = useCreateLabelGroup();
  const updateGroupMutation = useUpdateLabelGroup();
  const deleteGroupMutation = useDeleteLabelGroup();
  const createLabelMutation = useCreateLabel();
  const updateLabelMutation = useUpdateLabel();
  const deleteLabelMutation = useDeleteLabel();

  // Filter groups based on search
  const filteredGroups = (labelGroups || []).filter((group: LabelGroup) =>
    group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Toggle group expansion
  const toggleGroup = (groupId: number) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  // Handle create group
  const handleCreateGroup = async () => {
    if (!businessId || !groupForm.code.trim() || !groupForm.name.trim()) return;

    await createGroupMutation.mutateAsync({
      businessId,
      data: {
        code: groupForm.code.trim().toUpperCase(),
        name: groupForm.name.trim(),
        description: groupForm.description.trim() || undefined,
        selection_mode: groupForm.selection_mode,
        applies_to: groupForm.applies_to,
        is_visible_to_customer: groupForm.is_visible_to_customer,
      },
    });

    resetGroupForm();
    setShowCreateGroupModal(false);
  };

  // Handle update group
  const handleUpdateGroup = async () => {
    if (!businessId || !selectedGroup || !groupForm.name.trim()) return;

    await updateGroupMutation.mutateAsync({
      businessId,
      groupId: selectedGroup.id,
      data: {
        name: groupForm.name.trim(),
        description: groupForm.description.trim() || undefined,
        selection_mode: groupForm.selection_mode,
        applies_to: groupForm.applies_to,
        is_visible_to_customer: groupForm.is_visible_to_customer,
      },
    });

    resetGroupForm();
    setSelectedGroup(null);
    setShowEditGroupModal(false);
  };

  // Handle delete group
  const handleDeleteGroup = async () => {
    if (!businessId || !selectedGroup) return;

    await deleteGroupMutation.mutateAsync({
      businessId,
      groupId: selectedGroup.id,
    });

    setShowDeleteGroupModal(false);
    setSelectedGroup(null);
  };

  // Handle create label
  const handleCreateLabel = async () => {
    if (!businessId || !selectedGroup || !labelForm.code.trim() || !labelForm.name.trim()) return;

    await createLabelMutation.mutateAsync({
      businessId,
      groupId: selectedGroup.id,
      data: {
        code: labelForm.code.trim().toUpperCase(),
        name: labelForm.name.trim(),
        short_name: labelForm.short_name.trim() || undefined,
        icon: labelForm.icon.trim() || undefined,
        color: labelForm.color,
      },
    });

    resetLabelForm();
    setShowCreateLabelModal(false);
  };

  // Handle update label
  const handleUpdateLabel = async () => {
    if (!businessId || !selectedLabel || !labelForm.name.trim()) return;

    await updateLabelMutation.mutateAsync({
      businessId,
      labelId: selectedLabel.id,
      data: {
        name: labelForm.name.trim(),
        short_name: labelForm.short_name.trim() || undefined,
        icon: labelForm.icon.trim() || undefined,
        color: labelForm.color,
      },
    });

    resetLabelForm();
    setSelectedLabel(null);
    setShowEditLabelModal(false);
  };

  // Handle delete label
  const handleDeleteLabel = async () => {
    if (!businessId || !selectedLabel) return;

    await deleteLabelMutation.mutateAsync({
      businessId,
      labelId: selectedLabel.id,
    });

    setShowDeleteLabelModal(false);
    setSelectedLabel(null);
  };

  // Reset forms
  const resetGroupForm = () => {
    setGroupForm({
      code: '',
      name: '',
      description: '',
      selection_mode: 'single',
      applies_to: 'item',
      is_visible_to_customer: true,
    });
  };

  const resetLabelForm = () => {
    setLabelForm({
      code: '',
      name: '',
      short_name: '',
      icon: '',
      color: '#6366F1',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Item Labels</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Organize items with labels like Diet Type, Allergens, Spice Level, etc.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search label groups..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          {/* Create Group Button */}
          <button
            onClick={() => setShowCreateGroupModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors min-h-touch"
          >
            <Plus className="w-5 h-5" />
            <span>Add Group</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {groupsLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )}

      {/* Empty State */}
      {!groupsLoading && filteredGroups.length === 0 && (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
          <Palette className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No label groups found</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {searchQuery
              ? 'Try adjusting your search'
              : 'Create label groups to categorize your items (e.g., Diet Type, Allergens)'}
          </p>
          {!searchQuery && (
            <button
              onClick={() => setShowCreateGroupModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Label Group
            </button>
          )}
        </div>
      )}

      {/* Label Groups List */}
      {!groupsLoading && filteredGroups.length > 0 && (
        <div className="space-y-3">
          {filteredGroups.map((group: LabelGroup) => (
            <LabelGroupCard
              key={group.id}
              group={group}
              isExpanded={expandedGroups.has(group.id)}
              onToggle={() => toggleGroup(group.id)}
              onEdit={() => {
                setSelectedGroup(group);
                setGroupForm({
                  code: group.code,
                  name: group.name,
                  description: group.description || '',
                  selection_mode: group.selection_mode,
                  applies_to: group.applies_to,
                  is_visible_to_customer: group.is_visible_to_customer,
                });
                setShowEditGroupModal(true);
              }}
              onDelete={() => {
                setSelectedGroup(group);
                setShowDeleteGroupModal(true);
              }}
              onAddLabel={() => {
                setSelectedGroup(group);
                resetLabelForm();
                setShowCreateLabelModal(true);
              }}
              onEditLabel={(label: Label) => {
                setSelectedGroup(group);
                setSelectedLabel(label);
                setLabelForm({
                  code: label.code,
                  name: label.name,
                  short_name: label.short_name || '',
                  icon: label.icon || '',
                  color: label.color || '#6366F1',
                });
                setShowEditLabelModal(true);
              }}
              onDeleteLabel={(label: Label) => {
                setSelectedLabel(label);
                setShowDeleteLabelModal(true);
              }}
              businessId={businessId ?? 0}
            />
          ))}
        </div>
      )}

      {/* Create Group Modal */}
      {showCreateGroupModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Create Label Group</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Code</label>
                <input
                  type="text"
                  value={groupForm.code}
                  onChange={(e) => setGroupForm({ ...groupForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., DIET, ALLERGEN"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                <input
                  type="text"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., Diet Type"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <input
                  type="text"
                  value={groupForm.description}
                  onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                  placeholder="Optional description"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Selection Mode</label>
                <select
                  value={groupForm.selection_mode}
                  onChange={(e) => setGroupForm({ ...groupForm, selection_mode: e.target.value as 'single' | 'multiple' })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                >
                  <option value="single">Single (one label per item)</option>
                  <option value="multiple">Multiple (many labels per item)</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="visible_to_customer"
                  checked={groupForm.is_visible_to_customer}
                  onChange={(e) => setGroupForm({ ...groupForm, is_visible_to_customer: e.target.checked })}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="visible_to_customer" className="text-sm text-gray-700 dark:text-gray-300">
                  Visible to customers
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setShowCreateGroupModal(false); resetGroupForm(); }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateGroup}
                disabled={!groupForm.code.trim() || !groupForm.name.trim() || createGroupMutation.isPending}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {createGroupMutation.isPending ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Group Modal */}
      {showEditGroupModal && selectedGroup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Edit Label Group</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Code</label>
                <input
                  type="text"
                  value={groupForm.code}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                <input
                  type="text"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <input
                  type="text"
                  value={groupForm.description}
                  onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Selection Mode</label>
                <select
                  value={groupForm.selection_mode}
                  onChange={(e) => setGroupForm({ ...groupForm, selection_mode: e.target.value as 'single' | 'multiple' })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                >
                  <option value="single">Single (one label per item)</option>
                  <option value="multiple">Multiple (many labels per item)</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="edit_visible_to_customer"
                  checked={groupForm.is_visible_to_customer}
                  onChange={(e) => setGroupForm({ ...groupForm, is_visible_to_customer: e.target.checked })}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="edit_visible_to_customer" className="text-sm text-gray-700 dark:text-gray-300">
                  Visible to customers
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setShowEditGroupModal(false); setSelectedGroup(null); resetGroupForm(); }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateGroup}
                disabled={!groupForm.name.trim() || updateGroupMutation.isPending}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {updateGroupMutation.isPending ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Group Modal */}
      {showDeleteGroupModal && selectedGroup && (
        <DeleteConfirmationModal
          isOpen={showDeleteGroupModal}
          onClose={() => { setShowDeleteGroupModal(false); setSelectedGroup(null); }}
          onConfirm={handleDeleteGroup}
          title="Delete Label Group"
          message={`Are you sure you want to delete "${selectedGroup.name}"? All labels in this group will also be deleted.`}
          itemName={selectedGroup.name}
        />
      )}

      {/* Create Label Modal */}
      {showCreateLabelModal && selectedGroup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Add Label to {selectedGroup.name}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Code</label>
                <input
                  type="text"
                  value={labelForm.code}
                  onChange={(e) => setLabelForm({ ...labelForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., VEG, NON_VEG"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                <input
                  type="text"
                  value={labelForm.name}
                  onChange={(e) => setLabelForm({ ...labelForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., Vegetarian"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Short Name (for badges)</label>
                <input
                  type="text"
                  value={labelForm.short_name}
                  onChange={(e) => setLabelForm({ ...labelForm, short_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., Veg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Icon (emoji)</label>
                <input
                  type="text"
                  value={labelForm.icon}
                  onChange={(e) => setLabelForm({ ...labelForm, icon: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., 🥬"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={labelForm.color}
                    onChange={(e) => setLabelForm({ ...labelForm, color: e.target.value })}
                    className="w-12 h-10 rounded-lg cursor-pointer border border-gray-300"
                  />
                  <input
                    type="text"
                    value={labelForm.color}
                    onChange={(e) => setLabelForm({ ...labelForm, color: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                    placeholder="#6366F1"
                  />
                </div>
              </div>
              {/* Preview */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Preview</label>
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: labelForm.color ? `${labelForm.color}20` : '#6366f120',
                    color: labelForm.color || '#6366f1',
                    border: `1px solid ${labelForm.color || '#6366f1'}40`,
                  }}
                >
                  {labelForm.icon && <span className="text-sm">{labelForm.icon}</span>}
                  {labelForm.short_name || labelForm.name || 'Label'}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setShowCreateLabelModal(false); setSelectedGroup(null); resetLabelForm(); }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateLabel}
                disabled={!labelForm.code.trim() || !labelForm.name.trim() || createLabelMutation.isPending}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {createLabelMutation.isPending ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Label Modal */}
      {showEditLabelModal && selectedLabel && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Edit Label</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Code</label>
                <input
                  type="text"
                  value={labelForm.code}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                <input
                  type="text"
                  value={labelForm.name}
                  onChange={(e) => setLabelForm({ ...labelForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Short Name</label>
                <input
                  type="text"
                  value={labelForm.short_name}
                  onChange={(e) => setLabelForm({ ...labelForm, short_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Icon</label>
                <input
                  type="text"
                  value={labelForm.icon}
                  onChange={(e) => setLabelForm({ ...labelForm, icon: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={labelForm.color}
                    onChange={(e) => setLabelForm({ ...labelForm, color: e.target.value })}
                    className="w-12 h-10 rounded-lg cursor-pointer border border-gray-300"
                  />
                  <input
                    type="text"
                    value={labelForm.color}
                    onChange={(e) => setLabelForm({ ...labelForm, color: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
              {/* Preview */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Preview</label>
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: labelForm.color ? `${labelForm.color}20` : '#6366f120',
                    color: labelForm.color || '#6366f1',
                    border: `1px solid ${labelForm.color || '#6366f1'}40`,
                  }}
                >
                  {labelForm.icon && <span className="text-sm">{labelForm.icon}</span>}
                  {labelForm.short_name || labelForm.name || 'Label'}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setShowEditLabelModal(false); setSelectedLabel(null); resetLabelForm(); }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateLabel}
                disabled={!labelForm.name.trim() || updateLabelMutation.isPending}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {updateLabelMutation.isPending ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Label Modal */}
      {showDeleteLabelModal && selectedLabel && (
        <DeleteConfirmationModal
          isOpen={showDeleteLabelModal}
          onClose={() => { setShowDeleteLabelModal(false); setSelectedLabel(null); }}
          onConfirm={handleDeleteLabel}
          title="Delete Label"
          message={`Are you sure you want to delete "${selectedLabel.name}"? This will remove the label from all items.`}
          itemName={selectedLabel.name}
        />
      )}
    </div>
  );
}

// ============================================================================
// Label Group Card Component
// ============================================================================

interface LabelGroupCardProps {
  group: LabelGroup;
  isExpanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddLabel: () => void;
  onEditLabel: (_label: Label) => void;
  onDeleteLabel: (_label: Label) => void;
  businessId: number;
}

function LabelGroupCard({
  group,
  isExpanded,
  onToggle,
  onEdit,
  onDelete,
  onAddLabel,
  onEditLabel,
  onDeleteLabel,
  businessId,
}: LabelGroupCardProps) {
  const { data: labels, isLoading } = useLabels(businessId, group.id);

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      {/* Group Header */}
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
          {isExpanded ? (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronRight className="w-5 h-5 text-gray-400" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900 dark:text-white">{group.name}</span>
              <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                {group.code}
              </span>
              <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded">
                {group.selection_mode}
              </span>
            </div>
            {group.description && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{group.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={onAddLabel}
            className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
            title="Add label"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={onEdit}
            className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
            title="Edit group"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
            title="Delete group"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Labels List */}
      {isExpanded && (
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800/50">
          {isLoading ? (
            <div className="flex items-center justify-center py-4">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600"></div>
            </div>
          ) : !labels || labels.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">No labels in this group</p>
              <button
                onClick={onAddLabel}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                + Add first label
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {labels.map((label: Label) => (
                <div
                  key={label.id}
                  className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:shadow-sm transition-shadow"
                >
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: label.color ? `${label.color}20` : '#6366f120',
                      color: label.color || '#6366f1',
                      border: `1px solid ${label.color || '#6366f1'}40`,
                    }}
                  >
                    {label.icon && <span>{label.icon}</span>}
                    {label.short_name || label.name}
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">{label.name}</span>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-1">
                    <button
                      onClick={() => onEditLabel(label)}
                      className="p-0.5 text-gray-400 hover:text-primary-600 rounded"
                      title="Edit"
                    >
                      <Edit className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onDeleteLabel(label)}
                      className="p-0.5 text-gray-400 hover:text-red-600 rounded"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
