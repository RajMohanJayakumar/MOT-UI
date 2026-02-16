'use client';

/**
 * Plan Form Modal
 * Modal for creating/editing subscription plans
 */

	import React, { useState, useEffect } from 'react';
import { X, CreditCard, Plus, Trash2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { subscriptionService, SubscriptionPlan } from '@mot/api-client';

interface PlanFormModalProps {
  plan?: SubscriptionPlan | null;
  onClose: () => void;
}

interface PlanFeature {
  name: string;
  feature_type: 'boolean' | 'limit' | 'quota';
  value_boolean?: boolean;
  value_limit?: number;
}

export function PlanFormModal({ plan, onClose }: PlanFormModalProps) {
  const queryClient = useQueryClient();
  const isEdit = !!plan;

  const [formData, setFormData] = useState({
    plan_code: '',
    name: '',
    description: '',
    price_monthly: 0,
    price_yearly: 0,
    currency: 'INR',
    trial_days: 0,
    is_popular: false,
    is_active: true,
  });

  const [features, setFeatures] = useState<PlanFeature[]>([]);

  useEffect(() => {
    if (plan) {
      // Cast to any to access optional fields that may not be in the type
      const planData = plan as any;
      setFormData({
        plan_code: plan.code || planData.plan_code || '',
        name: plan.name || planData.plan_name || '',
        description: plan.description || '',
        price_monthly: plan.price_monthly || 0,
        price_yearly: plan.price_yearly || 0,
        currency: plan.currency || 'INR',
        trial_days: plan.trial_days || 0,
        is_popular: planData.is_popular || plan.is_featured || false,
        is_active: plan.is_active ?? true,
      });
      setFeatures(plan.features?.map(f => ({
        name: f.feature_name || (f as any).name || '',
        feature_type: f.feature_type,
        value_boolean: f.is_enabled,
        value_limit: f.limit_value,
      })) || []);
    }
  }, [plan]);

  const createMutation = useMutation({
    mutationFn: (data: any) => subscriptionService.adminCreatePlan(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subscription-plans'] });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      subscriptionService.adminUpdatePlan(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subscription-plans'] });
      onClose();
    },
  });

  const isLoading = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submitData = { ...formData, features };
    if (isEdit) {
      updateMutation.mutate({ id: plan!.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const addFeature = () => {
    setFeatures([...features, { name: '', feature_type: 'boolean', value_boolean: true }]);
  };

  const removeFeature = (index: number) => {
    setFeatures(features.filter((_, i) => i !== index));
  };

  const updateFeature = (index: number, field: keyof PlanFeature, value: any) => {
    const newFeatures = [...features];
    newFeatures[index] = { ...newFeatures[index], [field]: value };
    setFeatures(newFeatures);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-900">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <CreditCard className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-xl font-semibold">{isEdit ? 'Edit Plan' : 'Create Plan'}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Plan Code *</label>
                <input
                  type="text"
                  value={formData.plan_code}
                  onChange={(e) => setFormData({ ...formData, plan_code: e.target.value.toLowerCase() })}
                  placeholder="e.g., pro, enterprise"
                  required
                  disabled={isEdit}
                  className="w-full px-3 py-2 border rounded-lg disabled:bg-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Professional"
                  required
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Monthly Price</label>
                <input type="number" value={formData.price_monthly} onChange={(e) => setFormData({ ...formData, price_monthly: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Yearly Price</label>
                <input type="number" value={formData.price_yearly} onChange={(e) => setFormData({ ...formData, price_yearly: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Currency</label>
                <select value={formData.currency} onChange={(e) => setFormData({ ...formData, currency: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>
            {/* Trial & Flags */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Trial Days</label>
                <input type="number" value={formData.trial_days} onChange={(e) => setFormData({ ...formData, trial_days: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <label className="flex items-center gap-2 pt-6">
                <input type="checkbox" checked={formData.is_popular} onChange={(e) => setFormData({ ...formData, is_popular: e.target.checked })} className="w-4 h-4" />
                <span className="text-sm">Popular Plan</span>
              </label>
              <label className="flex items-center gap-2 pt-6">
                <input type="checkbox" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="w-4 h-4" />
                <span className="text-sm">Active</span>
              </label>
            </div>

            {/* Features */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium">Features</label>
                <button type="button" onClick={addFeature} className="text-sm text-primary hover:underline flex items-center gap-1">
                  <Plus className="w-4 h-4" /> Add Feature
                </button>
              </div>
              <div className="space-y-2">
                {features.map((feature, index) => (
                  <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <input
                      type="text"
                      value={feature.name}
                      onChange={(e) => updateFeature(index, 'name', e.target.value)}
                      placeholder="Feature name"
                      className="flex-1 px-2 py-1 border rounded text-sm"
                    />
                    <select
                      value={feature.feature_type}
                      onChange={(e) => updateFeature(index, 'feature_type', e.target.value)}
                      className="px-2 py-1 border rounded text-sm"
                    >
                      <option value="boolean">Boolean</option>
                      <option value="limit">Limit</option>
                      <option value="quota">Quota</option>
                    </select>
                    {feature.feature_type === 'boolean' ? (
                      <input type="checkbox" checked={feature.value_boolean} onChange={(e) => updateFeature(index, 'value_boolean', e.target.checked)} className="w-4 h-4" />
                    ) : (
                      <input type="number" value={feature.value_limit || 0} onChange={(e) => updateFeature(index, 'value_limit', Number(e.target.value))} className="w-20 px-2 py-1 border rounded text-sm" placeholder="Limit" />
                    )}
                    <button type="button" onClick={() => removeFeature(index)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {features.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No features added yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
            <button type="button" onClick={onClose} disabled={isLoading} className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={isLoading} className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
              {isLoading ? 'Saving...' : isEdit ? 'Update Plan' : 'Create Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

