'use client';

import { useState, useCallback, useEffect, memo } from 'react';
import { useAuth } from '@mot/auth';
import { cn, Spinner } from '@mot/ui';
import {
  Plus,
  Pencil,
  Trash2,
  FileText,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  AlertCircle,
  Download,
  Send,
  Archive,
  Eye,
  Settings2,
  HelpCircle,
  GripVertical,
  LayoutTemplate,
  Calculator,
  Receipt,
  Percent,
  DollarSign,
  Tag,
  Building2,
  User,
  ShoppingCart,
  QrCode,
  Type,
  Minus,
  CreditCard,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  useBillingConfigTemplates,
  useBillingConfigVersions,
  useCreateBillingConfigTemplate,
  useUpdateBillingConfigTemplate,
  useDeleteBillingConfigTemplate,
  useSetDefaultBillingConfigTemplate,
  useCreateBillingConfigVersion,
  useUpdateBillingConfigVersion,
  useDeleteBillingConfigVersion,
  usePublishBillingConfigVersion,
  useArchiveBillingConfigVersion,
  useImportBillingConfigFromBusiness,
  useTemplatePlaceholders,
  usePreviewReceipt,
  useSeedDefaultConfig,
} from '../../hooks/useBillingConfig';
import type {
  BillingConfigTemplate,
  BillingConfigVersion,
  BillingScopeType,
  BillingConfigPayload,
  BillingRulesConfig,
  ReceiptSettingsConfig,
  ReceiptTemplate,
  TemplatePlaceholder,
} from '@mot/api-client';
import {
  billingCalculationService,
  type CalculationConfig,
  type LayoutConfig,
  type NewTaxRule,
  type NewServiceChargeRule,
  type NewDiscountRule,
  type ComponentKind,
  type SectionType,
  type BillCalculationResult,
  type BillLineItemInput,
  type ItemTaxMode,
} from '@mot/api-client';

// ============================================
// MAIN COMPONENT
// ============================================

interface BillingConfigTabProps {
  branchId?: number;
}

