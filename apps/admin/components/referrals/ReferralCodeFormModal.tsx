'use client';

/**
 * Referral Code Form Modal
 * Modal for creating/editing referral codes
 */

	import React, { useState, useEffect } from 'react';
import { X, Gift } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { subscriptionService, ReferralCode } from '@mot/api-client';

interface ReferralCodeFormModalProps {
  code?: ReferralCode | null;
  onClose: () => void;
}

export function ReferralCodeFormModal({ code, onClose }: ReferralCodeFormModalProps) {
  const queryClient = useQueryClient();
  const isEdit = !!code;

  const [formData, setFormData] = useState({
    code: '',
    code_type: 'promo' as 'referral' | 'promo' | 'partner' | 'affiliate',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: 10,
    max_discount_amount: 0,
    usage_limit: 0,
    per_user_limit: 1,
    min_purchase_amount: 0,
    valid_from: '',
    valid_until: '',
    applicable_plans: [] as string[],
    reward_points_for_referrer: 0,
    reward_points_for_referee: 0,
    is_active: true,
  });

  useEffect(() => {
    if (code) {
      // Cast to any to access optional fields that may not be in the type
      const codeData = code as any;
      setFormData({
        code: code.code || '',
        code_type: code.code_type || 'promo',
        discount_type: code.discount_type || 'percentage',
        discount_value: code.discount_value || 10,
        max_discount_amount: codeData.max_discount || 0,
        usage_limit: code.usage_limit || 0,
        per_user_limit: code.per_user_limit || 1,
        min_purchase_amount: codeData.min_purchase_amount || 0,
        valid_from: code.valid_from ? code.valid_from.split('T')[0] : '',
        valid_until: code.valid_until ? code.valid_until.split('T')[0] : '',
        applicable_plans: codeData.applicable_plans || [],
        reward_points_for_referrer: code.referrer_reward_points || 0,
        reward_points_for_referee: code.referee_reward_points || 0,
        is_active: code.is_active ?? true,
      });
    }
  }, [code]);

  const createMutation = useMutation({
    mutationFn: (data: any) => subscriptionService.adminCreateReferralCode(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-referral-codes'] });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      subscriptionService.adminUpdateReferralCode(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-referral-codes'] });
      onClose();
    },
  });

  const isLoading = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      updateMutation.mutate({ id: code!.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData({ ...formData, code: result });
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
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <Gift className="w-5 h-5 text-purple-600" />
            </div>
            <h2 className="text-xl font-semibold">{isEdit ? 'Edit Referral Code' : 'Create Referral Code'}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            {/* Code & Type */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Code *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., SUMMER20"
                    required
                    disabled={isEdit}
                    className="flex-1 px-3 py-2 border rounded-lg disabled:bg-gray-100 font-mono"
                  />
                  {!isEdit && (
                    <button type="button" onClick={generateCode} className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm">
                      Generate
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Type</label>
                <select
                  value={formData.code_type}
                  onChange={(e) => setFormData({ ...formData, code_type: e.target.value as any })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="promo">Promo</option>
                  <option value="referral">Referral</option>
                  <option value="partner">Partner</option>
                  <option value="affiliate">Affiliate</option>
                </select>
              </div>
            </div>

            {/* Discount */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Discount Type</label>
                <select value={formData.discount_type} onChange={(e) => setFormData({ ...formData, discount_type: e.target.value as any })} className="w-full px-3 py-2 border rounded-lg">
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Discount Value</label>
                <input type="number" value={formData.discount_value} onChange={(e) => setFormData({ ...formData, discount_value: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Max Discount (₹)</label>
                <input type="number" value={formData.max_discount_amount} onChange={(e) => setFormData({ ...formData, max_discount_amount: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" placeholder="0 = no limit" />
              </div>
            </div>
            {/* Usage Limits */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Total Usage Limit</label>
                <input type="number" value={formData.usage_limit} onChange={(e) => setFormData({ ...formData, usage_limit: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" placeholder="0 = unlimited" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Per User Limit</label>
                <input type="number" value={formData.per_user_limit} onChange={(e) => setFormData({ ...formData, per_user_limit: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Min Purchase (₹)</label>
                <input type="number" value={formData.min_purchase_amount} onChange={(e) => setFormData({ ...formData, min_purchase_amount: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
            </div>

            {/* Validity Period */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Valid From</label>
                <input type="date" value={formData.valid_from} onChange={(e) => setFormData({ ...formData, valid_from: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Valid Until</label>
                <input type="date" value={formData.valid_until} onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
            </div>

            {/* Reward Points (for referral type) */}
            {formData.code_type === 'referral' && (
              <div className="grid grid-cols-2 gap-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <div>
                  <label className="block text-sm font-medium mb-1">Points for Referrer</label>
                  <input type="number" value={formData.reward_points_for_referrer} onChange={(e) => setFormData({ ...formData, reward_points_for_referrer: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Points for Referee</label>
                  <input type="number" value={formData.reward_points_for_referee} onChange={(e) => setFormData({ ...formData, reward_points_for_referee: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
                </div>
              </div>
            )}

            {/* Active Toggle */}
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="w-4 h-4" />
              <span className="text-sm font-medium">Active</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex gap-3 p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
            <button type="button" onClick={onClose} disabled={isLoading} className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={isLoading} className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50">
              {isLoading ? 'Saving...' : isEdit ? 'Update Code' : 'Create Code'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

