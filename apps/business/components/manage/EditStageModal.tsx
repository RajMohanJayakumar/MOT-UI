'use client';

import { useState, useEffect } from 'react';
import { X, Eye, Bell, Clock, Volume2 } from 'lucide-react';
import { useAuth } from '@mot/auth';
import { useUpdateProcessStage } from '../../hooks/useProcessStages';
import type { ProcessStage, SoundType } from '@mot/api-client';

export interface EditStageModalProps {
  isOpen: boolean;
  onClose: () => void;
  stage: ProcessStage | null;
  onStageUpdated?: () => void; // Optional callback after stage is updated
}

const SOUND_TYPES: { value: SoundType; label: string; description: string }[] = [
  { value: 'none', label: 'None', description: 'No sound notification' },
  { value: 'subtle', label: 'Subtle', description: 'Soft notification sound' },
  { value: 'attention', label: 'Attention', description: 'Moderate alert sound' },
  { value: 'urgent', label: 'Urgent', description: 'Loud urgent alert' },
];

export function EditStageModal({ isOpen, onClose, stage, onStageUpdated }: EditStageModalProps) {
  const { businessId } = useAuth();
  const updateStageMutation = useUpdateProcessStage();

  const [formData, setFormData] = useState({
    stage_name: '',
    description: '',
    color: '#6366f1',
    notify_customer: false,
    notify_business: false,
    auto_transition: false,
    auto_transition_delay_minutes: 0,
    // Customer Visibility
    customer_visible: true,
    customer_label: '',
    customer_description: '',
    show_position: false,
    show_eta: false,
    // Notification Settings
    sound_on_enter: false,
    sound_type: 'none' as SoundType,
    push_on_enter: false,
    email_on_enter: false,
    sms_on_enter: false,
    // SLA Settings
    sla_warning_minutes: 0,
    sla_breach_minutes: 0,
  });

  const [activeTab, setActiveTab] = useState<'basic' | 'visibility' | 'notifications' | 'sla'>('basic');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && stage) {
      setFormData({
        stage_name: stage.stage_name,
        description: stage.description || '',
        color: stage.color || '#6366f1',
        notify_customer: stage.notify_customer,
        notify_business: stage.notify_business,
        auto_transition: stage.auto_transition,
        auto_transition_delay_minutes: stage.auto_transition_delay_minutes || 0,
        // Customer Visibility
        customer_visible: stage.customer_visible ?? true,
        customer_label: stage.customer_label || '',
        customer_description: stage.customer_description || '',
        show_position: stage.show_position ?? false,
        show_eta: stage.show_eta ?? false,
        // Notification Settings
        sound_on_enter: stage.sound_on_enter ?? false,
        sound_type: stage.sound_type || 'none',
        push_on_enter: stage.push_on_enter ?? false,
        email_on_enter: stage.email_on_enter ?? false,
        sms_on_enter: stage.sms_on_enter ?? false,
        // SLA Settings
        sla_warning_minutes: stage.sla_warning_minutes || 0,
        sla_breach_minutes: stage.sla_breach_minutes || 0,
      });
      setActiveTab('basic');
      setError('');
    }
  }, [isOpen, stage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.stage_name.trim()) {
      setError('Stage name is required');
      return;
    }

    if (!stage) return;

    setIsSubmitting(true);

    try {
      await updateStageMutation.mutateAsync({
        businessId: businessId!,
        stageId: stage.id,
        data: {
          stage_name: formData.stage_name.trim(),
          description: formData.description.trim() || undefined,
          color: formData.color,
          notify_customer: formData.notify_customer,
          notify_business: formData.notify_business,
          auto_transition: formData.auto_transition,
          auto_transition_delay_minutes: formData.auto_transition ? formData.auto_transition_delay_minutes : undefined,
          // Customer Visibility
          customer_visible: formData.customer_visible,
          customer_label: formData.customer_label.trim() || undefined,
          customer_description: formData.customer_description.trim() || undefined,
          show_position: formData.show_position,
          show_eta: formData.show_eta,
          // Notification Settings
          sound_on_enter: formData.sound_on_enter,
          sound_type: formData.sound_type,
          push_on_enter: formData.push_on_enter,
          email_on_enter: formData.email_on_enter,
          sms_on_enter: formData.sms_on_enter,
          // SLA Settings
          sla_warning_minutes: formData.sla_warning_minutes || undefined,
          sla_breach_minutes: formData.sla_breach_minutes || undefined,
        },
      });

      onStageUpdated?.();
      onClose();
    } catch (err: any) {
      console.error('Failed to update stage:', err);
      setError(err.response?.data?.message || 'Failed to update stage. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !stage) return null;

  const isProtected = stage.is_initial || stage.is_final;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Edit Stage</h3>
            {isProtected && (
              <p className="text-sm text-amber-600 mt-1">
                This is a protected stage. Some fields cannot be modified.
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 px-6">
          <nav className="flex gap-4 -mb-px">
            {[
              { id: 'basic', label: 'Basic', icon: null },
              { id: 'visibility', label: 'Customer View', icon: Eye },
              { id: 'notifications', label: 'Notifications', icon: Bell },
              { id: 'sla', label: 'SLA', icon: Clock },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.icon && <tab.icon className="w-4 h-4" />}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Basic Tab */}
          {activeTab === 'basic' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stage Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.stage_name}
                  onChange={(e) => setFormData({ ...formData, stage_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="e.g., In Progress"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stage Key</label>
                <input
                  type="text"
                  value={stage.stage_key}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
                  disabled
                />
                <p className="text-xs text-gray-500 mt-1">Stage key cannot be changed</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={2}
                  placeholder="Optional description"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                    placeholder="#6366f1"
                  />
                </div>
              </div>
              <div className="space-y-3">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.auto_transition}
                    onChange={(e) => setFormData({ ...formData, auto_transition: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">Auto-transition to next stage</span>
                </label>
                {formData.auto_transition && (
                  <div className="ml-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Delay (minutes)</label>
                    <input
                      type="number"
                      value={formData.auto_transition_delay_minutes}
                      onChange={(e) => setFormData({ ...formData, auto_transition_delay_minutes: parseInt(e.target.value) || 0 })}
                      className="w-32 px-3 py-2 border border-gray-300 rounded-lg"
                      min="0"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Customer Visibility Tab */}
          {activeTab === 'visibility' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-700">
                  Configure what customers see when tracking their order/service progress.
                </p>
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.customer_visible}
                  onChange={(e) => setFormData({ ...formData, customer_visible: e.target.checked })}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Visible to customers</span>
              </label>
              {formData.customer_visible && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Customer-facing Label</label>
                    <input
                      type="text"
                      value={formData.customer_label}
                      onChange={(e) => setFormData({ ...formData, customer_label: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder={`Leave empty to use "${formData.stage_name}"`}
                    />
                    <p className="text-xs text-gray-500 mt-1">Optional friendly name shown to customers</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Customer Description</label>
                    <textarea
                      value={formData.customer_description}
                      onChange={(e) => setFormData({ ...formData, customer_description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      rows={2}
                      placeholder="e.g., Your order is being prepared by our team"
                    />
                  </div>
                  <div className="space-y-3 pt-2">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.show_position}
                        onChange={(e) => setFormData({ ...formData, show_position: e.target.checked })}
                        className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                      />
                      <span className="text-sm text-gray-700">Show queue position (e.g., &quot;3 ahead of you&quot;)</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.show_eta}
                        onChange={(e) => setFormData({ ...formData, show_eta: e.target.checked })}
                        className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                      />
                      <span className="text-sm text-gray-700">Show estimated time (e.g., &quot;~15 min&quot;)</span>
                    </label>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-gray-900">Business Notifications</h4>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.notify_business}
                    onChange={(e) => setFormData({ ...formData, notify_business: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">Notify staff when item enters this stage</span>
                </label>
              </div>
              <div className="border-t border-gray-200 pt-4 space-y-3">
                <h4 className="text-sm font-medium text-gray-900">Customer Notifications</h4>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.notify_customer}
                    onChange={(e) => setFormData({ ...formData, notify_customer: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">Send notification to customer</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.push_on_enter}
                    onChange={(e) => setFormData({ ...formData, push_on_enter: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">Push notification</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.email_on_enter}
                    onChange={(e) => setFormData({ ...formData, email_on_enter: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">Email notification</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.sms_on_enter}
                    onChange={(e) => setFormData({ ...formData, sms_on_enter: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">SMS notification</span>
                </label>
              </div>
              <div className="border-t border-gray-200 pt-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-gray-500" />
                  <h4 className="text-sm font-medium text-gray-900">Sound Alert</h4>
                </div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.sound_on_enter}
                    onChange={(e) => setFormData({ ...formData, sound_on_enter: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">Play sound on customer&apos;s device</span>
                </label>
                {formData.sound_on_enter && (
                  <div className="ml-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Sound Type</label>
                    <div className="grid grid-cols-2 gap-2">
                      {SOUND_TYPES.map((sound) => (
                        <label
                          key={sound.value}
                          className={`flex items-center gap-2 p-2 border rounded-lg cursor-pointer transition-colors ${
                            formData.sound_type === sound.value
                              ? 'border-primary-500 bg-primary-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <input
                            type="radio"
                            name="sound_type"
                            value={sound.value}
                            checked={formData.sound_type === sound.value}
                            onChange={(e) => setFormData({ ...formData, sound_type: e.target.value as SoundType })}
                            className="sr-only"
                          />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{sound.label}</p>
                            <p className="text-xs text-gray-500">{sound.description}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SLA Tab */}
          {activeTab === 'sla' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-sm text-amber-700">
                  Set time thresholds to track how long items stay in this stage.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Warning Threshold (minutes)</label>
                <input
                  type="number"
                  value={formData.sla_warning_minutes || ''}
                  onChange={(e) => setFormData({ ...formData, sla_warning_minutes: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  min="0"
                  placeholder="e.g., 15"
                />
                <p className="text-xs text-gray-500 mt-1">Show warning indicator after this time</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Breach Threshold (minutes)</label>
                <input
                  type="number"
                  value={formData.sla_breach_minutes || ''}
                  onChange={(e) => setFormData({ ...formData, sla_breach_minutes: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  min="0"
                  placeholder="e.g., 30"
                />
                <p className="text-xs text-gray-500 mt-1">Mark as breached after this time</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

