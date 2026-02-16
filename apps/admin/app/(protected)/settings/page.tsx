/**
 * Admin Settings Page
 * 
 * Platform configuration and settings (Super Admin only)
 */

'use client';

import { useState, useEffect } from 'react';
import { Settings, Save, Shield, Bell, Globe, DollarSign } from 'lucide-react';
import { useAdminPlatformSettings, useUpdatePlatformSettings } from '@mot/api-client/hooks';
import { useLogAction } from '@mot/audit-log';
import { useAuthStore } from '@mot/auth';

export default function AdminSettingsPage() {
  const { availableRoles } = useAuthStore();
  const { data: settings, isLoading } = useAdminPlatformSettings();
  const updateMutation = useUpdatePlatformSettings();
  const logAction = useLogAction();

  // Local state for form
  const [formData, setFormData] = useState({
    platform_name: '',
    platform_email: '',
    support_email: '',
    commission_rate: 0,
    min_order_amount: 0,
    max_order_amount: 0,
    enable_notifications: true,
    enable_email_notifications: true,
    enable_sms_notifications: false,
    maintenance_mode: false,
    allow_new_registrations: true,
  });

  // Check if user is super admin
  const isSuperAdmin = availableRoles?.some((role) => role.role_name === 'super_admin');

  // Log settings view
  useEffect(() => {
    logAction({
      event_type: 'generic.read',
      severity: 'info',
      action: 'Viewed admin settings',
      target_type: 'settings',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update form when settings load
  useEffect(() => {
    if (settings) {
      setFormData({
        platform_name: settings.platform_name || '',
        platform_email: settings.platform_email || '',
        support_email: settings.support_email || '',
        commission_rate: settings.commission_rate || 0,
        min_order_amount: settings.min_order_amount || 0,
        max_order_amount: settings.max_order_amount || 0,
        enable_notifications: settings.enable_notifications ?? true,
        enable_email_notifications: settings.enable_email_notifications ?? true,
        enable_sms_notifications: settings.enable_sms_notifications ?? false,
        maintenance_mode: settings.maintenance_mode ?? false,
        allow_new_registrations: settings.allow_new_registrations ?? true,
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await updateMutation.mutateAsync(formData);
      
      logAction({
        event_type: 'settings.update',
        severity: 'warning',
        action: 'Updated platform settings',
        target_type: 'settings',
        metadata: formData,
      });

      alert('Settings updated successfully!');
    } catch (error) {
      console.error('Failed to update settings:', error);
      alert('Failed to update settings. Please try again.');
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="rounded-2xl border border-border bg-surface/80 p-8 text-center shadow-sm shadow-black/5">
            <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-text mb-2">Access Denied</h2>
            <p className="text-text-muted">
              You need Super Admin privileges to access this page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-lg bg-primary/10">
            <Settings className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text">Platform Settings</h1>
            <p className="text-text-muted mt-1">Configure platform-wide settings and preferences</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* General Settings */}
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
            <div className="flex items-center gap-2 mb-4">
              <Globe className="w-5 h-5 text-text-muted" />
              <h2 className="text-lg font-semibold text-text">General Settings</h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text mb-2">
                  Platform Name
                </label>
                <input
                  type="text"
                  value={formData.platform_name}
                  onChange={(e) => setFormData({ ...formData, platform_name: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  placeholder="Make On Time"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">
                  Platform Email
                </label>
                <input
                  type="email"
                  value={formData.platform_email}
                  onChange={(e) => setFormData({ ...formData, platform_email: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  placeholder="info@makeontime.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">
                  Support Email
                </label>
                <input
                  type="email"
                  value={formData.support_email}
                  onChange={(e) => setFormData({ ...formData, support_email: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  placeholder="support@makeontime.com"
                />
              </div>
            </div>
          </div>

          {/* Financial Settings */}
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="w-5 h-5 text-text-muted" />
              <h2 className="text-lg font-semibold text-text">Financial Settings</h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text mb-2">
                  Commission Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.commission_rate}
                  onChange={(e) => setFormData({ ...formData, commission_rate: parseFloat(e.target.value) })}
                  className="w-full px-4 py-2 rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    Minimum Order Amount ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.min_order_amount}
                    onChange={(e) => setFormData({ ...formData, min_order_amount: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-2">
                    Maximum Order Amount ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.max_order_amount}
                    onChange={(e) => setFormData({ ...formData, max_order_amount: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-text-muted" />
              <h2 className="text-lg font-semibold text-text">Notification Settings</h2>
            </div>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.enable_notifications}
                  onChange={(e) => setFormData({ ...formData, enable_notifications: e.target.checked })}
                  className="w-5 h-5 text-primary border border-border rounded focus:ring-primary-500"
                />
                <div>
                  <p className="font-medium text-text">Enable Notifications</p>
                  <p className="text-sm text-text-muted">Allow platform-wide notifications</p>
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.enable_email_notifications}
                  onChange={(e) => setFormData({ ...formData, enable_email_notifications: e.target.checked })}
                  className="w-5 h-5 text-primary border border-border rounded focus:ring-primary-500"
                />
                <div>
                  <p className="font-medium text-text">Enable Email Notifications</p>
                  <p className="text-sm text-text-muted">Send notifications via email</p>
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.enable_sms_notifications}
                  onChange={(e) => setFormData({ ...formData, enable_sms_notifications: e.target.checked })}
                  className="w-5 h-5 text-primary border border-border rounded focus:ring-primary-500"
                />
                <div>
                  <p className="font-medium text-text">Enable SMS Notifications</p>
                  <p className="text-sm text-text-muted">Send notifications via SMS</p>
                </div>
              </label>
            </div>
          </div>

          {/* System Settings */}
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-text-muted" />
              <h2 className="text-lg font-semibold text-text">System Settings</h2>
            </div>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.maintenance_mode}
                  onChange={(e) => setFormData({ ...formData, maintenance_mode: e.target.checked })}
                  className="w-5 h-5 text-primary border border-border rounded focus:ring-primary-500"
                />
                <div>
                  <p className="font-medium text-text">Maintenance Mode</p>
                  <p className="text-sm text-text-muted">Temporarily disable platform access</p>
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.allow_new_registrations}
                  onChange={(e) => setFormData({ ...formData, allow_new_registrations: e.target.checked })}
                  className="w-5 h-5 text-primary border border-border rounded focus:ring-primary-500"
                />
                <div>
                  <p className="font-medium text-text">Allow New Registrations</p>
                  <p className="text-sm text-text-muted">Enable new user sign-ups</p>
                </div>
              </label>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-5 h-5" />
              {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

