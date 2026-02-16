'use client';

/**
 * Payment Gateway Configuration
 * Admin view for configuring Razorpay settings
 */

import { useState, useEffect } from 'react';
import { Card, Button, Input } from '@mot/ui';
import { Save, CreditCard, Shield, AlertTriangle, CheckCircle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { subscriptionService } from '@mot/api-client';

export default function PaymentGatewayPage() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    gateway_name: 'razorpay',
    key_id: '',
    key_secret: '',
    webhook_secret: '',
    is_test_mode: true,
    is_active: false,
  });

  const { data: config, isLoading } = useQuery({
    queryKey: ['admin-payment-gateway-config'],
    queryFn: () => subscriptionService.adminGetPaymentGatewayConfig(),
  });

  const updateMutation = useMutation({
    mutationFn: (data: typeof formData) => subscriptionService.adminUpdatePaymentGatewayConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payment-gateway-config'] });
      alert('Payment gateway configuration updated successfully!');
    },
    onError: () => {
      alert('Failed to update configuration. Please try again.');
    },
  });

  useEffect(() => {
    if (config) {
      setFormData({
        gateway_name: config.gateway_name || 'razorpay',
        key_id: config.key_id || '',
        key_secret: '',
        webhook_secret: '',
        is_test_mode: config.is_test_mode ?? true,
        is_active: config.is_active ?? false,
      });
    }
  }, [config]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-lg bg-primary/10">
            <CreditCard className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Payment Gateway</h1>
            <p className="text-muted-foreground mt-1">Configure Razorpay payment settings</p>
          </div>
        </div>

        {/* Status Banner */}
        <Card className={`p-4 ${formData.is_active ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
          <div className="flex items-center gap-3">
            {formData.is_active ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium text-green-800">Payment Gateway Active</p>
                  <p className="text-sm text-green-600">
                    {formData.is_test_mode ? 'Running in TEST mode' : 'Running in LIVE mode'}
                  </p>
                </div>
              </>
            ) : (
              <>
                <AlertTriangle className="w-5 h-5 text-yellow-600" />
                <div>
                  <p className="font-medium text-yellow-800">Payment Gateway Inactive</p>
                  <p className="text-sm text-yellow-600">Configure and activate to accept payments</p>
                </div>
              </>
            )}
          </div>
        </Card>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* API Keys */}
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">API Credentials</h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Key ID</label>
                <Input
                  value={formData.key_id}
                  onChange={(e) => setFormData({ ...formData, key_id: e.target.value })}
                  placeholder="rzp_test_xxxxxxxxxxxxx"
                />
                <p className="text-xs text-muted-foreground mt-1">Your Razorpay Key ID</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Key Secret</label>
                <Input
                  type="password"
                  value={formData.key_secret}
                  onChange={(e) => setFormData({ ...formData, key_secret: e.target.value })}
                  placeholder="Enter new secret to update"
                />
                <p className="text-xs text-muted-foreground mt-1">Leave blank to keep existing secret</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Webhook Secret</label>
                <Input
                  type="password"
                  value={formData.webhook_secret}
                  onChange={(e) => setFormData({ ...formData, webhook_secret: e.target.value })}
                  placeholder="Enter webhook secret"
                />
                <p className="text-xs text-muted-foreground mt-1">For verifying webhook signatures</p>
              </div>
            </div>
          </Card>

          {/* Settings */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Settings</h2>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_test_mode}
                  onChange={(e) => setFormData({ ...formData, is_test_mode: e.target.checked })}
                  className="w-5 h-5"
                />
                <div>
                  <p className="font-medium">Test Mode</p>
                  <p className="text-sm text-muted-foreground">Use test credentials (no real payments)</p>
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-5 h-5"
                />
                <div>
                  <p className="font-medium">Active</p>
                  <p className="text-sm text-muted-foreground">Enable payment processing</p>
                </div>
              </label>
            </div>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button type="submit" disabled={updateMutation.isPending}>
              <Save className="w-4 h-4 mr-2" />
              {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

