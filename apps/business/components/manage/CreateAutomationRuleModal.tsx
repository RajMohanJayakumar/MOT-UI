'use client';

import { useState, useEffect } from 'react';
import { X, AlertCircle, Zap, Eye, Target, Play } from 'lucide-react';
import { useAuth } from '@mot/auth';
import { useCreateAutomationRule } from '../../hooks/useProcessStages';
import type { ProcessEntityType, RuleTriggerType, RuleVisibility } from '@mot/api-client';
import { cn } from '@mot/ui';

interface CreateAutomationRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  branchId?: number;
}

const ENTITY_TYPES: { value: ProcessEntityType | string; label: string; description: string }[] = [
  { value: 'order', label: 'Order', description: 'Order fulfillment workflow' },
  { value: 'service', label: 'Service', description: 'Service booking workflow' },
  { value: 'queue', label: 'Queue', description: 'Queue management' },
  { value: 'waitlist', label: 'Waitlist', description: 'Waitlist entries' },
  { value: 'booking', label: 'Booking', description: 'Appointment bookings' },
];

const TRIGGER_TYPES: { value: RuleTriggerType; label: string; description: string }[] = [
  { value: 'on_create', label: 'On Create', description: 'When a new item is created' },
  { value: 'on_stage_change', label: 'On Stage Change', description: 'When item moves to a different stage' },
  { value: 'on_sla_breach', label: 'On SLA Breach', description: 'When SLA time limit is exceeded' },
  { value: 'on_time_elapsed', label: 'On Time Elapsed', description: 'After a specific duration' },
  { value: 'on_qr_scan', label: 'On QR Scan', description: 'When customer scans QR code' },
  { value: 'on_check_in', label: 'On Check-in', description: 'When customer checks in' },
  { value: 'on_position_change', label: 'On Position Change', description: 'When queue position changes' },
  { value: 'manual', label: 'Manual', description: 'Triggered manually by staff' },
  { value: 'scheduled', label: 'Scheduled', description: 'At scheduled times' },
];

const ACTION_TYPES = [
  { value: 'move_to_stage', label: 'Move to Stage', description: 'Transition to a specific stage' },
  { value: 'notify_customer', label: 'Notify Customer', description: 'Send notification to customer' },
  { value: 'notify_staff', label: 'Notify Staff', description: 'Send notification to staff' },
  { value: 'play_sound', label: 'Play Sound', description: 'Play sound on customer device' },
  { value: 'update_field', label: 'Update Field', description: 'Update a field value' },
  { value: 'send_email', label: 'Send Email', description: 'Send email notification' },
  { value: 'send_sms', label: 'Send SMS', description: 'Send SMS notification' },
];

