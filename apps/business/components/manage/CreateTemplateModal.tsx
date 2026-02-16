'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '@mot/auth';
import { useCreateTemplate } from '../../hooks/useProcessStages';
import type { ProcessEntityType } from '@mot/api-client';

export interface CreateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: ProcessEntityType;
  hasExistingTemplate?: boolean;
  onTemplateCreated?: (_templateId: number) => void | Promise<void>;
  branchId?: number; // Optional: if provided, creates a branch-specific template
}

export function CreateTemplateModal({ isOpen, onClose, entityType, hasExistingTemplate, onTemplateCreated, branchId }: CreateTemplateModalProps) {
  const { businessId } = useAuth();
  const createTemplateMutation = useCreateTemplate();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    is_default: true,
  });

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: hasExistingTemplate
          ? `${entityType.charAt(0).toUpperCase() + entityType.slice(1)} Workflow`
          : `Default ${entityType.charAt(0).toUpperCase() + entityType.slice(1)} Workflow`,
        description: `Standard workflow for ${entityType} processing`,
        is_default: !hasExistingTemplate, // Default to false if there's already a template
      });
      setError('');
    }
  }, [isOpen, entityType, hasExistingTemplate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Template name is required');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await createTemplateMutation.mutateAsync({
        businessId: businessId!,
        data: {
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          entity_type: entityType,
          is_default: formData.is_default,
          branch_id: branchId, // Include branchId if creating a branch-specific template
        },
      });

      // Call the callback if provided
      if (onTemplateCreated && result?.id) {
        await onTemplateCreated(result.id);
      }

      onClose();
    } catch (err: any) {
      console.error('Failed to create template:', err);
      setError(err.response?.data?.message || 'Failed to create template. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full">
        <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Create Process Template</h3>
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

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-700">
              A template is required to manage process stages. This will create a default template for{' '}
              <strong>{entityType}</strong> workflows.
            </p>
          </div>

          {/* Template Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Template Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="e.g., Default Service Workflow"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows={3}
              placeholder="Optional description of this template"
            />
          </div>

          {/* Set as Default */}
          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.is_default}
                onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">Set as default template</span>
            </label>
            <p className="text-xs text-gray-500 mt-1 ml-6">
              The default template will be used for all new {entityType}s
            </p>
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
              {isSubmitting ? 'Creating...' : 'Create Template'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

