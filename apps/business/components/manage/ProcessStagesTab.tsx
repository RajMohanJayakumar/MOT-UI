'use client';

import { useState, memo } from 'react';
import { useAuth } from '@mot/auth';
import {
  useProcessTemplates,
  useDeleteProcessStage,
  useUpdateProcessStage,
  useDeleteTemplate,
  useUpdateTemplate,
  useBranchTemplates,
  useAutomationRules,
  useUpdateAutomationRule,
  useDeleteAutomationRule,
} from '../../hooks/useProcessStages';
import type { AutomationRule, RuleTriggerType, ProcessEntityType } from '@mot/api-client';
import {
  Plus,
  GripVertical,
  Edit,
  Trash2,
  Clock,
  Bell,
  AlertCircle,
  Briefcase,
  ShoppingBag,
  FileStack,
  Eye,
  EyeOff,
  Volume2,
  Users,
  Zap,
  Layers,
  Play,
  Pause,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { cn } from '@mot/ui';
import { CreateStageModal } from './CreateStageModal';
import { EditStageModal } from './EditStageModal';
import { CreateTemplateModal } from './CreateTemplateModal';
import { CreateAutomationRuleModal } from './CreateAutomationRuleModal';
import type { ProcessStage, ProcessStageTemplate, BranchEntityType } from '@mot/api-client';
import { getDefaultStages } from '../../utils/defaultStages';
import { processStageApi } from '@mot/api-client';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

/**
 * ProcessStagesTab Component
 *
 * Manages process stages for services and orders:
 * - Service Stages: Workflow for service bookings
 * - Order Stages: Workflow for order fulfillment
 *
 * Features:
 * - Separate views for service vs order stages
 * - Drag-and-drop reordering
 * - Create, edit, delete custom stages
 * - Default stages (ordered, confirmed, completed) are non-deletable
 * - Color picker for stage visualization
 * - Notification settings per stage
 * - Responsive design
 *
 * @param branchId - Optional. If provided, shows branch-specific process stages.
 */
export function ProcessStagesTab({ branchId }: { branchId?: number } = {}) {
  const { businessId } = useAuth();

  // If branchId is provided, render branch template assignment UI
  if (branchId) {
    return <BranchProcessStagesTab branchId={branchId} businessId={businessId!} />;
  }

  // Otherwise render business-level template management
  return <BusinessProcessStagesTab businessId={businessId!} />;
}

/**
 * Branch-level Process Stages Tab
 * Shows branch-owned templates AND inherited business templates
 */
const BranchProcessStagesTab = memo(function BranchProcessStagesTab({ branchId, businessId }: { branchId: number; businessId: number }) {
  const [activeSubTab, setActiveSubTab] = useState<'stages' | 'rules'>('stages');
  const [stageType, setStageType] = useState<BranchEntityType>('service');
  const [showCreateTemplateModal, setShowCreateTemplateModal] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [editingStage, setEditingStage] = useState<ProcessStage | null>(null);

  // Fetch branch templates (both branch-owned and inherited from business)
  const { data: templatesData, isLoading, refetch } = useBranchTemplates(
    businessId,
    branchId,
    stageType,
    { enabled: !!businessId && !!branchId }
  );

  // Mutations for stages
  const deleteTemplateMutation = useDeleteTemplate();
  const updateTemplateMutation = useUpdateTemplate();
  const deleteStage = useDeleteProcessStage();

  const branchOwnTemplates = templatesData?.branch_own || [];
  const inheritedTemplates = templatesData?.inherited || [];
  const allTemplates = [...branchOwnTemplates, ...inheritedTemplates];

  // Select first template by default
  const selectedTemplate = allTemplates.find(t => t.id === selectedTemplateId) || allTemplates[0];

  const handleTemplateCreated = () => {
    setShowCreateTemplateModal(false);
    refetch();
  };

  const handleDeleteTemplate = async (templateId: number) => {
    if (!confirm('Are you sure you want to delete this template? This action cannot be undone.')) return;
    try {
      await deleteTemplateMutation.mutateAsync({ businessId, templateId });
      if (selectedTemplateId === templateId) {
        setSelectedTemplateId(null);
      }
    } catch (error) {
      console.error('Failed to delete template:', error);
      alert('Failed to delete template. Please try again.');
    }
  };

  const handleToggleTemplateActive = async (template: ProcessStageTemplate) => {
    try {
      await updateTemplateMutation.mutateAsync({
        businessId,
        templateId: template.id,
        data: { is_active: !template.is_active },
      });
    } catch (error) {
      console.error('Failed to update template:', error);
      alert('Failed to update template. Please try again.');
    }
  };

  const handleDeleteStage = async (stageId: number) => {
    if (!confirm('Are you sure you want to delete this stage?')) return;
    try {
      await deleteStage.mutateAsync({ businessId, stageId });
    } catch (error) {
      console.error('Failed to delete stage:', error);
      alert('Failed to delete stage. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-Tab Navigation: Stages vs Automation Rules */}
      <div className="flex items-center gap-1 border-b border-gray-200">
        <button
          onClick={() => setActiveSubTab('stages')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
            activeSubTab === 'stages'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          )}
        >
          <Layers className="w-4 h-4" />
          Process Stages
        </button>
        <button
          onClick={() => setActiveSubTab('rules')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
            activeSubTab === 'rules'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          )}
        >
          <Zap className="w-4 h-4" />
          Automation Rules
        </button>
      </div>

      {/* Automation Rules Tab Content */}
      {activeSubTab === 'rules' && (
        <AutomationRulesSection businessId={businessId} branchId={branchId} />
      )}

      {/* Stages Tab Content */}
      {activeSubTab === 'stages' && (
        <>
          {/* Type Selector + Create Button */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStageType('service')}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors min-h-touch',
                  stageType === 'service'
                    ? 'bg-primary-100 text-primary-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                <Briefcase className="w-4 h-4" />
                <span>Service Templates</span>
              </button>
              <button
                onClick={() => setStageType('order')}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors min-h-touch',
                  stageType === 'order'
                    ? 'bg-primary-100 text-primary-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Order Templates</span>
              </button>
            </div>
            <button
              onClick={() => setShowCreateTemplateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Branch Template
            </button>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          )}

          {!isLoading && (
            <>
              {/* Branch-Owned Templates Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Branch Templates</h3>
                    <p className="text-sm text-gray-600">
                      Templates created specifically for this branch
                    </p>
                  </div>
                </div>

                {branchOwnTemplates.length > 0 ? (
                  <div className="space-y-3">
                    {branchOwnTemplates.map((template: ProcessStageTemplate) => (
                      <div
                        key={template.id}
                        onClick={() => setSelectedTemplateId(template.id)}
                        className={cn(
                          'flex items-center justify-between p-4 border rounded-lg cursor-pointer transition-colors',
                          selectedTemplateId === template.id
                            ? 'bg-primary-50 border-primary-300'
                            : 'bg-white border-gray-200 hover:border-primary-200'
                        )}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900">{template.name}</span>
                            {template.is_default && (
                              <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                                Default
                              </span>
                            )}
                            <span className={cn(
                              'px-2 py-0.5 text-xs rounded',
                              template.is_active
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-600'
                            )}>
                              {template.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          {template.description && (
                            <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            {template.stages?.length || 0} stages
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleToggleTemplateActive(template); }}
                            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                            title={template.is_active ? 'Deactivate' : 'Activate'}
                          >
                            {template.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteTemplate(template.id); }}
                            className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                            title="Delete template"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-gray-50 border border-gray-200 rounded-lg">
                    <FileStack className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600">No branch-specific templates yet</p>
                    <p className="text-sm text-gray-500 mt-1">
                      Create a template to customize workflows for this branch
                    </p>
                  </div>
                )}
              </div>

              {/* Inherited Templates Section */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Inherited from Business</h3>
                  <p className="text-sm text-gray-600">
                    Business-level templates available to this branch (read-only)
                  </p>
                </div>

                {inheritedTemplates.length > 0 ? (
                  <div className="space-y-3">
                    {inheritedTemplates.map((template: ProcessStageTemplate) => (
                      <div
                        key={template.id}
                        onClick={() => setSelectedTemplateId(template.id)}
                        className={cn(
                          'flex items-center justify-between p-4 border rounded-lg cursor-pointer transition-colors',
                          selectedTemplateId === template.id
                            ? 'bg-purple-50 border-purple-300'
                            : 'bg-gray-50 border-gray-200 hover:border-purple-200'
                        )}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900">{template.name}</span>
                            <span className="px-2 py-0.5 text-xs bg-purple-100 text-purple-700 rounded">
                              Inherited
                            </span>
                            {template.is_default && (
                              <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                                Default
                              </span>
                            )}
                          </div>
                          {template.description && (
                            <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            {template.stages?.length || 0} stages
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span title="View only"><Eye className="w-4 h-4 text-gray-400" /></span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-gray-500 text-sm">No business-level templates available</p>
                  </div>
                )}
              </div>

              {/* Selected Template Stages */}
              {selectedTemplate && (
                <div className="space-y-4 border-t pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        Stages: {selectedTemplate.name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {selectedTemplate.branch_id ? 'Branch template stages' : 'Inherited template stages (read-only)'}
                      </p>
                    </div>
                  </div>

                  {selectedTemplate.stages && selectedTemplate.stages.length > 0 ? (
                    <div className="space-y-2">
                      {selectedTemplate.stages
                        .sort((a, b) => a.sort_order - b.sort_order)
                        .map((stage) => (
                          <div
                            key={stage.id}
                            className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg"
                          >
                            <GripVertical className="w-4 h-4 text-gray-400" />
                            <div
                              className="w-4 h-4 rounded-full"
                              style={{ backgroundColor: stage.color || '#6B7280' }}
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-gray-900">{stage.stage_name}</span>
                                {stage.is_initial && (
                                  <span className="px-1.5 py-0.5 text-xs bg-green-100 text-green-700 rounded">
                                    Initial
                                  </span>
                                )}
                                {stage.is_final && (
                                  <span className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                                    Final
                                  </span>
                                )}
                                {stage.is_cancellation && (
                                  <span className="px-1.5 py-0.5 text-xs bg-red-100 text-red-700 rounded">
                                    Cancel
                                  </span>
                                )}
                              </div>
                              {stage.description && (
                                <p className="text-xs text-gray-500 mt-0.5">{stage.description}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-gray-400">
                              {stage.notify_customer && <span title="Notifies customer"><Bell className="w-4 h-4" /></span>}
                              {stage.auto_transition && <span title="Auto-transitions"><Clock className="w-4 h-4" /></span>}
                              {stage.customer_visible && <span title="Customer visible"><Eye className="w-4 h-4" /></span>}
                            </div>
                            {/* Only show edit/delete for branch-owned templates */}
                            {selectedTemplate.branch_id && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => setEditingStage(stage)}
                                  className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                {!stage.is_initial && !stage.is_final && (
                                  <button
                                    onClick={() => handleDeleteStage(stage.id)}
                                    className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-gray-50 border border-gray-200 rounded-lg">
                      <p className="text-gray-500">No stages defined for this template</p>
                    </div>
                  )}
                </div>
              )}

              {/* Info Box */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-medium text-blue-900">About Branch Templates</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      Branches can have their own templates or use inherited business-level templates.
                      Branch templates can be fully customized, while inherited templates are read-only.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Modals */}
      <CreateTemplateModal
        isOpen={showCreateTemplateModal}
        onClose={() => setShowCreateTemplateModal(false)}
        entityType={stageType}
        hasExistingTemplate={branchOwnTemplates.length > 0}
        onTemplateCreated={handleTemplateCreated}
        branchId={branchId}
      />

      {editingStage && (
        <EditStageModal
          isOpen={!!editingStage}
          onClose={() => setEditingStage(null)}
          stage={editingStage}
          onStageUpdated={() => {
            setEditingStage(null);
            refetch();
          }}
        />
      )}
    </div>
  );
});

// ============================================
// Automation Rules Section
// ============================================

const TRIGGER_LABELS: Record<RuleTriggerType, string> = {
  on_create: 'On Create',
  on_stage_change: 'On Stage Change',
  on_sla_breach: 'On SLA Breach',
  on_time_elapsed: 'On Time Elapsed',
  on_qr_scan: 'On QR Scan',
  on_check_in: 'On Check-in',
  on_position_change: 'On Position Change',
  manual: 'Manual',
  scheduled: 'Scheduled',
};

const ENTITY_TYPE_LABELS: Record<ProcessEntityType, string> = {
  order: 'Order',
  service: 'Service',
  appointment: 'Appointment',
  booking: 'Booking',
};

const AutomationRulesSection = memo(function AutomationRulesSection({ businessId, branchId }: { businessId: number; branchId?: number }) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  // eslint-disable-next-line no-unused-vars
  const [_editingRule, setEditingRule] = useState<AutomationRule | null>(null);
  const [expandedRuleId, setExpandedRuleId] = useState<number | null>(null);

  const { data: rulesData, isLoading } = useAutomationRules(businessId, branchId ? { entity_type: undefined } : undefined);
  const rules = rulesData?.rules;
  const updateRuleMutation = useUpdateAutomationRule();
  const deleteRuleMutation = useDeleteAutomationRule();

  const handleToggleActive = async (rule: AutomationRule) => {
    try {
      await updateRuleMutation.mutateAsync({
        businessId,
        ruleId: rule.id,
        data: { is_active: !rule.is_active },
      });
    } catch (error) {
      console.error('Failed to toggle rule:', error);
    }
  };

  const handleDeleteRule = async (ruleId: number) => {
    if (!confirm('Are you sure you want to delete this automation rule?')) return;
    try {
      await deleteRuleMutation.mutateAsync({ businessId, ruleId });
    } catch (error) {
      console.error('Failed to delete rule:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium text-gray-900">Automation Rules</h3>
          <p className="text-sm text-gray-500">Automate actions based on triggers and conditions</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Rule
        </button>
      </div>

      {!rules || rules.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
          <Zap className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No automation rules configured</p>
          <p className="text-sm text-gray-400 mt-1">Create rules to automate stage transitions and notifications</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map((rule: AutomationRule) => (
            <div
              key={rule.id}
              className={cn(
                'border rounded-lg transition-all',
                rule.is_active ? 'border-gray-200 bg-white' : 'border-gray-100 bg-gray-50 opacity-60'
              )}
            >
              {/* Rule Header */}
              <div className="flex items-center gap-3 p-4">
                <button
                  onClick={() => setExpandedRuleId(expandedRuleId === rule.id ? null : rule.id)}
                  className="p-1 text-gray-400 hover:text-gray-600"
                >
                  {expandedRuleId === rule.id ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 truncate">{rule.name}</span>
                    <span className={cn(
                      'px-2 py-0.5 text-xs font-medium rounded',
                      rule.visibility === 'customer_visible'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    )}>
                      {rule.visibility === 'customer_visible' ? 'Customer Visible' : 'Business Only'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      {TRIGGER_LABELS[rule.trigger_type] || rule.trigger_type}
                    </span>
                    <span>•</span>
                    <span>{ENTITY_TYPE_LABELS[rule.entity_type] || rule.entity_type}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleActive(rule)}
                    className={cn(
                      'p-2 rounded-lg transition-colors',
                      rule.is_active
                        ? 'text-green-600 hover:bg-green-50'
                        : 'text-gray-400 hover:bg-gray-100'
                    )}
                    title={rule.is_active ? 'Pause rule' : 'Activate rule'}
                  >
                    {rule.is_active ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => setEditingRule(rule)}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteRule(rule.id)}
                    className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Expanded Details */}
              {expandedRuleId === rule.id && (
                <div className="px-4 pb-4 pt-2 border-t border-gray-100 space-y-3">
                  {rule.description && (
                    <p className="text-sm text-gray-600">{rule.description}</p>
                  )}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Conditions:</span>
                      <pre className="mt-1 p-2 bg-gray-50 rounded text-xs overflow-auto">
                        {JSON.stringify(rule.conditions, null, 2) || 'None'}
                      </pre>
                    </div>
                    <div>
                      <span className="text-gray-500">Actions:</span>
                      <pre className="mt-1 p-2 bg-gray-50 rounded text-xs overflow-auto">
                        {JSON.stringify(rule.actions, null, 2) || 'None'}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Rule Modal */}
      <CreateAutomationRuleModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        branchId={branchId}
      />
    </div>
  );
});

/**
 * Business-level Process Stages Tab
 * Original template management functionality
 */
const BusinessProcessStagesTab = memo(function BusinessProcessStagesTab({ businessId }: { businessId: number }) {
  const [activeSubTab, setActiveSubTab] = useState<'stages' | 'rules'>('stages');
  const [stageType, setStageType] = useState<'service' | 'order'>('service');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreateTemplateModal, setShowCreateTemplateModal] = useState(false);
  const [editingStage, setEditingStage] = useState<ProcessStage | null>(null);
  const [isInitializingStages, setIsInitializingStages] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);

  // Fetch templates (which includes stages) - SINGLE API CALL
  const { data: templates, isLoading } = useProcessTemplates(businessId, stageType, {
    enabled: !!businessId,
  });

  // Mutations
  const deleteStageMutation = useDeleteProcessStage();
  const updateStageMutation = useUpdateProcessStage();
  const deleteTemplateMutation = useDeleteTemplate();
  const updateTemplateMutation = useUpdateTemplate();

  // Get the active template and extract stages from it
  // Use selected template if set, otherwise use the default template, or first template
  const activeTemplate = selectedTemplateId
    ? templates?.find((t: ProcessStageTemplate) => t.id === selectedTemplateId)
    : templates?.find((t: ProcessStageTemplate) => t.is_default) || templates?.[0];
  const templateId = activeTemplate?.id || 0;
  const stages = activeTemplate?.stages || [];

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Handle drag end
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = sortedStages.findIndex((s: ProcessStage) => s.id === active.id);
    const newIndex = sortedStages.findIndex((s: ProcessStage) => s.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Reorder stages
    const reorderedStages = arrayMove(sortedStages, oldIndex, newIndex) as ProcessStage[];

    // Update sort_order for all affected stages
    try {
      for (let i = 0; i < reorderedStages.length; i++) {
        const stage = reorderedStages[i];
        if (stage.sort_order !== i) {
          await updateStageMutation.mutateAsync({
            businessId: businessId!,
            stageId: stage.id,
            data: { sort_order: i },
          });
        }
      }
    } catch (error) {
      console.error('Failed to reorder stages:', error);
      alert('Failed to reorder stages. Please try again.');
    }
  };

  // Handle delete stage
  const handleDeleteStage = async (stageId: number, isInitial: boolean, isFinal: boolean) => {
    if (isInitial || isFinal) {
      alert('Cannot delete initial or final stages');
      return;
    }

    if (!confirm('Are you sure you want to delete this stage?')) return;

    try {
      await deleteStageMutation.mutateAsync({ businessId: businessId!, stageId });
    } catch (error) {
      console.error('Failed to delete stage:', error);
      alert('Failed to delete stage. Please try again.');
    }
  };

  // Handle template creation with default stages
  const handleTemplateCreated = async (templateId: number) => {
    setIsInitializingStages(true);
    try {
      // Get default stages for this entity type
      const defaultStages = getDefaultStages(stageType, templateId);

      // Create all default stages
      for (const stageData of defaultStages) {
        await processStageApi.createStage(stageData);
      }

      // Select the newly created template
      setSelectedTemplateId(templateId);

      // Close the modal
      setShowCreateTemplateModal(false);
    } catch (error) {
      console.error('Failed to initialize default stages:', error);
      alert('Template created but failed to initialize default stages. Please add stages manually.');
    } finally {
      setIsInitializingStages(false);
    }
  };

  // Handle template deletion
  const handleDeleteTemplate = async (templateId: number) => {
    if (!confirm('Are you sure you want to delete this template? All associated stages will also be deleted.')) {
      return;
    }

    try {
      await deleteTemplateMutation.mutateAsync({ businessId: businessId!, templateId });

      // If the deleted template was selected, clear selection
      if (selectedTemplateId === templateId) {
        setSelectedTemplateId(null);
      }
    } catch (error) {
      console.error('Failed to delete template:', error);
      alert('Failed to delete template. Please try again.');
    }
  };

  // Handle setting template as default
  const handleSetDefaultTemplate = async (templateId: number) => {
    try {
      await updateTemplateMutation.mutateAsync({
        businessId: businessId!,
        templateId,
        data: { is_default: true },
      });
    } catch (error) {
      console.error('Failed to set default template:', error);
      alert('Failed to set default template. Please try again.');
    }
  };

  // Sort stages by sort_order
  const sortedStages = stages?.sort((a: ProcessStage, b: ProcessStage) => a.sort_order - b.sort_order) || [];

  return (
    <div className="space-y-6">
      {/* Sub-Tab Navigation: Stages vs Automation Rules */}
      <div className="flex items-center gap-1 border-b border-gray-200">
        <button
          onClick={() => setActiveSubTab('stages')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
            activeSubTab === 'stages'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          )}
        >
          <Layers className="w-4 h-4" />
          Process Stages
        </button>
        <button
          onClick={() => setActiveSubTab('rules')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
            activeSubTab === 'rules'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          )}
        >
          <Zap className="w-4 h-4" />
          Automation Rules
        </button>
      </div>

      {/* Automation Rules Tab Content */}
      {activeSubTab === 'rules' && (
        <AutomationRulesSection businessId={businessId} />
      )}

      {/* Stages Tab Content */}
      {activeSubTab === 'stages' && (
        <>
          {/* Type Selector */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStageType('service')}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors',
                'min-h-touch',
                stageType === 'service'
                  ? 'bg-primary-100 text-primary-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              <Briefcase className="w-4 h-4" />
              <span>Service Stages</span>
            </button>
            <button
              onClick={() => setStageType('order')}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors',
                'min-h-touch',
                stageType === 'order'
                  ? 'bg-primary-100 text-primary-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Order Stages</span>
            </button>
          </div>

      {/* Template Management */}
      {templates && templates.length > 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-gray-900">Templates</h4>
            <button
              onClick={() => setShowCreateTemplateModal(true)}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Template
            </button>
          </div>
          <div className="space-y-2">
            {templates.map((template: ProcessStageTemplate) => (
              <div
                key={template.id}
                className={cn(
                  'flex items-center justify-between p-3 rounded-lg border transition-colors cursor-pointer',
                  activeTemplate?.id === template.id
                    ? 'bg-primary-50 border-primary-300'
                    : 'bg-white border-gray-200 hover:border-gray-300'
                )}
                onClick={() => setSelectedTemplateId(template.id)}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{template.name}</span>
                    {template.is_default && (
                      <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                        Default
                      </span>
                    )}
                  </div>
                  {template.description && (
                    <p className="text-sm text-gray-600 mt-0.5">{template.description}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    {template.stages?.length || 0} stages
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  {!template.is_default && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetDefaultTemplate(template.id);
                      }}
                      className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Set as default"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTemplate(template.id);
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                    title="Delete template"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {stageType === 'service' ? 'Service' : 'Order'} Workflow Stages
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Define the workflow stages from {stageType === 'service' ? 'booking' : 'order'} to completion
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          disabled={!templateId}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors min-h-touch disabled:opacity-50 disabled:cursor-not-allowed"
          title={!templateId ? 'No template available. Please create a template first.' : 'Add a new stage'}
        >
          <Plus className="w-5 h-5" />
          <span className="hidden sm:inline">Add Stage</span>
        </button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )}

      {/* Stages List */}
      {!isLoading && sortedStages.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={sortedStages.map((s: ProcessStage) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3">
              {sortedStages.map((stage: ProcessStage, index: number) => (
                <SortableStageCard
                  key={stage.id}
                  stage={stage}
                  index={index}
                  totalStages={sortedStages.length}
                  onEdit={() => setEditingStage(stage)}
                  onDelete={() => handleDeleteStage(stage.id, stage.is_initial, stage.is_final)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Empty State */}
      {!isLoading && sortedStages.length === 0 && (
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No stages configured</h3>
          {!templateId ? (
            <div>
              <p className="text-gray-600 mb-4">
                No template found for {stageType} stages. Create a template to get started.
              </p>
              <button
                onClick={() => setShowCreateTemplateModal(true)}
                disabled={isInitializingStages}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-5 h-5" />
                {isInitializingStages ? 'Creating Template...' : 'Create Template'}
              </button>
              <p className="text-xs text-gray-500 mt-3">
                This will create a template with default stages (Ordered, Confirmed, Completed, etc.)
              </p>
            </div>
          ) : (
            <div>
              <p className="text-gray-600 mb-6">
                Create your first workflow stage to get started
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Stage
              </button>
            </div>
          )}
        </div>
      )}

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-medium text-blue-900">About Process Stages</h4>
            <p className="text-sm text-blue-700 mt-1">
              Process stages define the workflow from start to completion. Initial and final stages
              cannot be deleted. You can add custom stages to match your business process.
            </p>
          </div>
        </div>
      </div>

      {/* Modals */}
      <CreateTemplateModal
        isOpen={showCreateTemplateModal}
        onClose={() => setShowCreateTemplateModal(false)}
        entityType={stageType}
        hasExistingTemplate={templates && templates.length > 0}
        onTemplateCreated={handleTemplateCreated}
      />

      <CreateStageModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        entityType={stageType}
        templateId={templateId}
      />

      <EditStageModal
        isOpen={!!editingStage}
        onClose={() => setEditingStage(null)}
        stage={editingStage}
      />
        </>
      )}
    </div>
  );
});

// ============================================
// Sortable Stage Card Component
// ============================================

interface StageCardProps {
  stage: any;
  index: number;
  totalStages: number;
  onEdit: () => void;
  onDelete: () => void;
}

const SortableStageCard = memo(function SortableStageCard({ stage, index, totalStages, onEdit, onDelete }: StageCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stage.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isProtected = stage.is_initial || stage.is_final;
  const defaultColor = '#6366f1'; // indigo-500

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-testid="stage-card"
      className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-4">
        {/* Drag Handle */}
        <div className="flex items-center gap-2">
          <div {...attributes} {...listeners} className="cursor-move">
            <GripVertical className="w-5 h-5 text-gray-400" />
          </div>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-white font-medium text-sm"
            style={{ backgroundColor: stage.color || defaultColor }}
          >
            {index + 1}
          </div>
        </div>

        {/* Stage Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-semibold text-gray-900">{stage.stage_name}</h4>
                {stage.is_initial && (
                  <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded">
                    Initial
                  </span>
                )}
                {stage.is_final && (
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                    Final
                  </span>
                )}
                {stage.is_cancellation && (
                  <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded">
                    Cancellation
                  </span>
                )}
              </div>
              {stage.description && (
                <p className="text-sm text-gray-600 mt-1">{stage.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                {/* Customer Visibility */}
                {stage.customer_visible !== false ? (
                  <div className="flex items-center gap-1 text-green-600" title="Visible to customers">
                    <Eye className="w-3.5 h-3.5" />
                    <span>Customer visible</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-gray-400" title="Hidden from customers">
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Business only</span>
                  </div>
                )}
                {/* Auto Transition */}
                {stage.auto_transition_delay_minutes && (
                  <div className="flex items-center gap-1 text-gray-600">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Auto: {stage.auto_transition_delay_minutes}m</span>
                  </div>
                )}
                {/* Notifications */}
                {stage.notify_customer && (
                  <div className="flex items-center gap-1 text-blue-600" title="Notifies customer">
                    <Bell className="w-3.5 h-3.5" />
                  </div>
                )}
                {/* Sound */}
                {stage.sound_on_enter && (
                  <div className="flex items-center gap-1 text-purple-600" title={`Sound: ${stage.sound_type || 'subtle'}`}>
                    <Volume2 className="w-3.5 h-3.5" />
                  </div>
                )}
                {/* Queue Position */}
                {stage.show_position && (
                  <div className="flex items-center gap-1 text-amber-600" title="Shows queue position">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={onEdit}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                title="Edit stage"
              >
                <Edit className="w-4 h-4" />
              </button>
              {!isProtected && (
                <button
                  onClick={onDelete}
                  className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                  title="Delete stage"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Flow Arrow */}
      {index < totalStages - 1 && (
        <div className="flex items-center justify-center mt-3 mb-1">
          <div className="w-full h-px bg-gray-200 relative">
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-0 h-0 border-l-8 border-l-gray-200 border-t-4 border-t-transparent border-b-4 border-b-transparent"></div>
          </div>
        </div>
      )}
    </div>
  );
});