export function CreateAutomationRuleModal({ isOpen, onClose, branchId }: CreateAutomationRuleModalProps) {
  const { businessId } = useAuth();
  const createRuleMutation = useCreateAutomationRule();

  const [activeStep, setActiveStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    entity_type: 'order' as ProcessEntityType | string,
    trigger_type: 'on_create' as RuleTriggerType,
    visibility: 'business_only' as RuleVisibility,
    priority: 0,
    is_active: true,
    conditions: {} as Record<string, unknown>,
    actions: { type: 'notify_customer', config: {} } as Record<string, unknown>,
  });

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveStep(1);
      setFormData({
        name: '',
        description: '',
        entity_type: 'order',
        trigger_type: 'on_create',
        visibility: 'business_only',
        priority: 0,
        is_active: true,
        conditions: {},
        actions: { type: 'notify_customer', config: {} },
      });
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    setError('');

    if (!formData.name.trim()) {
      setError('Rule name is required');
      return;
    }

    setIsSubmitting(true);

    try {
      await createRuleMutation.mutateAsync({
        businessId: businessId!,
        data: {
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          entity_type: formData.entity_type as ProcessEntityType,
          trigger_type: formData.trigger_type,
          visibility: formData.visibility,
          priority: formData.priority,
          is_active: formData.is_active,
          conditions: Object.keys(formData.conditions).length > 0 ? formData.conditions : undefined,
          actions: formData.actions,
          branch_id: branchId,
        },
      });

      onClose();
    } catch (err: any) {
      console.error('Failed to create rule:', err);
      setError(err.response?.data?.message || 'Failed to create rule. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const steps = [
    { id: 1, label: 'Basic Info', icon: Zap },
    { id: 2, label: 'Trigger', icon: Target },
    { id: 3, label: 'Actions', icon: Play },
    { id: 4, label: 'Settings', icon: Eye },
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Create Automation Rule</h3>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Steps */}
        <div className="border-b border-gray-200 px-6 py-3">
          <div className="flex items-center gap-2">
            {steps.map((step, idx) => (
              <div key={step.id} className="flex items-center">
                <button
                  onClick={() => setActiveStep(step.id)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                    activeStep === step.id
                      ? 'bg-primary-100 text-primary-700'
                      : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  <step.icon className="w-4 h-4" />
                  {step.label}
                </button>
                {idx < steps.length - 1 && <span className="mx-1 text-gray-300">→</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 1: Basic Info */}
          {activeStep === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rule Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="e.g., Auto-confirm new orders"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={3}
                  placeholder="Describe what this rule does..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Entity Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {ENTITY_TYPES.map((type) => (
                    <label
                      key={type.value}
                      className={cn(
                        'flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors',
                        formData.entity_type === type.value
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      )}
                    >
                      <input
                        type="radio"
                        name="entity_type"
                        value={type.value}
                        checked={formData.entity_type === type.value}
                        onChange={(e) => setFormData({ ...formData, entity_type: e.target.value as ProcessEntityType })}
                        className="mt-1"
                      />
                      <div>
                        <p className="font-medium text-gray-900">{type.label}</p>
                        <p className="text-xs text-gray-500">{type.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Trigger */}
          {activeStep === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Trigger Type</label>
                <div className="space-y-2">
                  {TRIGGER_TYPES.map((trigger) => (
                    <label
                      key={trigger.value}
                      className={cn(
                        'flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors',
                        formData.trigger_type === trigger.value
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      )}
                    >
                      <input
                        type="radio"
                        name="trigger_type"
                        value={trigger.value}
                        checked={formData.trigger_type === trigger.value}
                        onChange={(e) => setFormData({ ...formData, trigger_type: e.target.value as RuleTriggerType })}
                        className="mt-1"
                      />
                      <div>
                        <p className="font-medium text-gray-900">{trigger.label}</p>
                        <p className="text-xs text-gray-500">{trigger.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Actions */}
          {activeStep === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Action to Execute</label>
                <div className="space-y-2">
                  {ACTION_TYPES.map((action) => (
                    <label
                      key={action.value}
                      className={cn(
                        'flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors',
                        (formData.actions as any).type === action.value
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      )}
                    >
                      <input
                        type="radio"
                        name="action_type"
                        value={action.value}
                        checked={(formData.actions as any).type === action.value}
                        onChange={(e) => setFormData({ ...formData, actions: { type: e.target.value, config: {} } })}
                        className="mt-1"
                      />
                      <div>
                        <p className="font-medium text-gray-900">{action.label}</p>
                        <p className="text-xs text-gray-500">{action.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Settings */}
          {activeStep === 4 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Visibility</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="visibility"
                      value="business_only"
                      checked={formData.visibility === 'business_only'}
                      onChange={() => setFormData({ ...formData, visibility: 'business_only' })}
                    />
                    <span className="text-sm">Business Only</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="visibility"
                      value="customer_visible"
                      checked={formData.visibility === 'customer_visible'}
                      onChange={() => setFormData({ ...formData, visibility: 'customer_visible' })}
                    />
                    <span className="text-sm">Customer Visible</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <input
                  type="number"
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  min="0"
                />
                <p className="text-xs text-gray-500 mt-1">Higher priority rules execute first</p>
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Activate rule immediately</span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => activeStep > 1 ? setActiveStep(activeStep - 1) : onClose()}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            disabled={isSubmitting}
          >
            {activeStep === 1 ? 'Cancel' : 'Back'}
          </button>
          <div className="flex items-center gap-2">
            {activeStep < 4 ? (
              <button
                type="button"
                onClick={() => setActiveStep(activeStep + 1)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Creating...' : 'Create Rule'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

