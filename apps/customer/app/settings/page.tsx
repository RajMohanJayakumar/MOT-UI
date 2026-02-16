/**
 * Customer Settings Page
 * Notification preferences and other settings
 *
 * Responsive Design:
 * Mobile (50%): Single column, stacked sections
 * Tablet (20%): Single column with more spacing
 * Desktop (30%): Centered layout with max width
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, ArrowLeft, Save, MapPin, Home, Briefcase, Star, Plus, Trash2, X, Check, BellRing, Smartphone, Globe, CreditCard, Wallet, Shield, Copy, Monitor } from 'lucide-react';
import { CustomerGuard } from '@/components/CustomerGuard';
import { Button, cn, Badge } from '@mot/ui';
import { customerService, savedLocationsService, pushNotificationService, enhancedI18nService, enhancedSmartNotificationService, paymentService, enhancedTwoFactorService, type SavedLocation, type PaymentMethod, type TrustedDevice } from '@mot/api-client';
import { toast } from 'sonner';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { useAuth } from '@mot/auth';

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [successMessage, setSuccessMessage] = useState('');
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [pushPermission, setPushPermission] = useState<'granted' | 'denied' | 'default'>('default');
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [newLocation, setNewLocation] = useState({
    label: 'home',
    name: '',
    address_line1: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
  });

  // Check push notification status
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isSupported = pushNotificationService?.isSupported?.() ?? false;
      setPushSupported(isSupported);
      if (isSupported) {
        setPushPermission(pushNotificationService.getPermission());
        pushNotificationService.getSubscription().then((sub) => {
          setPushSubscribed(!!sub);
        });
      }
    }
  }, []);

  // Fetch available languages
  const { data: languages = [] } = useQuery({
    queryKey: ['languages'],
    queryFn: async () => {
      try {
        return await enhancedI18nService.getActiveLanguages();
      } catch {
        return [{ code: 'en', name: 'English', native_name: 'English', is_active: true, is_default: true }];
      }
    },
  });

  // Fetch user language preference
  const { data: userLangPref } = useQuery({
    queryKey: ['user-language-preference'],
    queryFn: async () => {
      try {
        return await enhancedI18nService.getUserLanguagePreference();
      } catch {
        return null;
      }
    },
  });

  // Set selected language from user preference
  useEffect(() => {
    if (userLangPref?.language_id && languages.length > 0) {
      // Look up the language code from the languages list using language_id
      const lang = languages.find((l) => 'id' in l && l.id === userLangPref.language_id);
      if (lang && 'language_code' in lang) {
        setSelectedLanguage(lang.language_code);
      }
    }
  }, [userLangPref, languages]);

  // Update language preference mutation
  const updateLanguageMutation = useMutation({
    mutationFn: (languageCode: string) => {
      // Find the language_id from the language code
      const lang = languages.find((l) => 'language_code' in l && l.language_code === languageCode);
      if (!lang || !('id' in lang)) {
        throw new Error('Language not found');
      }
      return enhancedI18nService.setUserLanguagePreference({ language_id: lang.id });
    },
    onSuccess: () => {
      toast.success('Language preference updated');
      queryClient.invalidateQueries({ queryKey: ['user-language-preference'] });
    },
    onError: () => {
      toast.error('Failed to update language preference');
    },
  });

  // Smart notification preferences
  const [quietHoursStart, setQuietHoursStart] = useState('22:00');
  const [quietHoursEnd, setQuietHoursEnd] = useState('08:00');
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(false);

  // Fetch smart notification preferences
  const { data: smartNotifPrefs } = useQuery({
    queryKey: ['smart-notification-preferences', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      try {
        return await enhancedSmartNotificationService.getPreferences(user.id);
      } catch {
        return null;
      }
    },
    enabled: !!user?.id,
  });

  // Set smart notification preferences from API
  useEffect(() => {
    if (smartNotifPrefs) {
      if (smartNotifPrefs.quiet_hours_start) {
        setQuietHoursStart(smartNotifPrefs.quiet_hours_start);
        setQuietHoursEnabled(true);
      }
      if (smartNotifPrefs.quiet_hours_end) {
        setQuietHoursEnd(smartNotifPrefs.quiet_hours_end);
      }
    }
  }, [smartNotifPrefs]);

  // Update smart notification preferences mutation
  const updateSmartNotifMutation = useMutation({
    mutationFn: (data: { quiet_hours_start?: string; quiet_hours_end?: string }) =>
      enhancedSmartNotificationService.updatePreferences(user!.id, data),
    onSuccess: () => {
      toast.success('Quiet hours updated');
      queryClient.invalidateQueries({ queryKey: ['smart-notification-preferences'] });
    },
    onError: () => {
      toast.error('Failed to update quiet hours');
    },
  });

  // Preferences data
  const [preferencesData, setPreferencesData] = useState({
    emailNotifications: true,
    smsNotifications: false,
    pushNotifications: true,
    orderUpdates: true,
    promotions: false,
  });

  // Payment methods state
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [newPaymentMethod, setNewPaymentMethod] = useState<{ type: 'card' | 'upi'; upi_id?: string; last_four?: string; card_brand?: string; expiry_month?: number; expiry_year?: number }>({ type: 'upi' });

  // Fetch payment methods
  const { data: paymentMethods = [], isLoading: paymentMethodsLoading } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: async () => {
      try {
        return await paymentService.getPaymentMethods();
      } catch {
        return [];
      }
    },
  });

  // Add payment method mutation
  const addPaymentMethodMutation = useMutation({
    mutationFn: () => paymentService.savePaymentMethod(newPaymentMethod),
    onSuccess: () => {
      toast.success('Payment method added');
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
      setShowAddPayment(false);
      setNewPaymentMethod({ type: 'upi' });
    },
    onError: () => {
      toast.error('Failed to add payment method');
    },
  });

  // Delete payment method mutation
  const deletePaymentMethodMutation = useMutation({
    mutationFn: (id: number) => paymentService.deletePaymentMethod(id),
    onSuccess: () => {
      toast.success('Payment method removed');
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
    },
    onError: () => {
      toast.error('Failed to remove payment method');
    },
  });

  // Set default payment method mutation
  const setDefaultPaymentMutation = useMutation({
    mutationFn: (id: number) => paymentService.setDefaultPaymentMethod(id),
    onSuccess: () => {
      toast.success('Default payment method updated');
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
    },
    onError: () => {
      toast.error('Failed to set default payment method');
    },
  });

  // 2FA State
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [twoFAStep, setTwoFAStep] = useState<'method' | 'qr' | 'verify' | 'backup'>('method');
  const [twoFAMethod, setTwoFAMethod] = useState<'authenticator' | 'sms' | 'email'>('authenticator');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secretKey, setSecretKey] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [disablePassword, setDisablePassword] = useState('');

  // Fetch 2FA settings
  const { data: twoFASettings, isLoading: twoFALoading } = useQuery({
    queryKey: ['2fa-settings'],
    queryFn: async () => {
      try {
        return await enhancedTwoFactorService.get2FASettings();
      } catch {
        return null;
      }
    },
  });

  // Fetch trusted devices
  const { data: trustedDevices = [] } = useQuery({
    queryKey: ['trusted-devices'],
    queryFn: async () => {
      try {
        return await enhancedTwoFactorService.getTrustedDevices();
      } catch {
        return [];
      }
    },
  });

  // Enable 2FA mutation
  const enable2FAMutation = useMutation({
    mutationFn: () => enhancedTwoFactorService.enable2FA({ method: twoFAMethod }),
    onSuccess: (data: any) => {
      if (data.qr_code) setQrCode(data.qr_code);
      if (data.secret_key) setSecretKey(data.secret_key);
      setTwoFAStep('qr');
    },
    onError: () => {
      toast.error('Failed to enable 2FA');
    },
  });

  // Verify 2FA setup mutation
  const verify2FAMutation = useMutation({
    mutationFn: () => enhancedTwoFactorService.verify2FASetup({ otp_code: otpCode }),
    onSuccess: (data: any) => {
      if (data.backup_codes) {
        setBackupCodes(data.backup_codes);
        setTwoFAStep('backup');
      } else {
        toast.success('2FA enabled successfully!');
        setShow2FASetup(false);
        queryClient.invalidateQueries({ queryKey: ['2fa-settings'] });
      }
    },
    onError: () => {
      toast.error('Invalid verification code');
    },
  });

  // Disable 2FA mutation
  const disable2FAMutation = useMutation({
    mutationFn: () => enhancedTwoFactorService.disable2FA({ password: disablePassword }),
    onSuccess: () => {
      toast.success('2FA disabled');
      setDisablePassword('');
      queryClient.invalidateQueries({ queryKey: ['2fa-settings'] });
    },
    onError: () => {
      toast.error('Failed to disable 2FA. Check your password.');
    },
  });

  // Revoke device mutation
  const revokeDeviceMutation = useMutation({
    mutationFn: (id: number) => enhancedTwoFactorService.revokeDevice(id),
    onSuccess: () => {
      toast.success('Device removed');
      queryClient.invalidateQueries({ queryKey: ['trusted-devices'] });
    },
    onError: () => {
      toast.error('Failed to remove device');
    },
  });

  // Subscribe to push notifications
  const handleEnablePushNotifications = async () => {
    if (!user?.id) {
      toast.error('Please log in to enable push notifications');
      return;
    }

    try {
      const subscription = await pushNotificationService.subscribe(user.id);
      if (subscription) {
        setPushSubscribed(true);
        setPushPermission('granted');
        toast.success('Push notifications enabled!');
      } else {
        toast.error('Failed to enable push notifications');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to enable push notifications');
    }
  };

  // Unsubscribe from push notifications
  const handleDisablePushNotifications = async () => {
    try {
      const success = await pushNotificationService.unsubscribe();
      if (success) {
        setPushSubscribed(false);
        toast.success('Push notifications disabled');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to disable push notifications');
    }
  };

  // Fetch saved locations
  const { data: savedLocations = [], isLoading: locationsLoading } = useQuery({
    queryKey: ['saved-locations'],
    queryFn: async () => {
      try {
        return await savedLocationsService.getAll();
      } catch {
        return [];
      }
    },
  });

  // Add location mutation
  const addLocationMutation = useMutation({
    mutationFn: async () => {
      return await savedLocationsService.create({
        ...newLocation,
        latitude: 0,
        longitude: 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-locations'] });
      setShowAddLocation(false);
      setNewLocation({ label: 'home', name: '', address_line1: '', city: '', state: '', postal_code: '', country: 'India' });
      toast.success('Location saved!');
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to save location');
    },
  });

  // Delete location mutation
  const deleteLocationMutation = useMutation({
    mutationFn: async (id: number) => {
      return await savedLocationsService.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-locations'] });
      toast.success('Location removed');
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to delete location');
    },
  });

  // Set default location mutation
  const setDefaultMutation = useMutation({
    mutationFn: async (id: number) => {
      return await savedLocationsService.setDefault(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-locations'] });
      toast.success('Default location updated');
    },
  });

	  // Fetch user preferences
	  const { data: preferences, isLoading, error } = useQuery({
	    queryKey: ['user-preferences'],
	    queryFn: async () => {
	      try {
	        const data = await customerService.getPreferences();
	        return data;
	      } catch (err) {
	        console.error('[Settings] Error fetching preferences:', err);
	        throw err;
	      }
	    },
	  });

  // Populate preferences when loaded
  useEffect(() => {
    if (preferences) {
      setPreferencesData({
        emailNotifications: preferences.email_notifications ?? true,
        smsNotifications: preferences.sms_notifications ?? false,
        pushNotifications: preferences.push_notifications ?? true,
        orderUpdates: preferences.order_updates ?? true,
        promotions: preferences.promotions ?? false,
      });
    }
  }, [preferences]);

  const handleBack = () => router.back();

  // Preferences update mutation
  const preferencesMutation = useMutation({
    mutationFn: async (data: Partial<typeof preferencesData>) => {
      return await customerService.updatePreferences({
        email_notifications: data.emailNotifications,
        sms_notifications: data.smsNotifications,
        push_notifications: data.pushNotifications,
        order_updates: data.orderUpdates,
        promotions: data.promotions,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-preferences'] });
      setSuccessMessage('Preferences updated successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    },
    onError: (error: any) => {
      console.error('Failed to update preferences:', error);
      toast.error(error?.message || 'Failed to update preferences');
    },
  });

  const handlePreferencesSave = async () => {
    preferencesMutation.mutate(preferencesData);
  };

  return (
    <CustomerGuard>
      <div className="min-h-screen bg-background pb-6 lg:pb-8">
        {/* Header - Responsive */}
        <div className="sticky top-0 z-10 bg-background border-b border-border shadow-sm">
          <div className="container mx-auto px-4 lg:px-8 py-4 lg:py-6">
            <div className="flex items-center gap-3 lg:gap-4">
              <button
                onClick={handleBack}
                className="p-2 lg:p-3 hover:bg-muted rounded-full transition-colors touch-manipulation"
                aria-label="Go back"
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                <ArrowLeft className="h-5 w-5 lg:h-6 lg:w-6" />
              </button>
              <div className="flex-1">
                <h1 className="text-xl lg:text-2xl xl:text-3xl font-bold">Settings</h1>
                <p className="text-sm lg:text-base text-muted-foreground hidden lg:block">
                  Manage your notification preferences
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="container mx-auto px-4 lg:px-8 mt-6">
            <div className="rounded-lg lg:rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 lg:p-6">
              <p className="font-medium text-emerald-500">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="container mx-auto px-4 lg:px-8 py-6 lg:py-8">
          <div className="max-w-3xl mx-auto">
            {isLoading ? (
              <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm">
                <p className="text-center text-muted-foreground">Loading preferences...</p>
              </div>
            ) : error ? (
              <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm">
                <p className="text-center text-destructive">Failed to load preferences. Please try again.</p>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <Bell className="w-6 h-6 text-primary-600" />
                  <h2 className="text-xl lg:text-2xl font-semibold">Notification Preferences</h2>
                </div>

              <div className="space-y-6 lg:space-y-8">
                {/* Email Notifications */}
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-base lg:text-lg font-medium mb-1">Email Notifications</h3>
                    <p className="text-sm text-muted-foreground">Receive updates via email</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferencesData.emailNotifications}
                      onChange={(e) => setPreferencesData({ ...preferencesData, emailNotifications: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>

                {/* SMS Notifications */}
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-base lg:text-lg font-medium mb-1">SMS Notifications</h3>
                    <p className="text-sm text-muted-foreground">Receive updates via SMS</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferencesData.smsNotifications}
                      onChange={(e) => setPreferencesData({ ...preferencesData, smsNotifications: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>

                {/* Push Notifications */}
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-base lg:text-lg font-medium mb-1">Push Notifications</h3>
                    <p className="text-sm text-muted-foreground">Receive push notifications</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferencesData.pushNotifications}
                      onChange={(e) => setPreferencesData({ ...preferencesData, pushNotifications: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>

                {/* Order Updates */}
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-base lg:text-lg font-medium mb-1">Order Updates</h3>
                    <p className="text-sm text-muted-foreground">Get notified about order status changes</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferencesData.orderUpdates}
                      onChange={(e) => setPreferencesData({ ...preferencesData, orderUpdates: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>

                {/* Promotions */}
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-base lg:text-lg font-medium mb-1">Promotions & Offers</h3>
                    <p className="text-sm text-muted-foreground">Receive promotional emails and special offers</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferencesData.promotions}
                      onChange={(e) => setPreferencesData({ ...preferencesData, promotions: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>

                {/* Save Button */}
                <Button
                  onClick={handlePreferencesSave}
                  disabled={preferencesMutation.isPending}
                  className="w-full sm:w-auto"
                  style={{ minHeight: '48px' }}
                >
                  <Save className="h-5 w-5 mr-2" />
                  {preferencesMutation.isPending ? 'Saving...' : 'Save Preferences'}
                </Button>
              </div>
            </div>
            )}

            {/* Push Notifications Section */}
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm mt-6">
              <div className="flex items-center gap-3 mb-6">
                <BellRing className="w-6 h-6 text-primary-600" />
                <h2 className="text-xl lg:text-2xl font-semibold">Browser Push Notifications</h2>
              </div>

              {!pushSupported ? (
                <div className="text-center py-6">
                  <Smartphone className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">Push notifications are not supported in this browser</p>
                  <p className="text-sm text-muted-foreground">Try using Chrome, Firefox, or Edge on desktop</p>
                </div>
              ) : pushPermission === 'denied' ? (
                <div className="text-center py-6">
                  <BellRing className="w-12 h-12 mx-auto text-destructive/50 mb-3" />
                  <p className="text-muted-foreground">Push notifications are blocked</p>
                  <p className="text-sm text-muted-foreground">Please enable notifications in your browser settings</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    Get instant updates about your orders, queue status, and special offers directly in your browser.
                  </p>
                  <div className="flex items-center justify-between p-4 rounded-xl border border-border">
                    <div className="flex items-center gap-3">
                      <div className={cn('p-2 rounded-lg', pushSubscribed ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-muted')}>
                        <BellRing className={cn('w-5 h-5', pushSubscribed ? 'text-emerald-600' : 'text-muted-foreground')} />
                      </div>
                      <div>
                        <span className="font-medium">Push Notifications</span>
                        <p className="text-sm text-muted-foreground">
                          {pushSubscribed ? 'You will receive browser notifications' : 'Enable to receive updates'}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={pushSubscribed ? handleDisablePushNotifications : handleEnablePushNotifications}
                      variant={pushSubscribed ? 'outline' : 'default'}
                      size="sm"
                    >
                      {pushSubscribed ? 'Disable' : 'Enable'}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Language Selector Section */}
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm mt-6">
              <div className="flex items-center gap-3 mb-6">
                <Globe className="w-6 h-6 text-primary-600" />
                <h2 className="text-xl lg:text-2xl font-semibold">Language</h2>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Display Language</p>
                  <p className="text-sm text-muted-foreground">Choose your preferred language for the app</p>
                </div>
                <select
                  value={selectedLanguage}
                  onChange={(e) => {
                    setSelectedLanguage(e.target.value);
                    updateLanguageMutation.mutate(e.target.value);
                  }}
                  className="px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={updateLanguageMutation.isPending}
                >
                  {(languages || []).map((lang: any) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.native_name || lang.name} {lang.is_default && '(Default)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Two-Factor Authentication Section */}
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm mt-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Shield className="w-6 h-6 text-primary-600" />
                  <h2 className="text-xl lg:text-2xl font-semibold">Two-Factor Authentication</h2>
                </div>
                {twoFASettings?.is_enabled && <Badge variant="default" className="bg-emerald-500">Enabled</Badge>}
              </div>

              {twoFALoading ? (
                <p className="text-muted-foreground text-center py-4">Loading...</p>
              ) : twoFASettings?.is_enabled ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/20">
                    <div className="flex items-center gap-3">
                      <Check className="w-5 h-5 text-emerald-600" />
                      <div>
                        <p className="font-medium">2FA is active</p>
                        <p className="text-sm text-muted-foreground">Method: {twoFASettings.method}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <input type="password" placeholder="Enter password to disable" value={disablePassword} onChange={(e) => setDisablePassword(e.target.value)} className="flex-1 px-4 py-2 rounded-lg border border-border bg-background" />
                    <Button variant="destructive" onClick={() => disable2FAMutation.mutate()} disabled={!disablePassword || disable2FAMutation.isPending}>Disable 2FA</Button>
                  </div>
                  {/* Trusted Devices */}
                  {trustedDevices.length > 0 && (
                    <div className="mt-4">
                      <h4 className="font-medium mb-2 flex items-center gap-2"><Monitor className="w-4 h-4" /> Trusted Devices</h4>
                      <div className="space-y-2">
                        {trustedDevices.map((device: TrustedDevice) => (
                          <div key={device.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                            <div>
                              <p className="font-medium">{device.device_name}</p>
                              <p className="text-xs text-muted-foreground">Last used: {device.last_used_at ? new Date(device.last_used_at).toLocaleDateString() : 'Never'}</p>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => revokeDeviceMutation.mutate(device.id)} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Shield className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground mb-2">Add an extra layer of security to your account</p>
                  <Button onClick={() => { setShow2FASetup(true); setTwoFAStep('method'); }}>Enable 2FA</Button>
                </div>
              )}

              {/* 2FA Setup Modal */}
              {show2FASetup && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-card rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold">Set Up Two-Factor Authentication</h3>
                      <button onClick={() => setShow2FASetup(false)} className="p-1 hover:bg-muted rounded"><X className="w-5 h-5" /></button>
                    </div>

                    {twoFAStep === 'method' && (
                      <div className="space-y-4">
                        <p className="text-muted-foreground">Choose your preferred 2FA method:</p>
                        <div className="space-y-2">
                          {[{ key: 'authenticator', label: 'Authenticator App', desc: 'Use Google Authenticator or similar' }, { key: 'sms', label: 'SMS', desc: 'Receive codes via text message' }, { key: 'email', label: 'Email', desc: 'Receive codes via email' }].map(({ key, label, desc }) => (
                            <button key={key} onClick={() => setTwoFAMethod(key as any)} className={cn('w-full p-4 rounded-lg border text-left', twoFAMethod === key ? 'border-primary bg-primary/10' : 'border-border')}>
                              <p className="font-medium">{label}</p>
                              <p className="text-sm text-muted-foreground">{desc}</p>
                            </button>
                          ))}
                        </div>
                        <Button className="w-full" onClick={() => enable2FAMutation.mutate()} disabled={enable2FAMutation.isPending}>{enable2FAMutation.isPending ? 'Setting up...' : 'Continue'}</Button>
                      </div>
                    )}

                    {twoFAStep === 'qr' && (
                      <div className="space-y-4">
                        {qrCode && (
                          <div className="text-center">
                            <p className="text-muted-foreground mb-4">Scan this QR code with your authenticator app:</p>
                            <div className="bg-white p-4 rounded-lg inline-block mb-4">
                              <img src={qrCode} alt="2FA QR Code" className="w-48 h-48" />
                            </div>
                          </div>
                        )}
                        {secretKey && (
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-sm text-muted-foreground mb-1">Or enter this key manually:</p>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 font-mono text-sm break-all">{secretKey}</code>
                              <button onClick={() => { navigator.clipboard.writeText(secretKey); toast.success('Copied!'); }} className="p-1 hover:bg-background rounded"><Copy className="w-4 h-4" /></button>
                            </div>
                          </div>
                        )}
                        <Button className="w-full" onClick={() => setTwoFAStep('verify')}>I&apos;ve scanned the code</Button>
                      </div>
                    )}

                    {twoFAStep === 'verify' && (
                      <div className="space-y-4">
                        <p className="text-muted-foreground">Enter the 6-digit code from your authenticator app:</p>
                        <input type="text" placeholder="000000" maxLength={6} value={otpCode} onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))} className="w-full px-4 py-3 text-center text-2xl font-mono tracking-widest rounded-lg border border-border bg-background" />
                        <Button className="w-full" onClick={() => verify2FAMutation.mutate()} disabled={otpCode.length !== 6 || verify2FAMutation.isPending}>{verify2FAMutation.isPending ? 'Verifying...' : 'Verify'}</Button>
                      </div>
                    )}

                    {twoFAStep === 'backup' && (
                      <div className="space-y-4">
                        <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                          <p className="text-sm text-amber-700 dark:text-amber-300"><strong>Important:</strong> Save these backup codes in a safe place. You can use them to access your account if you lose your authenticator.</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {backupCodes.map((code, idx) => (
                            <div key={idx} className="p-2 bg-muted rounded font-mono text-sm text-center">{code}</div>
                          ))}
                        </div>
                        <Button variant="outline" className="w-full" onClick={() => { navigator.clipboard.writeText(backupCodes.join('\n')); toast.success('Backup codes copied!'); }}><Copy className="w-4 h-4 mr-2" /> Copy All Codes</Button>
                        <Button className="w-full" onClick={() => { setShow2FASetup(false); queryClient.invalidateQueries({ queryKey: ['2fa-settings'] }); toast.success('2FA enabled successfully!'); }}>Done</Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Smart Notifications - Quiet Hours */}
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm mt-6">
              <div className="flex items-center gap-3 mb-6">
                <BellRing className="w-6 h-6 text-primary-600" />
                <h2 className="text-xl lg:text-2xl font-semibold">Smart Notifications</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Quiet Hours</p>
                    <p className="text-sm text-muted-foreground">Pause notifications during specific hours</p>
                  </div>
                  <button
                    onClick={() => {
                      const newEnabled = !quietHoursEnabled;
                      setQuietHoursEnabled(newEnabled);
                      if (!newEnabled && user?.id) {
                        updateSmartNotifMutation.mutate({ quiet_hours_start: undefined, quiet_hours_end: undefined });
                      }
                    }}
                    className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition-colors', quietHoursEnabled ? 'bg-primary' : 'bg-muted')}
                  >
                    <span className={cn('inline-block h-4 w-4 transform rounded-full bg-white transition-transform', quietHoursEnabled ? 'translate-x-6' : 'translate-x-1')} />
                  </button>
                </div>
                {quietHoursEnabled && (
                  <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Start Time</label>
                      <input
                        type="time"
                        value={quietHoursStart}
                        onChange={(e) => setQuietHoursStart(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">End Time</label>
                      <input
                        type="time"
                        value={quietHoursEnd}
                        onChange={(e) => setQuietHoursEnd(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                      />
                    </div>
                    <Button
                      onClick={() => updateSmartNotifMutation.mutate({ quiet_hours_start: quietHoursStart, quiet_hours_end: quietHoursEnd })}
                      disabled={updateSmartNotifMutation.isPending}
                      size="sm"
                    >
                      Save
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Methods Section */}
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm mt-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-6 h-6 text-primary-600" />
                  <h2 className="text-xl lg:text-2xl font-semibold">Payment Methods</h2>
                </div>
                <Button onClick={() => setShowAddPayment(true)} variant="outline" size="sm" className="gap-2">
                  <Plus className="w-4 h-4" /> Add
                </Button>
              </div>

              {paymentMethodsLoading ? (
                <p className="text-muted-foreground text-center py-4">Loading payment methods...</p>
              ) : paymentMethods.length === 0 ? (
                <div className="text-center py-8">
                  <Wallet className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">No payment methods saved</p>
                  <p className="text-sm text-muted-foreground">Add a card or UPI for faster checkout</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {paymentMethods.map((method: PaymentMethod) => (
                    <div key={method.id} className={cn('flex items-center gap-4 p-4 rounded-xl border transition-colors', method.is_default ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50')}>
                      <div className="p-2 rounded-lg bg-muted">
                        {method.type === 'card' ? <CreditCard className="w-5 h-5 text-primary" /> : <Wallet className="w-5 h-5 text-green-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{method.type === 'card' ? `${method.card_brand || 'Card'} •••• ${method.last_four}` : method.upi_id}</span>
                          {method.is_default && <Badge variant="default" className="text-xs">Default</Badge>}
                        </div>
                        {method.type === 'card' && method.expiry_month && method.expiry_year && (
                          <p className="text-sm text-muted-foreground">Expires {method.expiry_month}/{method.expiry_year}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {!method.is_default && (
                          <Button variant="ghost" size="sm" onClick={() => setDefaultPaymentMutation.mutate(method.id)} disabled={setDefaultPaymentMutation.isPending}>
                            Set Default
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => deletePaymentMethodMutation.mutate(method.id)} disabled={deletePaymentMethodMutation.isPending} className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Payment Method Modal */}
              {showAddPayment && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-card rounded-xl p-6 w-full max-w-md">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold">Add Payment Method</h3>
                      <button onClick={() => setShowAddPayment(false)} className="p-1 hover:bg-muted rounded"><X className="w-5 h-5" /></button>
                    </div>
                    <div className="space-y-4">
                      <div className="flex gap-2">
                        <button onClick={() => setNewPaymentMethod({ type: 'upi' })} className={cn('flex-1 p-3 rounded-lg border text-center', newPaymentMethod.type === 'upi' ? 'border-primary bg-primary/10' : 'border-border')}>
                          <Wallet className="w-5 h-5 mx-auto mb-1" /> UPI
                        </button>
                        <button onClick={() => setNewPaymentMethod({ type: 'card' })} className={cn('flex-1 p-3 rounded-lg border text-center', newPaymentMethod.type === 'card' ? 'border-primary bg-primary/10' : 'border-border')}>
                          <CreditCard className="w-5 h-5 mx-auto mb-1" /> Card
                        </button>
                      </div>
                      {newPaymentMethod.type === 'upi' ? (
                        <input type="text" placeholder="Enter UPI ID (e.g., name@upi)" value={newPaymentMethod.upi_id || ''} onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, upi_id: e.target.value })} className="w-full px-4 py-2 rounded-lg border border-border bg-background" />
                      ) : (
                        <div className="space-y-3">
                          <input type="text" placeholder="Card Number (last 4 digits)" maxLength={4} value={newPaymentMethod.last_four || ''} onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, last_four: e.target.value })} className="w-full px-4 py-2 rounded-lg border border-border bg-background" />
                          <input type="text" placeholder="Card Brand (Visa, Mastercard)" value={newPaymentMethod.card_brand || ''} onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, card_brand: e.target.value })} className="w-full px-4 py-2 rounded-lg border border-border bg-background" />
                          <div className="flex gap-2">
                            <input type="number" placeholder="MM" min={1} max={12} value={newPaymentMethod.expiry_month || ''} onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, expiry_month: parseInt(e.target.value) })} className="w-1/2 px-4 py-2 rounded-lg border border-border bg-background" />
                            <input type="number" placeholder="YYYY" min={2024} value={newPaymentMethod.expiry_year || ''} onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, expiry_year: parseInt(e.target.value) })} className="w-1/2 px-4 py-2 rounded-lg border border-border bg-background" />
                          </div>
                        </div>
                      )}
                      <div className="flex gap-3">
                        <Button variant="outline" className="flex-1" onClick={() => setShowAddPayment(false)}>Cancel</Button>
                        <Button className="flex-1" onClick={() => addPaymentMethodMutation.mutate()} disabled={addPaymentMethodMutation.isPending || (newPaymentMethod.type === 'upi' ? !newPaymentMethod.upi_id : !newPaymentMethod.last_four)}>
                          {addPaymentMethodMutation.isPending ? 'Adding...' : 'Add'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Saved Locations Section */}
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm mt-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <MapPin className="w-6 h-6 text-primary-600" />
                  <h2 className="text-xl lg:text-2xl font-semibold">Saved Addresses</h2>
                </div>
                <Button
                  onClick={() => setShowAddLocation(true)}
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add
                </Button>
              </div>

              {locationsLoading ? (
                <p className="text-muted-foreground text-center py-4">Loading addresses...</p>
              ) : savedLocations.length === 0 ? (
                <div className="text-center py-8">
                  <MapPin className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">No saved addresses yet</p>
                  <p className="text-sm text-muted-foreground">Add home, work, or other addresses for quick checkout</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {savedLocations.map((location: SavedLocation) => (
                    <div
                      key={location.id}
                      className={cn(
                        'flex items-center gap-4 p-4 rounded-xl border transition-colors',
                        location.is_default ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'
                      )}
                    >
                      <div className="p-2 rounded-lg bg-muted">
                        {location.label === 'home' && <Home className="w-5 h-5 text-primary" />}
                        {location.label === 'work' && <Briefcase className="w-5 h-5 text-blue-500" />}
                        {!['home', 'work'].includes(location.label) && <Star className="w-5 h-5 text-amber-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium capitalize">{location.label}</span>
                          {location.is_default && (
                            <span className="text-xs px-2 py-0.5 bg-primary/20 text-primary rounded-full">Default</span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {location.address_line1}, {location.city}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {!location.is_default && (
                          <button
                            onClick={() => setDefaultMutation.mutate(location.id)}
                            className="p-2 hover:bg-muted rounded-lg transition-colors"
                            title="Set as default"
                          >
                            <Check className="w-4 h-4 text-muted-foreground" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteLocationMutation.mutate(location.id)}
                          className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Add Location Modal */}
        {showAddLocation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-background rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Add New Address</h2>
                <button
                  onClick={() => setShowAddLocation(false)}
                  className="p-2 hover:bg-muted rounded-full transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Label</label>
                  <div className="flex gap-2">
                    {['home', 'work', 'other'].map((label) => (
                      <button
                        key={label}
                        onClick={() => setNewLocation({ ...newLocation, label })}
                        className={cn(
                          'flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-colors capitalize',
                          newLocation.label === label
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border hover:bg-muted'
                        )}
                      >
                        {label === 'home' && <Home className="w-4 h-4 inline mr-1" />}
                        {label === 'work' && <Briefcase className="w-4 h-4 inline mr-1" />}
                        {label === 'other' && <Star className="w-4 h-4 inline mr-1" />}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Address Line 1</label>
                  <input
                    type="text"
                    value={newLocation.address_line1}
                    onChange={(e) => setNewLocation({ ...newLocation, address_line1: e.target.value })}
                    placeholder="Street address"
                    className="w-full p-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">City</label>
                    <input
                      type="text"
                      value={newLocation.city}
                      onChange={(e) => setNewLocation({ ...newLocation, city: e.target.value })}
                      placeholder="City"
                      className="w-full p-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">State</label>
                    <input
                      type="text"
                      value={newLocation.state}
                      onChange={(e) => setNewLocation({ ...newLocation, state: e.target.value })}
                      placeholder="State"
                      className="w-full p-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Postal Code</label>
                  <input
                    type="text"
                    value={newLocation.postal_code}
                    onChange={(e) => setNewLocation({ ...newLocation, postal_code: e.target.value })}
                    placeholder="Postal code"
                    className="w-full p-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <Button
                  onClick={() => addLocationMutation.mutate()}
                  className="w-full"
                  disabled={!newLocation.address_line1 || !newLocation.city || addLocationMutation.isPending}
                >
                  {addLocationMutation.isPending ? 'Saving...' : 'Save Address'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </CustomerGuard>
  );
}


