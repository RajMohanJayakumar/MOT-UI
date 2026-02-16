'use client';

import { useState, memo } from 'react';
import { useAuth } from '@mot/auth';
import { cn, Spinner } from '@mot/ui';
import {
  Plus,
  Pencil,
  Trash2,
  Percent,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  AlertCircle,
} from 'lucide-react';
import { useTaxGroups, useCreateTaxGroup, useUpdateTaxGroup, useDeleteTaxGroup } from '../../hooks/useTax';
import type { TaxGroup, TaxComponent, CreateTaxGroupRequest } from '@mot/api-client';

/**
 * TaxSettingsTab Component
 *
 * Manages tax rates for the business:
 * - Tax Rates: Define tax rates with optional components (e.g., GST with CGST/SGST breakdown)
 *
 * Features:
 * - Create, edit, delete tax rates
 * - View tax components breakdown
 * - Set default tax rate for new items
 */
interface TaxSettingsTabProps {
  branchId?: number;
}

export function TaxSettingsTab({ branchId: _branchId }: TaxSettingsTabProps) {
  const { businessId } = useAuth();

  if (!businessId) {
    return (
      <div className="text-center py-8 text-text-muted">
        No business selected
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Tax Rates</h2>
          <p className="text-sm text-text-muted">
            Configure tax rates for your services and products
          </p>
        </div>
      </div>

      {/* Tax Rates Content */}
      <TaxRatesSection businessId={businessId} />
    </div>
  );
}

// ============================================
// TAX RATES SECTION
// ============================================

const TaxRatesSection = memo(function TaxRatesSection({ businessId }: { businessId: number }) {
  const { data: taxGroups, isLoading } = useTaxGroups(businessId);
  const updateMutation = useUpdateTaxGroup();
  const deleteMutation = useDeleteTaxGroup();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<TaxGroup | null>(null);
  const [expandedGroupId, setExpandedGroupId] = useState<number | null>(null);

  const handleDelete = async (groupId: number) => {
    if (!confirm('Are you sure you want to delete this tax rate?')) return;
    try {
      await deleteMutation.mutateAsync({ businessId, groupId });
    } catch (error) {
      console.error('Failed to delete tax rate:', error);
    }
  };

  const handleSetDefault = async (group: TaxGroup) => {
    try {
      await updateMutation.mutateAsync({
        businessId,
        groupId: group.id,
        data: { is_default: true },
      });
    } catch (error) {
      console.error('Failed to set default tax rate:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Create Button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-muted">
          Define tax rates with optional component breakdown (e.g., GST with CGST/SGST split)
        </p>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Add Tax Rate
        </button>
      </div>

      {/* Tax Rates List */}
      {(!taxGroups || taxGroups.length === 0) ? (
        <EmptyState
          icon={Percent}
          title="No tax rates yet"
          description="Create your first tax rate to start applying taxes to services and products"
          actionLabel="Create Tax Rate"
          onAction={() => setShowCreateModal(true)}
        />
      ) : (
        <div className="space-y-3">
          {taxGroups.map((group) => (
            <TaxGroupCard
              key={group.id}
              group={group}
              isExpanded={expandedGroupId === group.id}
              onToggleExpand={() => setExpandedGroupId(expandedGroupId === group.id ? null : group.id)}
              onEdit={() => setEditingGroup(group)}
              onDelete={() => handleDelete(group.id)}
              onSetDefault={() => handleSetDefault(group)}
            />
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {(showCreateModal || editingGroup) && (
        <TaxGroupModal
          businessId={businessId}
          group={editingGroup}
          onClose={() => {
            setShowCreateModal(false);
            setEditingGroup(null);
          }}
        />
      )}
    </div>
  );
});

// ============================================
// TAX GROUP CARD
// ============================================

const TaxGroupCard = memo(function TaxGroupCard({
  group,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  group: TaxGroup;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}) {
  const components = group.components || [];

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden" data-testid={`tax-group-${group.id}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center',
            group.tax_type === 'inclusive' ? 'bg-green-100' : 'bg-blue-100'
          )}>
            <Percent className={cn(
              'w-5 h-5',
              group.tax_type === 'inclusive' ? 'text-green-600' : 'text-blue-600'
            )} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900" data-testid="tax-group-name">{group.name}</span>
              {group.is_default && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 font-medium">
                  Default
                </span>
              )}
              <span className={cn(
                'text-xs px-2 py-0.5 rounded-full font-medium',
                group.tax_type === 'inclusive'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-blue-100 text-blue-700'
              )}>
                {group.tax_type === 'inclusive' ? 'Inclusive' : 'Exclusive'}
              </span>
            </div>
            <p className="text-sm text-gray-500">
              {group.total_rate}% total rate
              {components.length > 0 && ` • ${components.length} component${components.length > 1 ? 's' : ''}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!group.is_default && (
            <button
              onClick={onSetDefault}
              className="p-2 text-gray-400 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Set as default"
              data-testid="tax-group-set-default"
            >
              <Check className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onEdit}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            data-testid="tax-group-edit"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            data-testid="tax-group-delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          {components.length > 0 && (
            <button
              onClick={onToggleExpand}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="tax-group-expand"
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Components (Expanded) */}
      {isExpanded && components.length > 0 && (
        <div className="border-t border-gray-100 bg-gray-50 p-4">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
            Tax Components
          </p>
          <div className="space-y-2">
            {components.map((comp, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <span className="text-gray-700">{comp.name}</span>
                <span className="font-medium text-gray-900">{comp.rate}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

// ============================================
// TAX GROUP MODAL
// ============================================

const TaxGroupModal = memo(function TaxGroupModal({
  businessId,
  group,
  onClose,
}: {
  businessId: number;
  group: TaxGroup | null;
  onClose: () => void;
}) {
  const createMutation = useCreateTaxGroup();
  const updateMutation = useUpdateTaxGroup();

  const [name, setName] = useState(group?.name || '');
  const [description, setDescription] = useState(group?.description || '');
  const [taxType, setTaxType] = useState<'inclusive' | 'exclusive'>(group?.tax_type || 'exclusive');
  const [totalRate, setTotalRate] = useState(group?.total_rate?.toString() || '');
  const [components, setComponents] = useState<TaxComponent[]>(group?.components || []);
  const [isDefault, setIsDefault] = useState(group?.is_default || false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddComponent = () => {
    setComponents([...components, { name: '', rate: 0 }]);
  };

  const handleRemoveComponent = (index: number) => {
    setComponents(components.filter((_, i) => i !== index));
  };

  const handleComponentChange = (index: number, field: 'name' | 'rate', value: string | number) => {
    const updated = [...components];
    if (field === 'rate') {
      updated[index] = { ...updated[index], rate: Number(value) };
    } else {
      updated[index] = { ...updated[index], name: value as string };
    }
    setComponents(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    if (!totalRate || isNaN(Number(totalRate))) {
      setError('Valid total rate is required');
      return;
    }

    setIsSubmitting(true);
    try {
      const data: CreateTaxGroupRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        tax_type: taxType,
        total_rate: Number(totalRate),
        components: components.length > 0 ? components : undefined,
        is_default: isDefault,
      };

      if (group) {
        await updateMutation.mutateAsync({ businessId, groupId: group.id, data });
      } else {
        await createMutation.mutateAsync({ businessId, data });
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save tax group');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">
            {group ? 'Edit Tax Group' : 'Create Tax Group'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="e.g., GST 18%"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Optional description"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tax Type *</label>
              <select
                value={taxType}
                onChange={(e) => setTaxType(e.target.value as 'inclusive' | 'exclusive')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="exclusive">Exclusive (added to price)</option>
                <option value="inclusive">Inclusive (included in price)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Rate (%) *</label>
              <input
                type="number"
                step="0.01"
                value={totalRate}
                onChange={(e) => setTotalRate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="e.g., 18"
              />
            </div>
          </div>

          {/* Components */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Tax Components (optional)
              </label>
              <button
                type="button"
                onClick={handleAddComponent}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                + Add Component
              </button>
            </div>
            {components.length > 0 && (
              <div className="space-y-2">
                {components.map((comp, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={comp.name}
                      onChange={(e) => handleComponentChange(idx, 'name', e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder="Component name (e.g., CGST)"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={comp.rate}
                      onChange={(e) => handleComponentChange(idx, 'rate', e.target.value)}
                      className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder="%"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveComponent(idx)}
                      className="p-2 text-gray-400 hover:text-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isDefault"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <label htmlFor="isDefault" className="text-sm text-gray-700">
              Set as default tax group
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : group ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

// ============================================
// EMPTY STATE
// ============================================

const EmptyState = memo(function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 max-w-md mb-6">{description}</p>
      <button
        onClick={onAction}
        className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
      >
        <Plus className="w-4 h-4" />
        {actionLabel}
      </button>
    </div>
  );
});
