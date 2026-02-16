'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '@mot/auth';
import { useCreateProcessStage } from '../../hooks/useProcessStages';
import type { ProcessEntityType } from '@mot/api-client';

interface CreateStageModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: ProcessEntityType;
  templateId: number;
}

export function CreateStageModal({ isOpen, onClose, entityType: _entityType, templateId }: CreateStageModalProps) {
  const { businessId } = useAuth();
  const createStageMutation = useCreateProcessStage();

  const [formData, setFormData] = useState({
    stage_name: '',
    stage_key: '',
    description: '',
    color: '#6366f1',
    notify_customer: false,
    notify_business: false,
    auto_transition: false,
    auto_transition_delay_minutes: 0,
  });

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        stage_name: '',
        stage_key: '',
        description: '',
        color: '#6366f1',
        notify_customer: false,
        notify_business: false,
        auto_transition: false,
        auto_transition_delay_minutes: 0,
      });
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.stage_name.trim()) {
      setError('Stage name is required');
      return;
    }

    if (!formData.stage_key.trim()) {
      setError('Stage key is required');
      return;
    }

    setIsSubmitting(true);

    try {
      await createStageMutation.mutateAsync({
        businessId: businessId!,
        data: {
          template_id: templateId,
          stage_name: formData.stage_name.trim(),
          stage_key: formData.stage_key.trim().toLowerCase().replace(/\s+/g, '_'),
          description: formData.description.trim() || undefined,
          color: formData.color,
          sort_order: 999, // Will be reordered via drag-and-drop
          notify_customer: formData.notify_customer,
          notify_business: formData.notify_business,
          auto_transition: formData.auto_transition,
          auto_transition_delay_minutes: formData.auto_transition ? formData.auto_transition_delay_minutes : undefined,
        },
      });

      onClose();
    } catch (err: any) {
      console.error('Failed to create stage:', err);
      setError(err.response?.data?.message || 'Failed to create stage. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Auto-generate stage key from name
  const handleNameChange = (name: string) => {
    setFormData({
      ...formData,
      stage_name: name,
      stage_key: name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Create New Stage</h3>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Stage Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Stage Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.stage_name}
              onChange={(e) => handleNameChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="e.g., In Progress"
              required
            />
          </div>

          {/* Stage Key */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Stage Key <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.stage_key}
              onChange={(e) => setFormData({ ...formData, stage_key: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono text-sm"
              placeholder="e.g., in_progress"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Unique identifier (lowercase, underscores only)</p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows={3}
              placeholder="Optional description of this stage"
            />
          </div>

          {/* Color */}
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
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono text-sm"
                placeholder="#6366f1"
              />
            </div>
          </div>

          {/* Notifications */}
          <div className="space-y-3">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.notify_customer}
                onChange={(e) => setFormData({ ...formData, notify_customer: e.target.checked })}
                className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">Notify customer when entering this stage</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.notify_business}
                onChange={(e) => setFormData({ ...formData, notify_business: e.target.checked })}
                className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">Notify business when entering this stage</span>
            </label>
          </div>

          {/* Auto Transition */}
          <div className="space-y-3">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.auto_transition}
                onChange={(e) => setFormData({ ...formData, auto_transition: e.target.checked })}
                className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">Auto-transition to next stage</span>
            </label>

            {formData.auto_transition && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Delay (minutes)</label>
                <input
                  type="number"
                  value={formData.auto_transition_delay_minutes}
                  onChange={(e) =>
                    setFormData({ ...formData, auto_transition_delay_minutes: parseInt(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  min="0"
                  placeholder="0"
                />
              </div>
            )}
          </div>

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
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create Stage'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