export function BillingConfigTab({ branchId }: BillingConfigTabProps) {
  const { businessId } = useAuth();
  const scopeType: BillingScopeType = branchId ? 'BRANCH' : 'BUSINESS';
  const scopeId = branchId || businessId || 0;

  if (!businessId) {
    return (
      <div className="text-center py-8 text-text-muted">
        No business selected
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with scope explanation */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold">Billing Configuration</h2>
          <p className="text-sm text-text-muted">
            {branchId
              ? 'Configure billing rules and receipt templates for this branch'
              : 'Configure default billing rules and receipt templates for your business'}
          </p>
        </div>
      </div>

      {/* Scope & Inheritance Info */}
      <div className={cn(
        'rounded-lg p-4 text-sm',
        branchId ? 'bg-blue-50 border border-blue-200' : 'bg-amber-50 border border-amber-200'
      )}>
        <div className="flex items-start gap-3">
          <div className={cn(
            'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
            branchId ? 'bg-blue-100' : 'bg-amber-100'
          )}>
            <Settings2 className={cn('w-4 h-4', branchId ? 'text-blue-600' : 'text-amber-600')} />
          </div>
          <div>
            <p className={cn('font-medium', branchId ? 'text-blue-800' : 'text-amber-800')}>
              {branchId ? 'Branch-Level Configuration' : 'Business-Level Configuration (Default)'}
            </p>
            <p className={cn('mt-1', branchId ? 'text-blue-700' : 'text-amber-700')}>
              {branchId
                ? 'This configuration applies only to this branch. If no configuration is set here, the business-level defaults will be used automatically.'
                : 'This is the default configuration for all branches. Individual branches can override these settings with their own configuration.'}
            </p>
            {branchId && (
              <p className="mt-2 text-blue-600 text-xs">
                💡 Tip: You can import the business configuration as a starting point and customize it for this branch.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <BillingConfigSection
        scopeType={scopeType}
        scopeId={scopeId}
        businessId={businessId}
        branchId={branchId}
      />
    </div>
  );
}

// ============================================
// BILLING CONFIG SECTION
// ============================================

interface BillingConfigSectionProps {
  scopeType: BillingScopeType;
  scopeId: number;
  businessId: number;
  branchId?: number;
}

const BillingConfigSection = memo(function BillingConfigSection({ scopeType, scopeId, businessId, branchId }: BillingConfigSectionProps) {
  const { data: templates, isLoading } = useBillingConfigTemplates(scopeType, scopeId);
  const { data: businessTemplates } = useBillingConfigTemplates('BUSINESS', businessId, {
    enabled: !!branchId,
  });
  // createMutation and importMutation are available for future use
  const _createMutation = useCreateBillingConfigTemplate();
  const deleteMutation = useDeleteBillingConfigTemplate();
  const setDefaultMutation = useSetDefaultBillingConfigTemplate();
  const _importMutation = useImportBillingConfigFromBusiness();
  const seedDefaultMutation = useSeedDefaultConfig();
  void _createMutation;
  void _importMutation;

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<BillingConfigTemplate | null>(null);
  const [expandedTemplateId, setExpandedTemplateId] = useState<number | null>(null);

  const handleSeedDefault = async () => {
    try {
      await seedDefaultMutation.mutateAsync({ scopeType, scopeId });
    } catch (error) {
      console.error('Failed to seed default config:', error);
    }
  };

  const handleDelete = async (templateId: number) => {
    if (!confirm('Are you sure you want to delete this billing configuration?')) return;
    try {
      await deleteMutation.mutateAsync({ templateId, scopeType, scopeId });
    } catch (error) {
      console.error('Failed to delete billing config:', error);
    }
  };

  const handleSetDefault = async (templateId: number) => {
    try {
      await setDefaultMutation.mutateAsync({ templateId, scopeType, scopeId });
    } catch (error) {
      console.error('Failed to set default:', error);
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
      {/* Header with Actions */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-muted">
          Create billing configs with tax rules, service charges, and receipt templates
        </p>
        <div className="flex items-center gap-2">
          {branchId && businessTemplates && businessTemplates.length > 0 && (
            <button
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
            >
              <Download className="w-4 h-4" />
              Import from Business
            </button>
          )}
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            New Config
          </button>
        </div>
      </div>

      {/* Templates List */}
      {(!templates || templates.length === 0) ? (
        <EmptyState
          icon={FileText}
          title="No billing configurations yet"
          description={branchId
            ? "Create a new config or import from your business settings"
            : "Create your first billing configuration to define tax rules and receipt templates"}
          actionLabel="Create Config"
          onAction={() => setShowCreateModal(true)}
          secondaryActionLabel="Use Default"
          onSecondaryAction={handleSeedDefault}
          isSecondaryLoading={seedDefaultMutation.isPending}
        />
      ) : (
        <div className="space-y-3">
          {templates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              isExpanded={expandedTemplateId === template.id}
              onToggleExpand={() => setExpandedTemplateId(expandedTemplateId === template.id ? null : template.id)}
              onEdit={() => setEditingTemplate(template)}
              onDelete={() => handleDelete(template.id)}
              onSetDefault={() => handleSetDefault(template.id)}
            />
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {(showCreateModal || editingTemplate) && (
        <TemplateModal
          scopeType={scopeType}
          scopeId={scopeId}
          businessId={businessId}
          template={editingTemplate}
          onClose={() => {
            setShowCreateModal(false);
            setEditingTemplate(null);
          }}
        />
      )}

      {/* Import Modal */}
      {showImportModal && branchId && businessTemplates && (
        <ImportModal
          branchId={branchId}
          businessTemplates={businessTemplates}
          onClose={() => setShowImportModal(false)}
        />
      )}
    </div>
  );
});

// ============================================
// TEMPLATE CARD
// ============================================

interface TemplateCardProps {
  template: BillingConfigTemplate;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}

const TemplateCard = memo(function TemplateCard({
  template,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onSetDefault,
}: TemplateCardProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden" data-testid={`billing-config-${template.id}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
            <FileText className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900" data-testid="template-name">{template.name}</span>
              {template.is_default && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 font-medium">
                  Default
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">
              {template.description || 'No description'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!template.is_default && (
            <button
              onClick={onSetDefault}
              className="p-2 text-gray-400 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Set as default"
              data-testid="template-set-default"
            >
              <Check className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onEdit}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            data-testid="template-edit"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            data-testid="template-delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleExpand}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            data-testid="template-expand"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Versions (Expanded) */}
      {isExpanded && (
        <VersionsSection templateId={template.id} />
      )}
    </div>
  );
});

// ============================================
// VERSIONS SECTION
// ============================================

const VersionsSection = memo(function VersionsSection({ templateId }: { templateId: number }) {
  const { data: versions, isLoading } = useBillingConfigVersions(templateId);
  const createMutation = useCreateBillingConfigVersion();
  const publishMutation = usePublishBillingConfigVersion();
  const archiveMutation = useArchiveBillingConfigVersion();
  const deleteMutation = useDeleteBillingConfigVersion();

  // showVersionEditor is available for future use
  const [_showVersionEditor, _setShowVersionEditor] = useState(false);
  const [editingVersion, setEditingVersion] = useState<BillingConfigVersion | null>(null);
  void _showVersionEditor;
  void _setShowVersionEditor;

  const handleCreateDraft = async () => {
    const defaultPayload: BillingConfigPayload = {
      billing_rules: {
        taxes: [],
        service_charges: [],
        discounts: [],
        rounding_mode: 'NEAREST',
        decimal_places: 2,
      },
      receipt_settings: {
        templates: [],
        default_print_copies: 1,
        auto_print_on_order: false,
        auto_send_sms: false,
        auto_send_email: false,
      },
    };
    try {
      await createMutation.mutateAsync({
        template_id: templateId,
        config_payload: defaultPayload,
      });
    } catch (error) {
      console.error('Failed to create draft:', error);
    }
  };

  const handlePublish = async (versionId: number) => {
    if (!confirm('Publish this version? The current active version will be archived.')) return;
    try {
      await publishMutation.mutateAsync(versionId);
    } catch (error) {
      console.error('Failed to publish:', error);
    }
  };

  const handleArchive = async (versionId: number) => {
    if (!confirm('Archive this version?')) return;
    try {
      await archiveMutation.mutateAsync(versionId);
    } catch (error) {
      console.error('Failed to archive:', error);
    }
  };

  const handleDelete = async (versionId: number) => {
    if (!confirm('Delete this draft version?')) return;
    try {
      await deleteMutation.mutateAsync({ versionId, templateId });
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="border-t border-gray-100 bg-gray-50 p-4 flex justify-center">
        <Spinner size="sm" />
      </div>
    );
  }

  const drafts = versions?.filter(v => v.status === 'DRAFT') || [];
  const active = versions?.find(v => v.status === 'ACTIVE');
  const archived = versions?.filter(v => v.status === 'ARCHIVED') || [];

  return (
    <div className="border-t border-gray-100 bg-gray-50 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
          Versions
        </p>
        <button
          onClick={handleCreateDraft}
          disabled={createMutation.isPending}
          className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
        >
          <Plus className="w-3 h-3" />
          New Draft
        </button>
      </div>

      {/* Active Version */}
      {active && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
                ACTIVE
              </span>
              <span className="text-sm text-gray-700">Version {active.version_number}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setEditingVersion(active)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-white rounded transition-colors"
                title="View"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleArchive(active.id)}
                className="p-1.5 text-gray-400 hover:text-orange-600 hover:bg-white rounded transition-colors"
                title="Archive"
              >
                <Archive className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drafts */}
      {drafts.map(draft => (
        <div key={draft.id} className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 font-medium">
                DRAFT
              </span>
              <span className="text-sm text-gray-700">Version {draft.version_number}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setEditingVersion(draft)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-white rounded transition-colors"
                title="Edit"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => handlePublish(draft.id)}
                className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-white rounded transition-colors"
                title="Publish"
              >
                <Send className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(draft.id)}
                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-white rounded transition-colors"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}

      {/* Archived (collapsed) */}
      {archived.length > 0 && (
        <details className="text-sm">
          <summary className="text-gray-500 cursor-pointer hover:text-gray-700">
            {archived.length} archived version{archived.length > 1 ? 's' : ''}
          </summary>
          <div className="mt-2 space-y-2">
            {archived.map(v => (
              <div key={v.id} className="bg-gray-100 rounded p-2 flex items-center justify-between">
                <span className="text-gray-600">Version {v.version_number}</span>
                <button
                  onClick={() => setEditingVersion(v)}
                  className="text-xs text-primary-600 hover:text-primary-700"
                >
                  View
                </button>
              </div>
            ))}
          </div>
        </details>
      )}

      {(!versions || versions.length === 0) && (
        <p className="text-sm text-gray-500 text-center py-2">
          No versions yet. Create a draft to get started.
        </p>
      )}

      {/* Visual Builder Modal (replaces old VersionEditorModal) */}
      {editingVersion && (
        <VisualBuilderModal
          version={editingVersion}
          templateId={templateId}
          onClose={() => setEditingVersion(null)}
        />
      )}
    </div>
  );
});

// ============================================
// TEMPLATE MODAL
// ============================================

interface TemplateModalProps {
  scopeType: BillingScopeType;
  scopeId: number;
  businessId: number;
  template: BillingConfigTemplate | null;
  onClose: () => void;
}

const TemplateModal = memo(function TemplateModal({ scopeType, scopeId, businessId, template, onClose }: TemplateModalProps) {
  const createMutation = useCreateBillingConfigTemplate();
  const updateMutation = useUpdateBillingConfigTemplate();

  const [name, setName] = useState(template?.name || '');
  const [description, setDescription] = useState(template?.description || '');
  const [isDefault, setIsDefault] = useState(template?.is_default || false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      if (template) {
        await updateMutation.mutateAsync({
          templateId: template.id,
          data: { name: name.trim(), description: description.trim() || undefined, is_default: isDefault },
        });
      } else {
        await createMutation.mutateAsync({
          scope_type: scopeType,
          scope_id: scopeId,
          business_id: scopeType === 'BRANCH' ? businessId : undefined,
          name: name.trim(),
          description: description.trim() || undefined,
          is_default: isDefault,
        });
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">
            {template ? 'Edit Billing Config' : 'New Billing Config'}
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., Standard Billing"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="Optional description"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isDefault"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded"
            />
            <label htmlFor="isDefault" className="text-sm text-gray-700">
              Set as default
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : template ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

// ============================================
// VERSION EDITOR MODAL
// ============================================

interface VersionEditorModalProps {
  version: BillingConfigVersion;
  templateId: number;
  onClose: () => void;
}

// Export for potential future use
export const VersionEditorModal = memo(function VersionEditorModal({ version, templateId: _templateId, onClose }: VersionEditorModalProps) {
  const updateMutation = useUpdateBillingConfigVersion();
  const [payload, setPayload] = useState<BillingConfigPayload>(version.config_payload);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'rules' | 'receipts'>('rules');

  const isReadOnly = version.status !== 'DRAFT';

  const handleSave = async () => {
    if (isReadOnly) return;
    setIsSubmitting(true);
    try {
      await updateMutation.mutateAsync({
        versionId: version.id,
        data: { config_payload: payload },
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="text-lg font-semibold">
              {isReadOnly ? 'View Version' : 'Edit Version'} {version.version_number}
            </h3>
            <p className="text-sm text-gray-500">
              Status: <span className={cn(
                'font-medium',
                version.status === 'ACTIVE' && 'text-green-600',
                version.status === 'DRAFT' && 'text-yellow-600',
                version.status === 'ARCHIVED' && 'text-gray-600'
              )}>{version.status}</span>
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b px-4">
          <button
            onClick={() => setActiveTab('rules')}
            className={cn(
              'px-4 py-2 text-sm font-medium border-b-2 -mb-px',
              activeTab === 'rules' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            Billing Rules
          </button>
          <button
            onClick={() => setActiveTab('receipts')}
            className={cn(
              'px-4 py-2 text-sm font-medium border-b-2 -mb-px',
              activeTab === 'receipts' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            Receipt Settings
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {error && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 text-red-700 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          {activeTab === 'rules' && (
            <BillingRulesEditor
              rules={payload.billing_rules}
              onChange={(rules) => setPayload({ ...payload, billing_rules: rules })}
              isReadOnly={isReadOnly}
            />
          )}

          {activeTab === 'receipts' && (
            <ReceiptSettingsEditor
              settings={payload.receipt_settings}
              onChange={(settings) => setPayload({ ...payload, receipt_settings: settings })}
              isReadOnly={isReadOnly}
              versionId={version.id}
            />
          )}
        </div>

        {/* Footer */}
        {!isReadOnly && (
          <div className="flex justify-end gap-3 p-4 border-t">
            <button onClick={onClose} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

// ============================================
// BILLING RULES EDITOR
// ============================================
// This component allows editing billing calculation rules:
// - Taxes: Applied to order subtotal (e.g., GST, VAT)
// - Service Charges: Additional fees (e.g., service charge, delivery fee)
// - Discounts: Reductions to order total (manual or auto-applied)
// - Rounding: How final totals are rounded

interface BillingRulesEditorProps {
  rules: BillingRulesConfig;
  onChange: (_rules: BillingRulesConfig) => void;
  isReadOnly: boolean;
}

const BillingRulesEditor = memo(function BillingRulesEditor({ rules, onChange, isReadOnly }: BillingRulesEditorProps) {
  // Tax handlers
  const addTax = () => {
    onChange({
      ...rules,
      taxes: [...rules.taxes, { id: crypto.randomUUID(), name: '', rate: 0, tax_type: 'PERCENTAGE', applies_to: 'ALL', enabled: true }],
    });
  };

  const removeTax = (id: string) => {
    onChange({ ...rules, taxes: rules.taxes.filter(t => t.id !== id) });
  };

  const updateTax = (id: string, field: string, value: string | number | boolean) => {
    onChange({
      ...rules,
      taxes: rules.taxes.map(t => t.id === id ? { ...t, [field]: value } : t),
    });
  };

  // Service charge handlers
  const addServiceCharge = () => {
    onChange({
      ...rules,
      service_charges: [...rules.service_charges, { id: crypto.randomUUID(), name: '', charge_type: 'PERCENTAGE', rate: 0, enabled: true }],
    });
  };

  const removeServiceCharge = (id: string) => {
    onChange({ ...rules, service_charges: rules.service_charges.filter(s => s.id !== id) });
  };

  const updateServiceCharge = (id: string, field: string, value: string | number | boolean) => {
    onChange({
      ...rules,
      service_charges: rules.service_charges.map(s => s.id === id ? { ...s, [field]: value } : s),
    });
  };

  // Discount handlers
  const addDiscount = () => {
    onChange({
      ...rules,
      discounts: [...(rules.discounts || []), { id: crypto.randomUUID(), name: '', discount_type: 'PERCENTAGE', rate: 0, auto_apply: false, enabled: true }],
    });
  };

  const removeDiscount = (id: string) => {
    onChange({ ...rules, discounts: (rules.discounts || []).filter(d => d.id !== id) });
  };

  const updateDiscount = (id: string, field: string, value: string | number | boolean) => {
    onChange({
      ...rules,
      discounts: (rules.discounts || []).map(d => d.id === id ? { ...d, [field]: value } : d),
    });
  };

  return (
    <div className="space-y-8">
      {/* Section: Taxes */}
      <section className="border border-gray-200 rounded-lg p-4">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h4 className="font-medium text-gray-900 flex items-center gap-2">
              Tax Rules
              <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                Applied to subtotal
              </span>
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Taxes are calculated on the order subtotal. You can add multiple taxes (e.g., CGST + SGST in India).
              Use &ldquo;Applies to&rdquo; to limit a tax to specific item categories.
            </p>
          </div>
          {!isReadOnly && (
            <button onClick={addTax} className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1 whitespace-nowrap">
              <Plus className="w-3 h-3" /> Add Tax
            </button>
          )}
        </div>
        {rules.taxes.length === 0 ? (
          <div className="text-sm text-gray-500 bg-gray-50 rounded-lg p-4 text-center">
            No taxes configured. Click &ldquo;Add Tax&rdquo; to add GST, VAT, or other taxes.
          </div>
        ) : (
          <div className="space-y-2 mt-3">
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-500 px-2">
              <div className="col-span-4">Name</div>
              <div className="col-span-2">Rate</div>
              <div className="col-span-2">Type</div>
              <div className="col-span-3">Applies To</div>
              <div className="col-span-1"></div>
            </div>
            {rules.taxes.map((tax) => (
              <div key={tax.id} className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-2 rounded-lg">
                <input
                  type="text"
                  value={tax.name}
                  onChange={(e) => updateTax(tax.id, 'name', e.target.value)}
                  disabled={isReadOnly}
                  placeholder="e.g., GST, VAT"
                  className="col-span-4 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                />
                <input
                  type="number"
                  value={tax.rate}
                  onChange={(e) => updateTax(tax.id, 'rate', parseFloat(e.target.value) || 0)}
                  disabled={isReadOnly}
                  placeholder="18"
                  className="col-span-2 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                />
                <select
                  value={tax.tax_type}
                  onChange={(e) => updateTax(tax.id, 'tax_type', e.target.value)}
                  disabled={isReadOnly}
                  className="col-span-2 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                  title="Percentage: rate is a percentage of subtotal. Fixed: rate is a fixed amount."
                >
                  <option value="PERCENTAGE">%</option>
                  <option value="FIXED">Fixed ₹</option>
                </select>
                <select
                  value={tax.applies_to}
                  onChange={(e) => updateTax(tax.id, 'applies_to', e.target.value)}
                  disabled={isReadOnly}
                  className="col-span-3 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                  title="Which item categories this tax applies to"
                >
                  <option value="ALL">All Items</option>
                  <option value="FOOD">Food Only</option>
                  <option value="SERVICE">Services Only</option>
                  <option value="PRODUCT">Products Only</option>
                </select>
                {!isReadOnly && (
                  <button onClick={() => removeTax(tax.id)} className="col-span-1 p-1.5 text-red-500 hover:bg-red-50 rounded justify-self-center" title="Remove tax">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section: Service Charges */}
      <section className="border border-gray-200 rounded-lg p-4">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h4 className="font-medium text-gray-900 flex items-center gap-2">
              Service Charges
              <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                Added before tax
              </span>
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Additional charges added to orders (e.g., service charge, delivery fee, packaging).
              These are added to the subtotal before taxes are calculated.
            </p>
          </div>
          {!isReadOnly && (
            <button onClick={addServiceCharge} className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1 whitespace-nowrap">
              <Plus className="w-3 h-3" /> Add Charge
            </button>
          )}
        </div>
        {rules.service_charges.length === 0 ? (
          <div className="text-sm text-gray-500 bg-gray-50 rounded-lg p-4 text-center">
            No service charges configured. Common examples: 10% service charge, ₹50 delivery fee.
          </div>
        ) : (
          <div className="space-y-2 mt-3">
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-500 px-2">
              <div className="col-span-5">Name</div>
              <div className="col-span-3">Type</div>
              <div className="col-span-3">Rate</div>
              <div className="col-span-1"></div>
            </div>
            {rules.service_charges.map((charge) => (
              <div key={charge.id} className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-2 rounded-lg">
                <input
                  type="text"
                  value={charge.name}
                  onChange={(e) => updateServiceCharge(charge.id, 'name', e.target.value)}
                  disabled={isReadOnly}
                  placeholder="e.g., Service Charge, Delivery Fee"
                  className="col-span-5 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                />
                <select
                  value={charge.charge_type}
                  onChange={(e) => updateServiceCharge(charge.id, 'charge_type', e.target.value)}
                  disabled={isReadOnly}
                  className="col-span-3 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                  title="Percentage: rate is a percentage of subtotal. Fixed: rate is a fixed amount."
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FIXED">Fixed Amount (₹)</option>
                </select>
                <input
                  type="number"
                  value={charge.rate}
                  onChange={(e) => updateServiceCharge(charge.id, 'rate', parseFloat(e.target.value) || 0)}
                  disabled={isReadOnly}
                  placeholder={charge.charge_type === 'PERCENTAGE' ? '10' : '50'}
                  className="col-span-3 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                />
                {!isReadOnly && (
                  <button onClick={() => removeServiceCharge(charge.id)} className="col-span-1 p-1.5 text-red-500 hover:bg-red-50 rounded justify-self-center" title="Remove charge">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section: Discounts */}
      <section className="border border-gray-200 rounded-lg p-4">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h4 className="font-medium text-gray-900 flex items-center gap-2">
              Discounts
              <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                Applied to subtotal
              </span>
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Discounts reduce the order total. &ldquo;Auto-apply&rdquo; discounts are applied automatically to all orders.
              Manual discounts can be applied by staff during checkout.
            </p>
          </div>
          {!isReadOnly && (
            <button onClick={addDiscount} className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1 whitespace-nowrap">
              <Plus className="w-3 h-3" /> Add Discount
            </button>
          )}
        </div>
        {(!rules.discounts || rules.discounts.length === 0) ? (
          <div className="text-sm text-gray-500 bg-gray-50 rounded-lg p-4 text-center">
            No discounts configured. Examples: 10% loyalty discount, ₹100 welcome coupon.
          </div>
        ) : (
          <div className="space-y-2 mt-3">
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-500 px-2">
              <div className="col-span-4">Name</div>
              <div className="col-span-2">Type</div>
              <div className="col-span-2">Rate</div>
              <div className="col-span-3">Auto-Apply</div>
              <div className="col-span-1"></div>
            </div>
            {rules.discounts.map((discount) => (
              <div key={discount.id} className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-2 rounded-lg">
                <input
                  type="text"
                  value={discount.name}
                  onChange={(e) => updateDiscount(discount.id, 'name', e.target.value)}
                  disabled={isReadOnly}
                  placeholder="e.g., Loyalty Discount"
                  className="col-span-4 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                />
                <select
                  value={discount.discount_type}
                  onChange={(e) => updateDiscount(discount.id, 'discount_type', e.target.value)}
                  disabled={isReadOnly}
                  className="col-span-2 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                >
                  <option value="PERCENTAGE">%</option>
                  <option value="FIXED">Fixed ₹</option>
                </select>
                <input
                  type="number"
                  value={discount.rate}
                  onChange={(e) => updateDiscount(discount.id, 'rate', parseFloat(e.target.value) || 0)}
                  disabled={isReadOnly}
                  placeholder="10"
                  className="col-span-2 px-2 py-1.5 border rounded text-sm disabled:bg-gray-100"
                />
                <label className="col-span-3 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={discount.auto_apply}
                    onChange={(e) => updateDiscount(discount.id, 'auto_apply', e.target.checked)}
                    disabled={isReadOnly}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                  />
                  <span className="text-gray-600" title="If enabled, this discount is automatically applied to all orders">Auto</span>
                </label>
                {!isReadOnly && (
                  <button onClick={() => removeDiscount(discount.id)} className="col-span-1 p-1.5 text-red-500 hover:bg-red-50 rounded justify-self-center" title="Remove discount">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section: Rounding & Currency */}
      <section className="border border-gray-200 rounded-lg p-4">
        <div className="mb-3">
          <h4 className="font-medium text-gray-900">Rounding & Display</h4>
          <p className="text-xs text-gray-500 mt-1">
            Control how final totals are rounded and displayed. Rounding is applied after all calculations.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Rounding Mode</label>
            <select
              value={rules.rounding_mode}
              onChange={(e) => onChange({ ...rules, rounding_mode: e.target.value as 'NONE' | 'UP' | 'DOWN' | 'NEAREST' })}
              disabled={isReadOnly}
              className="w-full px-3 py-2 border rounded-lg disabled:bg-gray-100"
            >
              <option value="NONE">None (exact value)</option>
              <option value="UP">Round Up (10.01 → 11)</option>
              <option value="DOWN">Round Down (10.99 → 10)</option>
              <option value="NEAREST">Nearest (10.4 → 10, 10.6 → 11)</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">How the final total is rounded</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Decimal Places</label>
            <input
              type="number"
              min={0}
              max={4}
              value={rules.decimal_places}
              onChange={(e) => onChange({ ...rules, decimal_places: parseInt(e.target.value) || 2 })}
              disabled={isReadOnly}
              className="w-full px-3 py-2 border rounded-lg disabled:bg-gray-100"
            />
            <p className="text-xs text-gray-500 mt-1">0 for INR, 2 for USD/EUR</p>
          </div>
        </div>
      </section>
    </div>
  );
});

// ============================================
// RECEIPT SETTINGS EDITOR
// ============================================
// This component allows editing receipt and notification settings:
// - Auto-send behavior (print, SMS, email on order creation)
// - Receipt templates for different channels and events

interface ReceiptSettingsEditorProps {
  settings: ReceiptSettingsConfig;
  onChange: (_settings: ReceiptSettingsConfig) => void;
  isReadOnly: boolean;
  versionId?: number;
}

const ReceiptSettingsEditor = memo(function ReceiptSettingsEditor({ settings, onChange, isReadOnly, versionId }: ReceiptSettingsEditorProps) {
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [showPlaceholders, setShowPlaceholders] = useState(false);
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);

  const { data: placeholders = [] } = useTemplatePlaceholders();
  const previewMutation = usePreviewReceipt();

  const handleAddTemplate = () => {
    const newTemplate: ReceiptTemplate = {
      id: `tpl_${Date.now()}`,
      channel: 'EMAIL',
      event_triggers: ['ORDER_CREATED'],
      name: 'New Template',
      description: '',
      enabled: true,
      template_body: getDefaultTemplateBody('EMAIL'),
    };
    onChange({
      ...settings,
      templates: [...settings.templates, newTemplate],
    });
    setEditingTemplateId(newTemplate.id);
  };

  const handleUpdateTemplate = (templateId: string, updates: Partial<ReceiptTemplate>) => {
    onChange({
      ...settings,
      templates: settings.templates.map((t) =>
        t.id === templateId ? { ...t, ...updates } : t
      ),
    });
  };

  const handleDeleteTemplate = (templateId: string) => {
    onChange({
      ...settings,
      templates: settings.templates.filter((t) => t.id !== templateId),
    });
    if (editingTemplateId === templateId) {
      setEditingTemplateId(null);
    }
  };

  const handlePreview = async (template: ReceiptTemplate) => {
    if (!versionId) return;
    setPreviewTemplateId(template.id);
    await previewMutation.mutateAsync({
      versionId,
      templateId: template.id,
      channel: template.channel,
      eventType: template.event_triggers[0] || 'ORDER_CREATED',
      templateBody: template.template_body, // Pass template body directly for preview (works for unsaved templates)
    });
  };

  const editingTemplate = settings.templates.find((t) => t.id === editingTemplateId);
  const previewTemplate = settings.templates.find((t) => t.id === previewTemplateId);

  return (
    <div className="space-y-8">
      {/* Section: Auto-Send Behavior */}
      <section className="border border-gray-200 rounded-lg p-4">
        <div className="mb-3">
          <h4 className="font-medium text-gray-900">Automatic Notifications</h4>
          <p className="text-xs text-gray-500 mt-1">
            Configure what happens automatically when an order is created.
            These settings apply to all orders unless overridden.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="autoPrint"
                checked={settings.auto_print_on_order}
                onChange={(e) => onChange({ ...settings, auto_print_on_order: e.target.checked })}
                disabled={isReadOnly}
                className="w-4 h-4 mt-0.5 text-primary-600 border-gray-300 rounded"
              />
              <div>
                <label htmlFor="autoPrint" className="text-sm font-medium text-gray-700 block">Auto-print receipt</label>
                <p className="text-xs text-gray-500">Print a receipt automatically when an order is created</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="autoSms"
                checked={settings.auto_send_sms}
                onChange={(e) => onChange({ ...settings, auto_send_sms: e.target.checked })}
                disabled={isReadOnly}
                className="w-4 h-4 mt-0.5 text-primary-600 border-gray-300 rounded"
              />
              <div>
                <label htmlFor="autoSms" className="text-sm font-medium text-gray-700 block">Auto-send SMS</label>
                <p className="text-xs text-gray-500">Send SMS confirmation to customer&apos;s phone number</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="autoEmail"
                checked={settings.auto_send_email}
                onChange={(e) => onChange({ ...settings, auto_send_email: e.target.checked })}
                disabled={isReadOnly}
                className="w-4 h-4 mt-0.5 text-primary-600 border-gray-300 rounded"
              />
              <div>
                <label htmlFor="autoEmail" className="text-sm font-medium text-gray-700 block">Auto-send email</label>
                <p className="text-xs text-gray-500">Send email receipt to customer&apos;s email address</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <label className="text-sm font-medium text-gray-700 block mb-2">Default print copies</label>
            <input
              type="number"
              min={1}
              max={5}
              value={settings.default_print_copies}
              onChange={(e) => onChange({ ...settings, default_print_copies: parseInt(e.target.value) || 1 })}
              disabled={isReadOnly}
              className="w-20 px-3 py-2 border rounded-lg text-sm disabled:bg-gray-100"
            />
            <p className="text-xs text-gray-500 mt-1">Number of copies to print (1-5)</p>
          </div>
        </div>
      </section>

      {/* Section: Receipt Templates */}
      <section className="border border-gray-200 rounded-lg p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h4 className="font-medium text-gray-900">Receipt Templates</h4>
            <p className="text-xs text-gray-500 mt-1">
              Create templates for different channels (SMS, Email, Print) and events (Order Created, Payment Received).
              Use placeholders like {"{{order.number}}"} to insert dynamic content.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPlaceholders(!showPlaceholders)}
              className="text-xs px-2 py-1 rounded border border-gray-300 hover:bg-gray-50 flex items-center gap-1"
              title="View available placeholders for templates"
            >
              <HelpCircle className="w-3 h-3" />
              Placeholders
            </button>
            {!isReadOnly && (
              <button
                type="button"
                onClick={handleAddTemplate}
                className="text-xs px-2 py-1 rounded bg-primary-600 text-white hover:bg-primary-700 flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                Add Template
              </button>
            )}
          </div>
        </div>

        {/* Placeholders Panel */}
        {showPlaceholders && (
          <PlaceholdersPanel
            placeholders={placeholders}
            onClose={() => setShowPlaceholders(false)}
            onInsert={(key) => {
              if (editingTemplate) {
                handleUpdateTemplate(editingTemplate.id, {
                  template_body: (editingTemplate.template_body || '') + key,
                });
              }
            }}
          />
        )}

        {settings.templates.length === 0 ? (
          <div className="text-sm text-gray-500 bg-gray-50 rounded-lg p-4 text-center">
            No templates configured yet. Click &ldquo;Add Template&rdquo; to create your first receipt template.
            <br />
            <span className="text-xs">Common templates: Order Confirmation (SMS), Payment Receipt (Email), Kitchen Order (Print)</span>
          </div>
        ) : (
          <div className="space-y-3">
            {settings.templates.map((template) => (
              <ReceiptTemplateCard
                key={template.id}
                template={template}
                isEditing={editingTemplateId === template.id}
                isReadOnly={isReadOnly}
                onEdit={() => setEditingTemplateId(template.id)}
                onSave={() => setEditingTemplateId(null)}
                onUpdate={(updates) => handleUpdateTemplate(template.id, updates)}
                onDelete={() => handleDeleteTemplate(template.id)}
                onPreview={() => handlePreview(template)}
                isPreviewLoading={previewMutation.isPending && previewTemplateId === template.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* Preview Modal */}
      {previewMutation.data && previewTemplate && (
        <PreviewModal
          template={previewTemplate}
          preview={previewMutation.data}
          onClose={() => {
            setPreviewTemplateId(null);
            previewMutation.reset();
          }}
        />
      )}
    </div>
  );
});

// ============================================
// PLACEHOLDERS PANEL
// ============================================

interface PlaceholdersPanelProps {
  placeholders: TemplatePlaceholder[];
  onClose: () => void;
  onInsert: (_key: string) => void;
}

const PlaceholdersPanel = memo(function PlaceholdersPanel({ placeholders, onClose, onInsert }: PlaceholdersPanelProps) {
  const categories = ['order', 'customer', 'items', 'totals', 'business', 'branch', 'payment', 'misc'] as const;

  return (
    <div className="bg-gray-50 border rounded-lg p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <h5 className="font-medium text-sm text-gray-900">Available Placeholders</h5>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {categories.map((category) => {
          const categoryPlaceholders = placeholders.filter((p) => p.category === category);
          if (categoryPlaceholders.length === 0) return null;
          return (
            <div key={category}>
              <h6 className="text-xs font-medium text-gray-500 uppercase mb-2">{category}</h6>
              <div className="space-y-1">
                {categoryPlaceholders.map((p) => (
                  <button
                    key={p.key}
                    onClick={() => onInsert(p.key)}
                    className="block w-full text-left text-xs px-2 py-1 rounded hover:bg-gray-200 font-mono"
                    title={`${p.description}\nSample: ${p.sample}`}
                  >
                    {p.key}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

// ============================================
// RECEIPT TEMPLATE CARD
// ============================================

interface ReceiptTemplateCardProps {
  template: ReceiptTemplate;
  isEditing: boolean;
  isReadOnly: boolean;
  onEdit: () => void;
  onSave: () => void;
  onUpdate: (_updates: Partial<ReceiptTemplate>) => void;
  onDelete: () => void;
  onPreview: () => void;
  isPreviewLoading: boolean;
}

const ReceiptTemplateCard = memo(function ReceiptTemplateCard({
  template,
  isEditing,
  isReadOnly,
  onEdit,
  onSave,
  onUpdate,
  onDelete,
  onPreview,
  isPreviewLoading,
}: ReceiptTemplateCardProps) {
  const channels = ['SMS', 'WHATSAPP', 'EMAIL', 'PRINT'] as const;
  const events = ['ORDER_CREATED', 'PAYMENT_RECEIVED', 'ORDER_COMPLETED'] as const;

  if (!isEditing) {
    return (
      <div className="bg-gray-50 p-3 rounded-lg border">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm">{template.name}</span>
            {!template.enabled && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-gray-200 text-gray-600">Disabled</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">{template.channel}</span>
            <span className="text-xs px-2 py-0.5 rounded bg-gray-200 text-gray-700">
              {template.event_triggers?.join(', ') || template.event_type}
            </span>
            {!isReadOnly && (
              <>
                <button onClick={onEdit} className="p-1 text-gray-400 hover:text-gray-600">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button onClick={onPreview} disabled={isPreviewLoading} className="p-1 text-gray-400 hover:text-gray-600">
                  {isPreviewLoading ? <Spinner className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button onClick={onDelete} className="p-1 text-red-400 hover:text-red-600">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
        <p className="text-xs text-gray-500">{template.description || 'No description'}</p>
        {template.template_body && (
          <div className="mt-2 p-2 bg-white rounded border text-xs font-mono text-gray-600 max-h-20 overflow-hidden">
            {template.template_body.substring(0, 150)}...
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white p-4 rounded-lg border-2 border-primary-300 shadow-sm">
      <div className="space-y-4">
        {/* Name & Enabled */}
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">Template Name</label>
            <input
              type="text"
              value={template.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              className="w-full px-3 py-1.5 border rounded text-sm"
            />
          </div>
          <div className="flex items-center gap-2 pt-5">
            <input
              type="checkbox"
              id={`enabled-${template.id}`}
              checked={template.enabled}
              onChange={(e) => onUpdate({ enabled: e.target.checked })}
              className="w-4 h-4"
            />
            <label htmlFor={`enabled-${template.id}`} className="text-sm">Enabled</label>
          </div>
        </div>

        {/* Channel & Events */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Channel</label>
            <select
              value={template.channel}
              onChange={(e) => onUpdate({ channel: e.target.value as typeof channels[number] })}
              className="w-full px-3 py-1.5 border rounded text-sm"
            >
              {channels.map((ch) => (
                <option key={ch} value={ch}>{ch}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Trigger Events</label>
            <div className="flex flex-wrap gap-1">
              {events.map((ev) => (
                <label key={ev} className="flex items-center gap-1 text-xs">
                  <input
                    type="checkbox"
                    checked={template.event_triggers?.includes(ev) || false}
                    onChange={(e) => {
                      const current = template.event_triggers || [];
                      const updated = e.target.checked
                        ? [...current, ev]
                        : current.filter((t) => t !== ev);
                      onUpdate({ event_triggers: updated });
                    }}
                    className="w-3 h-3"
                  />
                  {ev.replace('_', ' ')}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
          <input
            type="text"
            value={template.description || ''}
            onChange={(e) => onUpdate({ description: e.target.value })}
            placeholder="Brief description of this template"
            className="w-full px-3 py-1.5 border rounded text-sm"
          />
        </div>

        {/* Template Body */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Template Body <span className="text-gray-400">(use placeholders like {'{{order.id}}'}, {'{{customer.name}}'})</span>
          </label>
          <textarea
            value={template.template_body || ''}
            onChange={(e) => onUpdate({ template_body: e.target.value })}
            rows={8}
            className="w-full px-3 py-2 border rounded text-sm font-mono"
            placeholder={getDefaultTemplateBody(template.channel)}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2">
          <button
            onClick={onPreview}
            disabled={isPreviewLoading}
            className="px-3 py-1.5 text-sm border rounded hover:bg-gray-50 flex items-center gap-1"
          >
            {isPreviewLoading ? <Spinner className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            Preview
          </button>
          <button
            onClick={onSave}
            className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded hover:bg-primary-700 flex items-center gap-1"
          >
            <Check className="w-4 h-4" />
            Done
          </button>
        </div>
      </div>
    </div>
  );
});

// ============================================
// PREVIEW MODAL
// ============================================

interface PreviewModalProps {
  template: ReceiptTemplate;
  preview: { rendered_text: string; rendered_html: string; debug_info?: Record<string, unknown> };
  onClose: () => void;
}

const PreviewModal = memo(function PreviewModal({ template, preview, onClose }: PreviewModalProps) {
  const [viewMode, setViewMode] = useState<'text' | 'html'>('html');

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-lg">Preview: {template.name}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 border-b">
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('html')}
              className={cn(
                'px-3 py-1 text-sm rounded',
                viewMode === 'html' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700'
              )}
            >
              Rendered
            </button>
            <button
              onClick={() => setViewMode('text')}
              className={cn(
                'px-3 py-1 text-sm rounded',
                viewMode === 'text' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700'
              )}
            >
              Plain Text
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4">
          {viewMode === 'html' ? (
            <div
              className="bg-gray-50 p-4 rounded"
              dangerouslySetInnerHTML={{ __html: preview.rendered_html }}
            />
          ) : (
            <pre className="bg-gray-50 p-4 rounded text-sm font-mono whitespace-pre-wrap">
              {preview.rendered_text}
            </pre>
          )}
        </div>
        <div className="p-4 border-t flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
});

function getDefaultTemplateBody(channel: string): string {
  if (channel === 'SMS') {
    return `Order #{{order.number}} confirmed!
Total: {{total}}
Thank you, {{customer.name}}!`;
  }
  if (channel === 'PRINT') {
    return `================================
        {{business.name}}
        {{branch.address}}
================================
Order: {{order.number}}
Date: {{order.date}} {{order.time}}
Customer: {{customer.name}}
--------------------------------
{{items}}
{{item.name}} x{{item.quantity}}  {{item.total}}
{{/items}}
--------------------------------
Subtotal:        {{subtotal}}
Tax:             {{tax.amount}}
--------------------------------
TOTAL:           {{total}}
================================
Thank you for your order!
================================`;
  }
  return `Dear {{customer.name}},

Thank you for your order #{{order.number}}!

Order Details:
{{items}}
- {{item.name}} x {{item.quantity}} = {{item.total}}
{{/items}}

Subtotal: {{subtotal}}
Tax: {{tax.amount}}
Total: {{total}}

Best regards,
{{business.name}}`;
}

// ============================================
// IMPORT MODAL
// ============================================

interface ImportModalProps {
  branchId: number;
  businessTemplates: BillingConfigTemplate[];
  onClose: () => void;
}

const ImportModal = memo(function ImportModal({ branchId, businessTemplates, onClose }: ImportModalProps) {
  const importMutation = useImportBillingConfigFromBusiness();
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleImport = async () => {
    if (!selectedTemplateId) {
      setError('Please select a template to import');
      return;
    }
    if (!newName.trim()) {
      setError('Please enter a name for the imported config');
      return;
    }

    setIsSubmitting(true);
    try {
      await importMutation.mutateAsync({
        source_template_id: selectedTemplateId,
        target_branch_id: branchId,
        new_name: newName.trim(),
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to import');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Import from Business</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Template</label>
            <select
              value={selectedTemplateId || ''}
              onChange={(e) => {
                const id = parseInt(e.target.value);
                setSelectedTemplateId(id || null);
                const template = businessTemplates.find(t => t.id === id);
                if (template) setNewName(`${template.name} (Branch Copy)`);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">-- Select --</option>
              {businessTemplates.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="Name for imported config"
            />
          </div>

          <p className="text-xs text-gray-500">
            This will create a copy of the selected business config for this branch. You can then customize it.
          </p>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button onClick={onClose} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={isSubmitting || !selectedTemplateId}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Importing...' : 'Import'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

// ============================================
// VISUAL BUILDER - SAMPLE DATA FOR PREVIEW
// ============================================

const SAMPLE_LINE_ITEMS: BillLineItemInput[] = [
  { id: '1', name: 'Haircut', quantity: 1, unit_price: 500, item_tax_rate: 18, category: 'SERVICE' },
  { id: '2', name: 'Hair Color', quantity: 1, unit_price: 1500, item_tax_rate: 18, category: 'SERVICE' },
  { id: '3', name: 'Shampoo', quantity: 2, unit_price: 250, item_tax_rate: 12, category: 'PRODUCT' },
];

// ============================================
// VISUAL BUILDER - COMPONENT PALETTE
// ============================================

const COMPONENT_PALETTE: { kind: ComponentKind; label: string; icon: React.ComponentType<{ className?: string }>; section: SectionType }[] = [
  { kind: 'BUSINESS_INFO', label: 'Business Info', icon: Building2, section: 'HEADER' },
  { kind: 'BRANCH_INFO', label: 'Branch Info', icon: Building2, section: 'HEADER' },
  { kind: 'CUSTOMER_INFO', label: 'Customer Info', icon: User, section: 'DETAILS' },
  { kind: 'ORDER_INFO', label: 'Order Info', icon: ShoppingCart, section: 'DETAILS' },
  { kind: 'ITEMS_TABLE', label: 'Items Table', icon: FileText, section: 'ITEMS' },
  { kind: 'SUBTOTAL', label: 'Subtotal', icon: Calculator, section: 'TOTALS' },
  { kind: 'SERVICE_CHARGES', label: 'Service Charges', icon: Percent, section: 'TOTALS' },
  { kind: 'TAX_BREAKDOWN', label: 'Tax Breakdown', icon: Receipt, section: 'TOTALS' },
  { kind: 'DISCOUNTS', label: 'Discounts', icon: Tag, section: 'TOTALS' },
  { kind: 'GRAND_TOTAL', label: 'Grand Total', icon: DollarSign, section: 'TOTALS' },
  { kind: 'PAYMENT_INFO', label: 'Payment Info', icon: CreditCard, section: 'FOOTER' },
  { kind: 'QR_CODE', label: 'QR Code', icon: QrCode, section: 'FOOTER' },
  { kind: 'CUSTOM_TEXT', label: 'Custom Text', icon: Type, section: 'FOOTER' },
  { kind: 'DIVIDER', label: 'Divider', icon: Minus, section: 'FOOTER' },
];

// ============================================
// VISUAL BUILDER - DEFAULT CONFIGS
// ============================================

function getDefaultCalculationConfig(): CalculationConfig {
  return {
    item_tax_mode: 'ITEM_ONLY',
    service_charges: [],
    global_taxes: [],
    order_discounts: [],
    rounding: { mode: 'NEAREST', precision: 0 },
    currency: 'INR',
  };
}

function getDefaultLayoutConfig(): LayoutConfig {
  return {
    sections: [
      { id: 'header', type: 'HEADER', components: [{ kind: 'BUSINESS_INFO', visible: true }], visible: true },
      { id: 'details', type: 'DETAILS', components: [{ kind: 'ORDER_INFO', visible: true }, { kind: 'CUSTOMER_INFO', visible: true }], visible: true },
      { id: 'items', type: 'ITEMS', components: [{ kind: 'ITEMS_TABLE', visible: true }], visible: true },
      { id: 'totals', type: 'TOTALS', components: [
        { kind: 'SUBTOTAL', visible: true },
        { kind: 'SERVICE_CHARGES', visible: true },
        { kind: 'TAX_BREAKDOWN', visible: true },
        { kind: 'DISCOUNTS', visible: true },
        { kind: 'GRAND_TOTAL', visible: true },
      ], visible: true },
      { id: 'footer', type: 'FOOTER', components: [{ kind: 'QR_CODE', visible: true }], visible: true },
    ],
    totals_display: {
      show_subtotal: true,
      show_service_charges: true,
      show_taxes: true,
      show_discounts: true,
      highlight_grand_total: true,
    },
  };
}

// ============================================
// VISUAL BUILDER MODAL
// ============================================

interface VisualBuilderModalProps {
  version: BillingConfigVersion;
  templateId: number;
  onClose: () => void;
}

const VisualBuilderModal = memo(function VisualBuilderModal({ version, templateId: _templateId, onClose }: VisualBuilderModalProps) {
  const updateMutation = useUpdateBillingConfigVersion();
  const isReadOnly = version.status !== 'DRAFT';

  // Parse existing config or use defaults
  const [calculationConfig, setCalculationConfig] = useState<CalculationConfig>(() => {
    // Try to convert old format to new format
    const oldRules = version.config_payload?.billing_rules;
    if (oldRules) {
      return {
        item_tax_mode: 'ITEM_ONLY' as ItemTaxMode,
        service_charges: (oldRules.service_charges || []).map((sc: any) => ({
          id: sc.id || crypto.randomUUID(),
          label: sc.name || '',
          type: sc.charge_type || 'PERCENTAGE',
          rate: sc.rate || 0,
          base: 'SUBTOTAL' as const,
          enabled: sc.enabled !== false,
        })),
        global_taxes: (oldRules.taxes || []).map((t: any) => ({
          id: t.id || crypto.randomUUID(),
          label: t.name || '',
          type: t.tax_type || 'PERCENTAGE',
          rate: t.rate || 0,
          base: 'SUBTOTAL' as const,
          applies_to: t.applies_to || 'ALL',
          enabled: t.enabled !== false,
        })),
        order_discounts: (oldRules.discounts || []).map((d: any) => ({
          id: d.id || crypto.randomUUID(),
          label: d.name || '',
          type: d.discount_type || 'PERCENTAGE',
          value: d.rate || 0,
          position: 'BEFORE_TAX' as const,
          condition: 'ALWAYS' as const,
          enabled: d.enabled !== false,
        })),
        rounding: {
          mode: (oldRules.rounding_mode || 'NEAREST') as any,
          precision: oldRules.decimal_places ?? 0,
        },
        currency: 'INR',
      };
    }
    return getDefaultCalculationConfig();
  });

  const [layoutConfig, setLayoutConfig] = useState<LayoutConfig>(getDefaultLayoutConfig);
  const [activeTab, setActiveTab] = useState<'calculation' | 'layout' | 'preview'>('calculation');
  const [previewResult, setPreviewResult] = useState<BillCalculationResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate preview
  const calculatePreview = useCallback(async () => {
    setIsCalculating(true);
    try {
      const result = await billingCalculationService.calculateBill(SAMPLE_LINE_ITEMS, calculationConfig);
      setPreviewResult(result);
    } catch (err: any) {
      console.error('Preview calculation failed:', err);
    } finally {
      setIsCalculating(false);
    }
  }, [calculationConfig]);

  // Auto-calculate on config change
  useEffect(() => {
    calculatePreview();
  }, [calculatePreview]);

  const handleSave = async () => {
    if (isReadOnly) return;
    setIsSubmitting(true);
    setError('');
    try {
      // Convert new format back to old format for compatibility
      // Map applies_to values: SERVICES -> SERVICE, PRODUCTS -> PRODUCT
      const mapAppliesTo = (val: string): 'ALL' | 'SERVICE' | 'PRODUCT' | 'FOOD' => {
        if (val === 'SERVICES') return 'SERVICE';
        if (val === 'PRODUCTS') return 'PRODUCT';
        return val as 'ALL' | 'SERVICE' | 'PRODUCT' | 'FOOD';
      };
      const payload: BillingConfigPayload = {
        billing_rules: {
          taxes: calculationConfig.global_taxes.map(t => ({
            id: t.id,
            name: t.label,
            rate: t.rate,
            tax_type: t.type,
            applies_to: mapAppliesTo(t.applies_to),
            enabled: t.enabled,
          })),
          service_charges: calculationConfig.service_charges.map(sc => ({
            id: sc.id,
            name: sc.label,
            charge_type: sc.type,
            rate: sc.rate,
            enabled: sc.enabled,
          })),
          discounts: calculationConfig.order_discounts.map(d => ({
            id: d.id,
            name: d.label,
            discount_type: d.type,
            rate: d.value,
            auto_apply: false,
            enabled: d.enabled,
          })),
          rounding_mode: calculationConfig.rounding.mode,
          decimal_places: calculationConfig.rounding.precision,
        },
        receipt_settings: version.config_payload?.receipt_settings || {
          templates: [],
          default_print_copies: 1,
          auto_print_on_order: false,
          auto_send_sms: false,
          auto_send_email: false,
        },
      };
      await updateMutation.mutateAsync({
        versionId: version.id,
        data: { config_payload: payload },
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-primary-50 to-blue-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
              <LayoutTemplate className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Visual Billing Builder
              </h3>
              <p className="text-sm text-gray-500">
                Version {version.version_number} • {isReadOnly ? 'View Only' : 'Draft'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/50 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b px-4 bg-gray-50">
          <button
            onClick={() => setActiveTab('calculation')}
            className={cn(
              'px-6 py-3 text-sm font-medium border-b-2 -mb-px flex items-center gap-2 transition-colors',
              activeTab === 'calculation'
                ? 'border-primary-600 text-primary-600 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            <Calculator className="w-4 h-4" />
            Calculation Rules
          </button>
          <button
            onClick={() => setActiveTab('layout')}
            className={cn(
              'px-6 py-3 text-sm font-medium border-b-2 -mb-px flex items-center gap-2 transition-colors',
              activeTab === 'layout'
                ? 'border-primary-600 text-primary-600 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            <LayoutTemplate className="w-4 h-4" />
            Receipt Layout
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={cn(
              'px-6 py-3 text-sm font-medium border-b-2 -mb-px flex items-center gap-2 transition-colors',
              activeTab === 'preview'
                ? 'border-primary-600 text-primary-600 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            <Eye className="w-4 h-4" />
            Live Preview
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex">
          {/* Main Editor Area */}
          <div className="flex-1 overflow-y-auto p-6">
            {error && (
              <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 text-red-700 rounded-lg text-sm">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}

            {activeTab === 'calculation' && (
              <CalculationConfigEditor
                config={calculationConfig}
                onChange={setCalculationConfig}
                isReadOnly={isReadOnly}
              />
            )}

            {activeTab === 'layout' && (
              <LayoutConfigEditor
                config={layoutConfig}
                onChange={setLayoutConfig}
                isReadOnly={isReadOnly}
              />
            )}

            {activeTab === 'preview' && (
              <BillPreview
                result={previewResult}
                layout={layoutConfig}
                isCalculating={isCalculating}
              />
            )}
          </div>

          {/* Side Preview (always visible except on preview tab) */}
          {activeTab !== 'preview' && (
            <div className="w-80 border-l bg-gray-50 p-4 overflow-y-auto">
              <div className="sticky top-0">
                <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  Live Preview
                </h4>
                <BillPreviewMini result={previewResult} isCalculating={isCalculating} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {!isReadOnly && (
          <div className="flex justify-between items-center gap-3 p-4 border-t bg-gray-50">
            <p className="text-xs text-gray-500">
              Changes are saved to draft. Publish when ready.
            </p>
            <div className="flex gap-3">
              <button onClick={onClose} className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSubmitting}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting ? <Spinner className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                Save Draft
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

// ============================================
// CALCULATION CONFIG EDITOR
// ============================================

interface CalculationConfigEditorProps {
  config: CalculationConfig;
  onChange: (_config: CalculationConfig) => void;
  isReadOnly: boolean;
}

const CalculationConfigEditor = memo(function CalculationConfigEditor({ config, onChange, isReadOnly }: CalculationConfigEditorProps) {
  // Service charge handlers
  const addServiceCharge = () => {
    onChange({
      ...config,
      service_charges: [...config.service_charges, {
        id: crypto.randomUUID(),
        label: '',
        type: 'PERCENTAGE',
        rate: 0,
        base: 'SUBTOTAL',
        enabled: true,
      }],
    });
  };

  const updateServiceCharge = (id: string, updates: Partial<NewServiceChargeRule>) => {
    onChange({
      ...config,
      service_charges: config.service_charges.map(sc => sc.id === id ? { ...sc, ...updates } : sc),
    });
  };

  const removeServiceCharge = (id: string) => {
    onChange({ ...config, service_charges: config.service_charges.filter(sc => sc.id !== id) });
  };

  // Tax handlers
  const addTax = () => {
    onChange({
      ...config,
      global_taxes: [...config.global_taxes, {
        id: crypto.randomUUID(),
        label: '',
        type: 'PERCENTAGE',
        rate: 0,
        base: 'SUBTOTAL',
        applies_to: 'ALL',
        enabled: true,
      }],
    });
  };

  const updateTax = (id: string, updates: Partial<NewTaxRule>) => {
    onChange({
      ...config,
      global_taxes: config.global_taxes.map(t => t.id === id ? { ...t, ...updates } : t),
    });
  };

  const removeTax = (id: string) => {
    onChange({ ...config, global_taxes: config.global_taxes.filter(t => t.id !== id) });
  };

  // Discount handlers
  const addDiscount = () => {
    onChange({
      ...config,
      order_discounts: [...config.order_discounts, {
        id: crypto.randomUUID(),
        label: '',
        type: 'PERCENTAGE',
        value: 0,
        position: 'BEFORE_TAX',
        condition: 'ALWAYS',
        enabled: true,
      }],
    });
  };

  const updateDiscount = (id: string, updates: Partial<NewDiscountRule>) => {
    onChange({
      ...config,
      order_discounts: config.order_discounts.map(d => d.id === id ? { ...d, ...updates } : d),
    });
  };

  const removeDiscount = (id: string) => {
    onChange({ ...config, order_discounts: config.order_discounts.filter(d => d.id !== id) });
  };

  return (
    <div className="space-y-6">
      {/* Item Tax Mode */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
          <HelpCircle className="w-4 h-4" />
          How should item-level taxes combine with global taxes?
        </h4>
        <div className="grid grid-cols-3 gap-3 mt-3">
          {[
            { value: 'ITEM_ONLY', label: 'Item Taxes Only', desc: 'Use tax rates set on each item' },
            { value: 'ITEM_PLUS_GLOBAL', label: 'Item + Global', desc: 'Apply both item and global taxes' },
            { value: 'GLOBAL_ONLY', label: 'Global Taxes Only', desc: 'Ignore item taxes, use rules below' },
          ].map(opt => (
            <button
              key={opt.value}
              onClick={() => !isReadOnly && onChange({ ...config, item_tax_mode: opt.value as ItemTaxMode })}
              disabled={isReadOnly}
              className={cn(
                'p-3 rounded-lg border-2 text-left transition-all',
                config.item_tax_mode === opt.value
                  ? 'border-blue-500 bg-white shadow-sm'
                  : 'border-transparent bg-white/50 hover:bg-white'
              )}
            >
              <div className="font-medium text-sm text-gray-900">{opt.label}</div>
              <div className="text-xs text-gray-500 mt-1">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Service Charges */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
          <div>
            <h4 className="font-medium text-gray-900 flex items-center gap-2">
              <Percent className="w-4 h-4 text-orange-500" />
              Service Charges
            </h4>
            <p className="text-xs text-gray-500 mt-0.5">Added to subtotal before taxes</p>
          </div>
          {!isReadOnly && (
            <button onClick={addServiceCharge} className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add
            </button>
          )}
        </div>
        <div className="p-4">
          {config.service_charges.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">No service charges. Click &ldquo;Add&rdquo; to create one.</p>
          ) : (
            <div className="space-y-3">
              {config.service_charges.map(sc => (
                <div key={sc.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <button
                    onClick={() => !isReadOnly && updateServiceCharge(sc.id, { enabled: !sc.enabled })}
                    disabled={isReadOnly}
                    className={cn('p-1 rounded', sc.enabled ? 'text-green-600' : 'text-gray-400')}
                  >
                    {sc.enabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                  </button>
                  <input
                    type="text"
                    value={sc.label}
                    onChange={(e) => updateServiceCharge(sc.id, { label: e.target.value })}
                    disabled={isReadOnly}
                    placeholder="e.g., Service Charge"
                    className="flex-1 px-3 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  />
                  <select
                    value={sc.type}
                    onChange={(e) => updateServiceCharge(sc.id, { type: e.target.value as 'PERCENTAGE' | 'FIXED' })}
                    disabled={isReadOnly}
                    className="px-2 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  >
                    <option value="PERCENTAGE">%</option>
                    <option value="FIXED">₹</option>
                  </select>
                  <input
                    type="number"
                    value={sc.rate}
                    onChange={(e) => updateServiceCharge(sc.id, { rate: parseFloat(e.target.value) || 0 })}
                    disabled={isReadOnly}
                    className="w-20 px-3 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  />
                  {!isReadOnly && (
                    <button onClick={() => removeServiceCharge(sc.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Global Taxes */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
          <div>
            <h4 className="font-medium text-gray-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-blue-500" />
              Global Taxes
            </h4>
            <p className="text-xs text-gray-500 mt-0.5">Applied based on item tax mode setting above</p>
          </div>
          {!isReadOnly && (
            <button onClick={addTax} className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add
            </button>
          )}
        </div>
        <div className="p-4">
          {config.global_taxes.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">No global taxes. Click &ldquo;Add&rdquo; to create one.</p>
          ) : (
            <div className="space-y-3">
              {config.global_taxes.map(tax => (
                <div key={tax.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <button
                    onClick={() => !isReadOnly && updateTax(tax.id, { enabled: !tax.enabled })}
                    disabled={isReadOnly}
                    className={cn('p-1 rounded', tax.enabled ? 'text-green-600' : 'text-gray-400')}
                  >
                    {tax.enabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                  </button>
                  <input
                    type="text"
                    value={tax.label}
                    onChange={(e) => updateTax(tax.id, { label: e.target.value })}
                    disabled={isReadOnly}
                    placeholder="e.g., GST, VAT"
                    className="flex-1 px-3 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  />
                  <select
                    value={tax.type}
                    onChange={(e) => updateTax(tax.id, { type: e.target.value as 'PERCENTAGE' | 'FIXED' })}
                    disabled={isReadOnly}
                    className="px-2 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  >
                    <option value="PERCENTAGE">%</option>
                    <option value="FIXED">₹</option>
                  </select>
                  <input
                    type="number"
                    value={tax.rate}
                    onChange={(e) => updateTax(tax.id, { rate: parseFloat(e.target.value) || 0 })}
                    disabled={isReadOnly}
                    className="w-20 px-3 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  />
                  <select
                    value={tax.applies_to}
                    onChange={(e) => updateTax(tax.id, { applies_to: e.target.value as any })}
                    disabled={isReadOnly}
                    className="px-2 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  >
                    <option value="ALL">All</option>
                    <option value="SERVICES">Services</option>
                    <option value="PRODUCTS">Products</option>
                  </select>
                  {!isReadOnly && (
                    <button onClick={() => removeTax(tax.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Discounts */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
          <div>
            <h4 className="font-medium text-gray-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-green-500" />
              Order Discounts
            </h4>
            <p className="text-xs text-gray-500 mt-0.5">Applied before or after tax calculation</p>
          </div>
          {!isReadOnly && (
            <button onClick={addDiscount} className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add
            </button>
          )}
        </div>
        <div className="p-4">
          {config.order_discounts.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">No discounts. Click &ldquo;Add&rdquo; to create one.</p>
          ) : (
            <div className="space-y-3">
              {config.order_discounts.map(disc => (
                <div key={disc.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <button
                    onClick={() => !isReadOnly && updateDiscount(disc.id, { enabled: !disc.enabled })}
                    disabled={isReadOnly}
                    className={cn('p-1 rounded', disc.enabled ? 'text-green-600' : 'text-gray-400')}
                  >
                    {disc.enabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                  </button>
                  <input
                    type="text"
                    value={disc.label}
                    onChange={(e) => updateDiscount(disc.id, { label: e.target.value })}
                    disabled={isReadOnly}
                    placeholder="e.g., Welcome Discount"
                    className="flex-1 px-3 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  />
                  <select
                    value={disc.type}
                    onChange={(e) => updateDiscount(disc.id, { type: e.target.value as 'PERCENTAGE' | 'FIXED' })}
                    disabled={isReadOnly}
                    className="px-2 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  >
                    <option value="PERCENTAGE">%</option>
                    <option value="FIXED">₹</option>
                  </select>
                  <input
                    type="number"
                    value={disc.value}
                    onChange={(e) => updateDiscount(disc.id, { value: parseFloat(e.target.value) || 0 })}
                    disabled={isReadOnly}
                    className="w-20 px-3 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  />
                  <select
                    value={disc.position}
                    onChange={(e) => updateDiscount(disc.id, { position: e.target.value as any })}
                    disabled={isReadOnly}
                    className="px-2 py-1.5 border rounded-lg text-sm disabled:bg-gray-100"
                  >
                    <option value="BEFORE_TAX">Before Tax</option>
                    <option value="AFTER_TAX">After Tax</option>
                  </select>
                  {!isReadOnly && (
                    <button onClick={() => removeDiscount(disc.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Rounding */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h4 className="font-medium text-gray-900 mb-3">Rounding</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Mode</label>
            <select
              value={config.rounding.mode}
              onChange={(e) => onChange({ ...config, rounding: { ...config.rounding, mode: e.target.value as any } })}
              disabled={isReadOnly}
              className="w-full px-3 py-2 border rounded-lg disabled:bg-gray-100"
            >
              <option value="NONE">No Rounding</option>
              <option value="UP">Round Up</option>
              <option value="DOWN">Round Down</option>
              <option value="NEAREST">Round to Nearest</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Precision (decimal places)</label>
            <input
              type="number"
              min={0}
              max={4}
              value={config.rounding.precision}
              onChange={(e) => onChange({ ...config, rounding: { ...config.rounding, precision: parseInt(e.target.value) || 0 } })}
              disabled={isReadOnly}
              className="w-full px-3 py-2 border rounded-lg disabled:bg-gray-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
});

// ============================================
// LAYOUT CONFIG EDITOR
// ============================================

interface LayoutConfigEditorProps {
  config: LayoutConfig;
  onChange: (_config: LayoutConfig) => void;
  isReadOnly: boolean;
}

const LayoutConfigEditor = memo(function LayoutConfigEditor({ config, onChange, isReadOnly }: LayoutConfigEditorProps) {
  const [draggedSection, setDraggedSection] = useState<string | null>(null);
  const [dragOverSection, setDragOverSection] = useState<string | null>(null);

  const toggleComponent = (sectionId: string, componentKind: ComponentKind) => {
    onChange({
      ...config,
      sections: config.sections.map(section => {
        if (section.id !== sectionId) return section;
        const existing = section.components.find(c => c.kind === componentKind);
        if (existing) {
          return {
            ...section,
            components: section.components.map(c =>
              c.kind === componentKind ? { ...c, visible: !c.visible } : c
            ),
          };
        } else {
          return {
            ...section,
            components: [...section.components, { kind: componentKind, visible: true }],
          };
        }
      }),
    });
  };

  const isComponentVisible = (sectionId: string, componentKind: ComponentKind): boolean => {
    const section = config.sections.find(s => s.id === sectionId);
    const component = section?.components.find(c => c.kind === componentKind);
    return component?.visible !== false;
  };

  const handleDragStart = (e: React.DragEvent, sectionId: string) => {
    if (isReadOnly) return;
    setDraggedSection(sectionId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', sectionId);
  };

  const handleDragOver = (e: React.DragEvent, sectionId: string) => {
    e.preventDefault();
    if (draggedSection && draggedSection !== sectionId) {
      setDragOverSection(sectionId);
    }
  };

  const handleDragLeave = () => {
    setDragOverSection(null);
  };

  const handleDrop = (e: React.DragEvent, targetSectionId: string) => {
    e.preventDefault();
    if (!draggedSection || draggedSection === targetSectionId) {
      setDraggedSection(null);
      setDragOverSection(null);
      return;
    }

    const sections = [...config.sections];
    const draggedIndex = sections.findIndex(s => s.id === draggedSection);
    const targetIndex = sections.findIndex(s => s.id === targetSectionId);

    if (draggedIndex !== -1 && targetIndex !== -1) {
      const [removed] = sections.splice(draggedIndex, 1);
      sections.splice(targetIndex, 0, removed);
      onChange({ ...config, sections });
    }

    setDraggedSection(null);
    setDragOverSection(null);
  };

  const handleDragEnd = () => {
    setDraggedSection(null);
    setDragOverSection(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <h4 className="font-medium text-blue-900 mb-2">Receipt Layout Builder</h4>
        <p className="text-sm text-blue-700">
          Toggle components on/off to customize what appears on your receipts.
          {!isReadOnly && ' Drag sections by the handle to reorder them.'}
        </p>
      </div>

      {config.sections.map(section => (
        <div
          key={section.id}
          draggable={!isReadOnly}
          onDragStart={(e) => handleDragStart(e, section.id)}
          onDragOver={(e) => handleDragOver(e, section.id)}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, section.id)}
          onDragEnd={handleDragEnd}
          className={cn(
            'bg-white border-2 rounded-xl overflow-hidden transition-all',
            draggedSection === section.id && 'opacity-50',
            dragOverSection === section.id && 'border-primary-500 border-dashed',
            !dragOverSection && 'border-gray-200'
          )}
        >
          <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
            <div className="flex items-center gap-3">
              {!isReadOnly && (
                <GripVertical className="w-5 h-5 text-gray-400 cursor-grab active:cursor-grabbing" />
              )}
              <h4 className="font-medium text-gray-900 capitalize">{section.type.toLowerCase()} Section</h4>
            </div>
          </div>
          <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-3">
            {COMPONENT_PALETTE.filter(c => c.section === section.type).map(comp => {
              const isVisible = isComponentVisible(section.id, comp.kind);
              const Icon = comp.icon;
              return (
                <button
                  key={comp.kind}
                  onClick={() => !isReadOnly && toggleComponent(section.id, comp.kind)}
                  disabled={isReadOnly}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-lg border-2 transition-all text-left',
                    isVisible
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 bg-gray-50 text-gray-500 hover:border-gray-300'
                  )}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{comp.label}</span>
                  {isVisible && <Check className="w-4 h-4 ml-auto" />}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Totals Display Options */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h4 className="font-medium text-gray-900 mb-3">Totals Display Options</h4>
        <div className="grid grid-cols-2 gap-3">
          {[
            { key: 'show_subtotal', label: 'Show Subtotal' },
            { key: 'show_service_charges', label: 'Show Service Charges' },
            { key: 'show_taxes', label: 'Show Tax Breakdown' },
            { key: 'show_discounts', label: 'Show Discounts' },
            { key: 'highlight_grand_total', label: 'Highlight Grand Total' },
          ].map(opt => (
            <label key={opt.key} className="flex items-center gap-2 p-2 rounded hover:bg-gray-50">
              <input
                type="checkbox"
                checked={(config.totals_display as any)[opt.key]}
                onChange={(e) => onChange({
                  ...config,
                  totals_display: { ...config.totals_display, [opt.key]: e.target.checked },
                })}
                disabled={isReadOnly}
                className="w-4 h-4 text-primary-600 border-gray-300 rounded"
              />
              <span className="text-sm text-gray-700">{opt.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
});

// ============================================
// BILL PREVIEW (FULL)
// ============================================

interface BillPreviewProps {
  result: BillCalculationResult | null;
  layout: LayoutConfig;
  isCalculating: boolean;
}

const BillPreview = memo(function BillPreview({ result, layout, isCalculating }: BillPreviewProps) {
  if (isCalculating) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="text-center py-12 text-gray-500">
        No preview available
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white border-2 border-gray-200 rounded-xl shadow-lg overflow-hidden">
        {/* Receipt Header */}
        <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white p-6 text-center">
          <h3 className="text-xl font-bold">Sample Business</h3>
          <p className="text-gray-300 text-sm mt-1">123 Main Street, City</p>
          <p className="text-gray-400 text-xs mt-1">Tel: +91 98765 43210</p>
        </div>

        {/* Order Info */}
        <div className="p-4 border-b bg-gray-50">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Order #</span>
            <span className="font-medium">ORD-2024-001</span>
          </div>
          <div className="flex justify-between text-sm mt-1">
            <span className="text-gray-500">Date</span>
            <span className="font-medium">{new Date().toLocaleDateString()}</span>
          </div>
        </div>

        {/* Items */}
        <div className="p-4 border-b">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 border-b">
                <th className="text-left py-2">Item</th>
                <th className="text-center py-2">Qty</th>
                <th className="text-right py-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {result.line_items.map(item => (
                <tr key={item.id} className="border-b border-gray-100">
                  <td className="py-2">
                    <div className="font-medium">{item.name}</div>
                    {item.line_item_tax > 0 && (
                      <div className="text-xs text-gray-500">Tax: ₹{item.line_item_tax.toFixed(2)}</div>
                    )}
                  </td>
                  <td className="text-center py-2">{item.quantity}</td>
                  <td className="text-right py-2">₹{item.line_total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="p-4 space-y-2">
          {layout.totals_display.show_subtotal && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span>₹{(result.subtotal_with_item_tax ?? 0).toFixed(2)}</span>
            </div>
          )}

          {layout.totals_display.show_service_charges && (result.total_service_charges ?? 0) > 0 && (
            <>
              {result.service_charges?.map(sc => (
                <div key={sc.id} className="flex justify-between text-sm text-gray-600">
                  <span>{sc.label} ({sc.rate}%)</span>
                  <span>₹{sc.amount.toFixed(2)}</span>
                </div>
              ))}
            </>
          )}

          {layout.totals_display.show_discounts && (result.total_discounts_before_tax ?? 0) > 0 && (
            <>
              {result.discounts_before_tax?.map(d => (
                <div key={d.id} className="flex justify-between text-sm text-green-600">
                  <span>{d.label}</span>
                  <span>-₹{d.amount.toFixed(2)}</span>
                </div>
              ))}
            </>
          )}

          {layout.totals_display.show_taxes && ((result.subtotal_item_tax ?? 0) > 0 || (result.total_global_taxes ?? 0) > 0) && (
            <>
              {(result.subtotal_item_tax ?? 0) > 0 && (
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Item Taxes</span>
                  <span>₹{(result.subtotal_item_tax ?? 0).toFixed(2)}</span>
                </div>
              )}
              {result.global_taxes?.map(t => (
                <div key={t.id} className="flex justify-between text-sm text-gray-600">
                  <span>{t.label} ({t.rate}%)</span>
                  <span>₹{t.amount.toFixed(2)}</span>
                </div>
              ))}
            </>
          )}

          {layout.totals_display.show_discounts && (result.total_discounts_after_tax ?? 0) > 0 && (
            <>
              {result.discounts_after_tax?.map(d => (
                <div key={d.id} className="flex justify-between text-sm text-green-600">
                  <span>{d.label}</span>
                  <span>-₹{d.amount.toFixed(2)}</span>
                </div>
              ))}
            </>
          )}

          {(result.rounding_adjustment ?? 0) !== 0 && (
            <div className="flex justify-between text-sm text-gray-500">
              <span>Rounding</span>
              <span>{(result.rounding_adjustment ?? 0) > 0 ? '+' : ''}₹{(result.rounding_adjustment ?? 0).toFixed(2)}</span>
            </div>
          )}

          <div className={cn(
            'flex justify-between pt-3 mt-3 border-t-2 border-gray-900',
            layout.totals_display.highlight_grand_total && 'text-lg font-bold'
          )}>
            <span>Grand Total</span>
            <span>₹{(result.grand_total ?? 0).toFixed(2)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 text-center border-t">
          <div className="w-24 h-24 mx-auto bg-gray-200 rounded-lg flex items-center justify-center mb-2">
            <QrCode className="w-12 h-12 text-gray-400" />
          </div>
          <p className="text-xs text-gray-500">Scan to view digital receipt</p>
          <p className="text-sm text-gray-600 mt-3">Thank you for your visit!</p>
        </div>
      </div>
    </div>
  );
});

// ============================================
// BILL PREVIEW MINI (SIDEBAR)
// ============================================

interface BillPreviewMiniProps {
  result: BillCalculationResult | null;
  isCalculating: boolean;
}

const BillPreviewMini = memo(function BillPreviewMini({ result, isCalculating }: BillPreviewMiniProps) {
  if (isCalculating) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner size="sm" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="text-center py-8 text-gray-500 text-sm">
        No preview
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 text-xs">
      <div className="font-medium text-center pb-2 border-b mb-2">Sample Receipt</div>

      {result.line_items.map(item => (
        <div key={item.id} className="flex justify-between py-1">
          <span className="truncate">{item.name}</span>
          <span>₹{item.line_total.toFixed(0)}</span>
        </div>
      ))}

      <div className="border-t mt-2 pt-2 space-y-1">
        <div className="flex justify-between text-gray-500">
          <span>Subtotal</span>
          <span>₹{(result.subtotal_with_item_tax ?? 0).toFixed(0)}</span>
        </div>

        {(result.total_service_charges ?? 0) > 0 && (
          <div className="flex justify-between text-gray-500">
            <span>Service</span>
            <span>₹{(result.total_service_charges ?? 0).toFixed(0)}</span>
          </div>
        )}

        {((result.subtotal_item_tax ?? 0) + (result.total_global_taxes ?? 0)) > 0 && (
          <div className="flex justify-between text-gray-500">
            <span>Tax</span>
            <span>₹{((result.subtotal_item_tax ?? 0) + (result.total_global_taxes ?? 0)).toFixed(0)}</span>
          </div>
        )}

        {((result.total_discounts_before_tax ?? 0) + (result.total_discounts_after_tax ?? 0)) > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Discount</span>
            <span>-₹{((result.total_discounts_before_tax ?? 0) + (result.total_discounts_after_tax ?? 0)).toFixed(0)}</span>
          </div>
        )}

        <div className="flex justify-between font-bold pt-1 border-t">
          <span>Total</span>
          <span>₹{(result.grand_total ?? 0).toFixed(0)}</span>
        </div>
      </div>
    </div>
  );
});

// ============================================
// EMPTY STATE
// ============================================

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  isSecondaryLoading?: boolean;
}

const EmptyState = memo(function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  isSecondaryLoading,
}: EmptyStateProps) {
  return (
    <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
      <Icon className="w-12 h-12 mx-auto text-gray-400 mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-500 mb-4">{description}</p>
      <div className="flex items-center justify-center gap-3">
        {secondaryActionLabel && onSecondaryAction && (
          <button
            onClick={onSecondaryAction}
            disabled={isSecondaryLoading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
          >
            {isSecondaryLoading ? <Spinner className="w-4 h-4" /> : <Settings2 className="w-4 h-4" />}
            {secondaryActionLabel}
          </button>
        )}
        {actionLabel && onAction && (
          <button
            onClick={onAction}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <Plus className="w-4 h-4" />
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
});
