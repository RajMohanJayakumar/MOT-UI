'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@mot/auth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, useRouter } from 'next/navigation';
import { enhancedBusinessService, apiClient } from '@mot/api-client';
import {
  Settings as SettingsIcon,
  Building2,
  Bell,
  Lock,
  Palette,
  Globe,
  Clock,
  CheckCircle,
  XCircle,
  Languages,
  Coins,
  Menu,
  X,
  Shield,
  Save,
  Sun,
  Moon,
  Monitor,
  Check,
  AlertCircle,
  Link as LinkIcon,
  Unlink,
  Eye,
  EyeOff,
  Users,
  Key,
  FileText,
  Trash2,
  Calendar,
} from 'lucide-react';
import { format } from 'date-fns';
import { cn, Spinner, Switch, Modal, Input, Textarea, Button, Select } from '@mot/ui';

// Navigation modes for settings
const SETTINGS_MODES = [
  {
    id: 'general',
    label: 'General',
    icon: SettingsIcon,
    description: 'Basic business configuration',
    sections: [
      { id: 'profile', label: 'Business Profile', icon: Building2 },
      { id: 'appearance', label: 'Appearance', icon: Palette },
      { id: 'languages', label: 'Languages', icon: Languages },
      { id: 'currency', label: 'Currency', icon: Coins },
    ],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    description: 'Notification preferences',
    sections: [
      { id: 'alerts', label: 'Alerts', icon: Bell },
    ],
  },
  {
    id: 'security',
    label: 'Security',
    icon: Shield,
    description: 'Security and permissions',
    sections: [
      { id: 'access', label: 'Access Control', icon: Lock },
      { id: 'privacy', label: 'Privacy', icon: Shield },
    ],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    icon: Globe,
    description: 'Third-party connections',
    sections: [
      { id: 'connections', label: 'Connections', icon: Globe },
    ],
  },
];

/**
 * Business Settings Page
 *
 * 2-Level Navigation Layout matching manage page:
 * - Level 1: Horizontal mode switcher
 * - Level 2: Vertical sidebar for sections
 */
export default function SettingsPage() {
  const { businessId } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Navigation state
  const currentMode = searchParams?.get('mode') || 'general';
  const currentSection = searchParams?.get('section') || 'profile';
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Get current mode config
  const currentModeConfig = SETTINGS_MODES.find(m => m.id === currentMode) || SETTINGS_MODES[0];

  // Fetch business data to get status
  const { data: businessesData, isLoading: businessLoading } = useQuery({
    queryKey: ['my-businesses'],
    queryFn: () => enhancedBusinessService.getMyBusinesses(),
    enabled: !!businessId,
  });

  // Extract businesses array from API response (handles { data: Business[] } structure)
  const businesses = Array.isArray(businessesData) ? businessesData : (businessesData as any)?.data || [];
  // Find current business
  const currentBusiness = businesses.find((b: any) => b.id === businessId);

  // Handle mode change
  const handleModeChange = (modeId: string) => {
    const mode = SETTINGS_MODES.find(m => m.id === modeId);
    const firstSection = mode?.sections[0]?.id || 'profile';
    const params = new URLSearchParams();
    params.set('mode', modeId);
    params.set('section', firstSection);
    router.push(`/settings?${params.toString()}`);
    setIsMobileSidebarOpen(false);
  };

  // Handle section change
  const handleSectionChange = (sectionId: string) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.set('section', sectionId);
    router.push(`/settings?${params.toString()}`);
    setIsMobileSidebarOpen(false);
  };

  if (!businessId) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-16 text-text">
        {/* Ambient gradients */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 -right-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -bottom-40 -left-32 h-72 w-72 rounded-full bg-secondary-500/10 blur-3xl" />
        </div>

        <div className="max-w-sm w-full rounded-3xl border border-border/60 bg-surface/80 backdrop-blur-xl shadow-xl shadow-black/10 p-6 md:p-8 text-center">
          <p className="text-sm md:text-base text-text-muted">No active business found</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background text-text">
      {/* ====== TOP BAR ====== */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            {/* Left: Mobile menu + Title */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
                className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-lg font-semibold">Settings</h1>
              </div>
            </div>

            {/* Right: Auto-save indicator */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/30 border border-border/60 text-xs text-text-muted">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
              <span className="font-medium">Auto-saved</span>
            </div>
          </div>
        </div>
      </header>

      {/* ====== MODE SWITCHER BAR ====== */}
      <nav className="border-b border-border bg-surface/50">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-1">
            {SETTINGS_MODES.map((mode) => {
              const isActive = currentMode === mode.id;
              const ModeIcon = mode.icon;

              return (
                <button
                  key={mode.id}
                  onClick={() => handleModeChange(mode.id)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap',
                    isActive
                      ? 'bg-primary-500 text-white shadow-sm'
                      : 'text-text-muted hover:text-text hover:bg-muted/50'
                  )}
                >
                  <ModeIcon className="w-4 h-4" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ====== MAIN LAYOUT: SIDEBAR + CONTENT ====== */}
      <div className="max-w-[1600px] mx-auto flex">
        {/* Mobile Sidebar Overlay */}
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside className={cn(
          'fixed lg:sticky top-14 lg:top-0 left-0 z-50 lg:z-0 h-[calc(100vh-3.5rem)] w-64 lg:w-56 xl:w-64',
          'bg-surface lg:bg-transparent border-r border-border lg:border-r-0',
          'transform transition-transform duration-200 ease-in-out',
          'lg:translate-x-0 lg:shrink-0',
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}>
          <div className="h-full overflow-y-auto py-4 px-3">
            {/* Mobile close button */}
            <div className="lg:hidden flex items-center justify-between mb-4 px-2">
              <span className="text-sm font-semibold text-text-muted">{currentModeConfig.label}</span>
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                className="p-1.5 rounded-lg hover:bg-muted/50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode description */}
            <div className="hidden lg:block mb-4 px-2">
              <p className="text-xs text-text-muted">{currentModeConfig.description}</p>
            </div>

            {/* Section list */}
            <nav className="space-y-1">
              {currentModeConfig.sections.map((section) => {
                const isActive = currentSection === section.id;
                const SectionIcon = section.icon;

                return (
                  <button
                    key={section.id}
                    onClick={() => handleSectionChange(section.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left',
                      isActive
                        ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border-l-2 border-primary-500'
                        : 'text-text-muted hover:text-text hover:bg-muted/50'
                    )}
                  >
                    <SectionIcon className={cn('w-4 h-4 shrink-0', isActive && 'text-primary-500')} />
                    <span className="truncate">{section.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 min-w-0 p-4 lg:p-6">
          <div className="rounded-2xl border border-border bg-surface/80 p-4 lg:p-6 shadow-sm shadow-black/5">
            <SettingsContent
              section={currentSection}
              businessId={businessId}
              currentBusiness={currentBusiness}
              businessLoading={businessLoading}
            />
          </div>
        </main>
      </div>
    </main>
  );
}

/**
 * Settings Content Component - Renders the appropriate content based on section
 */
function SettingsContent({
  section,
  businessId,
  currentBusiness,
  businessLoading,
}: {
  section: string;
  businessId: number;
  currentBusiness: any;
  businessLoading: boolean;
}) {
  switch (section) {
    case 'profile':
      return (
        <ProfileSection
          businessId={businessId}
          currentBusiness={currentBusiness}
          businessLoading={businessLoading}
        />
      );

    case 'appearance':
      return <AppearanceSection businessId={businessId} />;

    case 'languages':
      return <LanguagesSection businessId={businessId} />;

    case 'currency':
      return <CurrencySection businessId={businessId} />;

    case 'alerts':
      return <AlertsSection businessId={businessId} />;

    case 'access':
      return <AccessControlSection businessId={businessId} />;

    case 'privacy':
      return <PrivacySection businessId={businessId} />;

    case 'connections':
      return <ConnectionsSection businessId={businessId} />;

    default:
      return (
        <div className="text-center py-8 text-text-muted">
          Select a setting from the sidebar
        </div>
      );
  }
}

/**
 * Profile Section - Edit business profile information
 */
function ProfileSection({
  businessId,
  currentBusiness,
  businessLoading,
}: {
  businessId: number;
  currentBusiness: any;
  businessLoading: boolean;
}) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    image_url: '',
  });

  useEffect(() => {
    if (currentBusiness) {
      setFormData({
        name: currentBusiness.name || '',
        description: currentBusiness.description || '',
        image_url: currentBusiness.image_url || '',
      });
    }
  }, [currentBusiness]);

  const updateMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; image_url?: string }) => {
      const response = await apiClient.put(`/businesses/${businessId}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', businessId] });
      setIsEditing(false);
    },
  });

  const handleSave = () => {
    updateMutation.mutate(formData);
  };

  if (businessLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold mb-2">Business Profile</h2>
          <p className="text-sm text-text-muted">Update your business information and branding</p>
        </div>
        {!isEditing && (
          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
            Edit Profile
          </Button>
        )}
      </div>

      {/* Business Status */}
      {currentBusiness && (
        <div className="space-y-4">
          <h3 className="text-sm font-medium">Business Status</h3>
          {currentBusiness.approval_status === 'pending' && (
            <div className="rounded-xl border border-amber-300/80 bg-amber-500/5 p-4">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-amber-900 dark:text-amber-200">Pending approval</h4>
                  <p className="text-sm text-amber-800 dark:text-amber-300 mt-1">
                    Your business is under review. It won&apos;t be visible to customers until approved.
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-400 mt-2">
                    Submitted: {format(new Date(currentBusiness.created_at), 'MMM dd, yyyy')}
                  </p>
                </div>
              </div>
            </div>
          )}
          {currentBusiness.approval_status === 'approved' && (
            <div className="rounded-xl border border-emerald-300/80 bg-emerald-500/5 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-emerald-900 dark:text-emerald-200">Approved</h4>
                  <p className="text-sm text-emerald-800 dark:text-emerald-300 mt-1">
                    Your business is approved and visible to customers.
                  </p>
                </div>
              </div>
            </div>
          )}
          {currentBusiness.approval_status === 'rejected' && (
            <div className="rounded-xl border border-red-300/80 bg-red-500/5 p-4">
              <div className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-red-900 dark:text-red-200">Rejected</h4>
                  <p className="text-sm text-red-800 dark:text-red-300 mt-1">
                    {currentBusiness?.rejection_reason || 'Please contact support for details.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Profile Form */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium">Business Information</h3>

        {/* Logo */}
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-xl border-2 border-dashed border-border flex items-center justify-center bg-surface overflow-hidden">
            {formData.image_url ? (
              <img src={formData.image_url} alt="Business logo" className="w-full h-full object-cover" />
            ) : (
              <Building2 className="w-8 h-8 text-text-muted" />
            )}
          </div>
          {isEditing && (
            <div className="flex-1">
              <Input
                label="Logo URL"
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                placeholder="https://example.com/logo.png"
              />
            </div>
          )}
        </div>

        {/* Name */}
        <div>
          {isEditing ? (
            <Input
              label="Business Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter business name"
            />
          ) : (
            <div>
              <label className="text-sm font-medium text-text-muted">Business Name</label>
              <p className="mt-1 text-base">{currentBusiness?.name || '-'}</p>
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          {isEditing ? (
            <Textarea
              label="Description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe your business..."
              rows={4}
            />
          ) : (
            <div>
              <label className="text-sm font-medium text-text-muted">Description</label>
              <p className="mt-1 text-base">{currentBusiness?.description || '-'}</p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        {isEditing && (
          <div className="flex items-center gap-3 pt-4">
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? <Spinner size="sm" /> : <Save className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setIsEditing(false);
                if (currentBusiness) {
                  setFormData({
                    name: currentBusiness.name || '',
                    description: currentBusiness.description || '',
                    image_url: currentBusiness.image_url || '',
                  });
                }
              }}
            >
              Cancel
            </Button>
          </div>
        )}

        {updateMutation.isError && (
          <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600 dark:text-red-400">
            Failed to update profile. Please try again.
          </div>
        )}
      </div>
    </div>
  );
}



/**
 * Appearance Section - Theme and visual settings
 */
function AppearanceSection({ businessId }: { businessId: number }) {
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [primaryColor, setPrimaryColor] = useState('#6366f1');
  const [isSaving, setIsSaving] = useState(false);

  const themeOptions = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  const colorPresets = [
    { name: 'Indigo', value: '#6366f1' },
    { name: 'Blue', value: '#3b82f6' },
    { name: 'Green', value: '#22c55e' },
    { name: 'Orange', value: '#f97316' },
    { name: 'Pink', value: '#ec4899' },
    { name: 'Purple', value: '#a855f7' },
  ];

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiClient.put(`/businesses/${businessId}/settings`, {
        theme,
        primary_color: primaryColor,
      });
    } catch (error) {
      console.error('Failed to save appearance settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-2">Appearance</h2>
        <p className="text-sm text-text-muted">Customize the look and feel of your business</p>
      </div>

      {/* Theme Selection */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Theme</h3>
        <div className="grid grid-cols-3 gap-3">
          {themeOptions.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                onClick={() => setTheme(option.value as 'light' | 'dark' | 'system')}
                className={cn(
                  'flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all',
                  theme === option.value
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-border hover:border-primary-300'
                )}
              >
                <Icon className={cn('w-6 h-6', theme === option.value ? 'text-primary-500' : 'text-text-muted')} />
                <span className={cn('text-sm font-medium', theme === option.value ? 'text-primary-600' : 'text-text')}>
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Color */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Primary Color</h3>
        <div className="flex flex-wrap gap-3">
          {colorPresets.map((color) => (
            <button
              key={color.value}
              onClick={() => setPrimaryColor(color.value)}
              className={cn(
                'w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center',
                primaryColor === color.value ? 'border-text scale-110' : 'border-transparent hover:scale-105'
              )}
              style={{ backgroundColor: color.value }}
              title={color.name}
            >
              {primaryColor === color.value && <Check className="w-5 h-5 text-white" />}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 mt-3">
          <label className="text-sm text-text-muted">Custom:</label>
          <input
            type="color"
            value={primaryColor}
            onChange={(e) => setPrimaryColor(e.target.value)}
            className="w-10 h-10 rounded-lg cursor-pointer border border-border"
          />
          <Input
            value={primaryColor}
            onChange={(e) => setPrimaryColor(e.target.value)}
            className="w-28"
            placeholder="#000000"
          />
        </div>
      </div>

      {/* Save Button */}
      <div className="pt-4">
        <Button variant="primary" onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Spinner size="sm" /> : <Save className="w-4 h-4 mr-2" />}
          Save Appearance
        </Button>
      </div>
    </div>
  );
}

/**
 * Languages Section - i18n language settings
 */
function LanguagesSection({ businessId }: { businessId: number }) {
  const [primaryLanguage, setPrimaryLanguage] = useState('en');
  const [enabledLanguages, setEnabledLanguages] = useState<string[]>(['en']);
  const [isSaving, setIsSaving] = useState(false);

  const availableLanguages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'es', name: 'Spanish', flag: '🇪🇸' },
    { code: 'fr', name: 'French', flag: '🇫🇷' },
    { code: 'de', name: 'German', flag: '🇩🇪' },
    { code: 'it', name: 'Italian', flag: '🇮🇹' },
    { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
    { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
    { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
    { code: 'ko', name: 'Korean', flag: '🇰🇷' },
    { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
    { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
  ];

  const toggleLanguage = (code: string) => {
    if (code === primaryLanguage) return; // Can't disable primary language
    setEnabledLanguages((prev) =>
      prev.includes(code) ? prev.filter((l) => l !== code) : [...prev, code]
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiClient.put(`/businesses/${businessId}/settings`, {
        primary_language: primaryLanguage,
        enabled_languages: enabledLanguages,
      });
    } catch (error) {
      console.error('Failed to save language settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-2">Languages</h2>
        <p className="text-sm text-text-muted">Manage translations and language settings</p>
      </div>

      {/* Primary Language */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Primary Language</h3>
        <Select
          value={primaryLanguage}
          onChange={(e) => {
            const newPrimary = e.target.value;
            setPrimaryLanguage(newPrimary);
            if (!enabledLanguages.includes(newPrimary)) {
              setEnabledLanguages([...enabledLanguages, newPrimary]);
            }
          }}
          options={availableLanguages.map((lang) => ({
            value: lang.code,
            label: `${lang.flag} ${lang.name}`,
          }))}
        />
      </div>

      {/* Enabled Languages */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Enabled Languages</h3>
        <p className="text-xs text-text-muted">Select which languages your business supports</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {availableLanguages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => toggleLanguage(lang.code)}
              disabled={lang.code === primaryLanguage}
              className={cn(
                'flex items-center gap-2 p-3 rounded-xl border transition-all text-left',
                enabledLanguages.includes(lang.code)
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-border hover:border-primary-300',
                lang.code === primaryLanguage && 'opacity-75 cursor-not-allowed'
              )}
            >
              <span className="text-xl">{lang.flag}</span>
              <span className="text-sm font-medium flex-1">{lang.name}</span>
              {enabledLanguages.includes(lang.code) && (
                <Check className="w-4 h-4 text-primary-500" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Save Button */}
      <div className="pt-4">
        <Button variant="primary" onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Spinner size="sm" /> : <Save className="w-4 h-4 mr-2" />}
          Save Languages
        </Button>
      </div>
    </div>
  );
}



/**
 * Currency Section - Currency settings
 */
function CurrencySection({ businessId }: { businessId: number }) {
  const [primaryCurrency, setPrimaryCurrency] = useState('USD');
  const [displayFormat, setDisplayFormat] = useState('symbol');
  const [decimalPlaces, setDecimalPlaces] = useState(2);
  const [isSaving, setIsSaving] = useState(false);

  const currencies = [
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
    { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
    { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
    { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
    { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  ];

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiClient.put(`/businesses/${businessId}/settings`, {
        primary_currency: primaryCurrency,
        currency_display_format: displayFormat,
        decimal_places: decimalPlaces,
      });
    } catch (error) {
      console.error('Failed to save currency settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const selectedCurrency = currencies.find((c) => c.code === primaryCurrency);
  const previewAmount = 1234.56;
  const formattedPreview =
    displayFormat === 'symbol'
      ? `${selectedCurrency?.symbol}${previewAmount.toFixed(decimalPlaces)}`
      : `${previewAmount.toFixed(decimalPlaces)} ${primaryCurrency}`;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-2">Currency</h2>
        <p className="text-sm text-text-muted">Set your business currency preferences</p>
      </div>

      {/* Primary Currency */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Primary Currency</h3>
        <Select
          value={primaryCurrency}
          onChange={(e) => setPrimaryCurrency(e.target.value)}
          options={currencies.map((curr) => ({
            value: curr.code,
            label: `${curr.symbol} ${curr.name} (${curr.code})`,
          }))}
        />
      </div>

      {/* Display Format */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Display Format</h3>
        <div className="flex gap-3">
          <button
            onClick={() => setDisplayFormat('symbol')}
            className={cn(
              'flex-1 p-3 rounded-xl border-2 transition-all text-center',
              displayFormat === 'symbol'
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-border hover:border-primary-300'
            )}
          >
            <span className="text-lg font-medium">{selectedCurrency?.symbol}100</span>
            <p className="text-xs text-text-muted mt-1">Symbol first</p>
          </button>
          <button
            onClick={() => setDisplayFormat('code')}
            className={cn(
              'flex-1 p-3 rounded-xl border-2 transition-all text-center',
              displayFormat === 'code'
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-border hover:border-primary-300'
            )}
          >
            <span className="text-lg font-medium">100 {primaryCurrency}</span>
            <p className="text-xs text-text-muted mt-1">Code after</p>
          </button>
        </div>
      </div>

      {/* Decimal Places */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Decimal Places</h3>
        <div className="flex gap-2">
          {[0, 1, 2, 3].map((num) => (
            <button
              key={num}
              onClick={() => setDecimalPlaces(num)}
              className={cn(
                'w-12 h-12 rounded-xl border-2 transition-all font-medium',
                decimalPlaces === num
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-600'
                  : 'border-border hover:border-primary-300'
              )}
            >
              {num}
            </button>
          ))}
        </div>
      </div>

      {/* Preview */}
      <div className="rounded-xl border border-border bg-surface-alt p-4">
        <h4 className="text-sm font-medium mb-2">Preview</h4>
        <p className="text-2xl font-semibold">{formattedPreview}</p>
      </div>

      {/* Save Button */}
      <div className="pt-4">
        <Button variant="primary" onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Spinner size="sm" /> : <Save className="w-4 h-4 mr-2" />}
          Save Currency Settings
        </Button>
      </div>
    </div>
  );
}

/**
 * Alerts Section - Notification settings
 */
function AlertsSection({ businessId }: { businessId: number }) {
  const [settings, setSettings] = useState({
    emailNotifications: true,
    pushNotifications: true,
    smsNotifications: false,
    newOrderAlert: true,
    orderStatusChange: true,
    newCustomer: true,
    lowStock: true,
    dailySummary: false,
    weeklySummary: true,
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleToggle = (key: keyof typeof settings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiClient.put(`/businesses/${businessId}/settings`, {
        notification_settings: settings,
      });
    } catch (error) {
      console.error('Failed to save alert settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const alertGroups = [
    {
      title: 'Notification Channels',
      items: [
        { key: 'emailNotifications', label: 'Email Notifications', description: 'Receive alerts via email' },
        { key: 'pushNotifications', label: 'Push Notifications', description: 'Browser and mobile push alerts' },
        { key: 'smsNotifications', label: 'SMS Notifications', description: 'Text message alerts (charges may apply)' },
      ],
    },
    {
      title: 'Alert Types',
      items: [
        { key: 'newOrderAlert', label: 'New Orders', description: 'When a new order is placed' },
        { key: 'orderStatusChange', label: 'Order Status Changes', description: 'When order status is updated' },
        { key: 'newCustomer', label: 'New Customers', description: 'When a new customer registers' },
        { key: 'lowStock', label: 'Low Stock Alerts', description: 'When inventory is running low' },
      ],
    },
    {
      title: 'Summary Reports',
      items: [
        { key: 'dailySummary', label: 'Daily Summary', description: 'Daily business activity report' },
        { key: 'weeklySummary', label: 'Weekly Summary', description: 'Weekly business performance report' },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-2">Alerts</h2>
        <p className="text-sm text-text-muted">Configure notification alerts</p>
      </div>

      {alertGroups.map((group) => (
        <div key={group.title} className="space-y-3">
          <h3 className="text-sm font-medium">{group.title}</h3>
          <div className="space-y-2">
            {group.items.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface"
              >
                <div>
                  <p className="font-medium text-sm">{item.label}</p>
                  <p className="text-xs text-text-muted">{item.description}</p>
                </div>
                <Switch
                  checked={settings[item.key as keyof typeof settings]}
                  onChange={() => handleToggle(item.key as keyof typeof settings)}
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Save Button */}
      <div className="pt-4">
        <Button variant="primary" onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Spinner size="sm" /> : <Save className="w-4 h-4 mr-2" />}
          Save Alert Settings
        </Button>
      </div>
    </div>
  );
}



/**
 * Access Control Section - Roles and permissions
 */
function AccessControlSection({ businessId: _businessId }: { businessId: number }) {
  const [roles, setRoles] = useState([
    { id: 1, name: 'Manager', permissions: ['view_orders', 'manage_orders', 'view_customers', 'manage_staff'] },
    { id: 2, name: 'Staff', permissions: ['view_orders', 'manage_orders'] },
    { id: 3, name: 'Viewer', permissions: ['view_orders', 'view_customers'] },
  ]);
  const [showAddRole, setShowAddRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');

  const allPermissions = [
    { key: 'view_orders', label: 'View Orders', group: 'Orders' },
    { key: 'manage_orders', label: 'Manage Orders', group: 'Orders' },
    { key: 'view_customers', label: 'View Customers', group: 'Customers' },
    { key: 'manage_customers', label: 'Manage Customers', group: 'Customers' },
    { key: 'view_staff', label: 'View Staff', group: 'Staff' },
    { key: 'manage_staff', label: 'Manage Staff', group: 'Staff' },
    { key: 'view_analytics', label: 'View Analytics', group: 'Analytics' },
    { key: 'manage_settings', label: 'Manage Settings', group: 'Settings' },
  ];

  const handleAddRole = () => {
    if (newRoleName.trim()) {
      setRoles([...roles, { id: Date.now(), name: newRoleName, permissions: [] }]);
      setNewRoleName('');
      setShowAddRole(false);
    }
  };

  const togglePermission = (roleId: number, permission: string) => {
    setRoles(
      roles.map((role) =>
        role.id === roleId
          ? {
              ...role,
              permissions: role.permissions.includes(permission)
                ? role.permissions.filter((p) => p !== permission)
                : [...role.permissions, permission],
            }
          : role
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold mb-2">Access Control</h2>
          <p className="text-sm text-text-muted">Manage roles and permissions</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowAddRole(true)}>
          <Users className="w-4 h-4 mr-2" />
          Add Role
        </Button>
      </div>

      {/* Add Role Modal */}
      <Modal isOpen={showAddRole} onClose={() => setShowAddRole(false)} title="Add New Role">
        <div className="space-y-4">
          <Input
            label="Role Name"
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
            placeholder="e.g., Supervisor"
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowAddRole(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleAddRole}>
              Add Role
            </Button>
          </div>
        </div>
      </Modal>

      {/* Roles List */}
      <div className="space-y-4">
        {roles.map((role) => (
          <div key={role.id} className="rounded-xl border border-border p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium flex items-center gap-2">
                <Key className="w-4 h-4 text-primary-500" />
                {role.name}
              </h3>
              <span className="text-xs text-text-muted">
                {role.permissions.length} permissions
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {allPermissions.map((perm) => (
                <button
                  key={perm.key}
                  onClick={() => togglePermission(role.id, perm.key)}
                  className={cn(
                    'text-xs p-2 rounded-lg border transition-all text-left',
                    role.permissions.includes(perm.key)
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-600'
                      : 'border-border hover:border-primary-300'
                  )}
                >
                  {perm.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Save Button */}
      <div className="pt-4">
        <Button variant="primary">
          <Save className="w-4 h-4 mr-2" />
          Save Access Control
        </Button>
      </div>
    </div>
  );
}

/**
 * Privacy Section - Data and privacy settings
 */
function PrivacySection({ businessId }: { businessId: number }) {
  const [settings, setSettings] = useState({
    dataRetentionDays: 365,
    anonymizeCustomerData: false,
    allowDataExport: true,
    showCustomerHistory: true,
    requireConsent: true,
    cookieConsent: true,
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiClient.put(`/businesses/${businessId}/settings`, {
        privacy_settings: settings,
      });
    } catch (error) {
      console.error('Failed to save privacy settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-2">Privacy</h2>
        <p className="text-sm text-text-muted">Manage privacy and data settings</p>
      </div>

      {/* Data Retention */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          Data Retention Period
        </h3>
        <Select
          value={settings.dataRetentionDays.toString()}
          onChange={(e) =>
            setSettings({ ...settings, dataRetentionDays: parseInt(e.target.value) })
          }
          options={[
            { value: '30', label: '30 days' },
            { value: '90', label: '90 days' },
            { value: '180', label: '6 months' },
            { value: '365', label: '1 year' },
            { value: '730', label: '2 years' },
            { value: '0', label: 'Forever' },
          ]}
        />
        <p className="text-xs text-text-muted">
          How long to keep customer data after their last activity
        </p>
      </div>

      {/* Privacy Toggles */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Privacy Options</h3>
        <div className="space-y-2">
          {[
            {
              key: 'anonymizeCustomerData',
              label: 'Anonymize Customer Data',
              description: 'Remove personal identifiers from analytics',
              icon: EyeOff,
            },
            {
              key: 'allowDataExport',
              label: 'Allow Data Export',
              description: 'Let customers export their data',
              icon: FileText,
            },
            {
              key: 'showCustomerHistory',
              label: 'Show Customer History',
              description: 'Display order history to customers',
              icon: Eye,
            },
            {
              key: 'requireConsent',
              label: 'Require Marketing Consent',
              description: 'Ask for consent before marketing communications',
              icon: Check,
            },
            {
              key: 'cookieConsent',
              label: 'Cookie Consent Banner',
              description: 'Show cookie consent to visitors',
              icon: Shield,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.key}
                className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 text-text-muted" />
                  <div>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-text-muted">{item.description}</p>
                  </div>
                </div>
                <Switch
                  checked={settings[item.key as keyof typeof settings] as boolean}
                  onChange={() =>
                    setSettings({
                      ...settings,
                      [item.key]: !settings[item.key as keyof typeof settings],
                    })
                  }
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-red-600">Danger Zone</h3>
        <div className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-900/10 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm text-red-700 dark:text-red-400">Delete All Customer Data</p>
              <p className="text-xs text-red-600 dark:text-red-500">
                Permanently remove all customer data. This cannot be undone.
              </p>
            </div>
            <Button variant="outline" size="sm" className="border-red-300 text-red-600 hover:bg-red-100">
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="pt-4">
        <Button variant="primary" onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Spinner size="sm" /> : <Save className="w-4 h-4 mr-2" />}
          Save Privacy Settings
        </Button>
      </div>
    </div>
  );
}



/**
 * Connections Section - Third-party integrations
 */
function ConnectionsSection({ businessId: _businessId }: { businessId: number }) {
  const [connections, setConnections] = useState([
    { id: 'stripe', name: 'Stripe', description: 'Payment processing', connected: true, icon: '💳' },
    { id: 'razorpay', name: 'Razorpay', description: 'Payment gateway for India', connected: false, icon: '💰' },
    { id: 'twilio', name: 'Twilio', description: 'SMS notifications', connected: false, icon: '📱' },
    { id: 'sendgrid', name: 'SendGrid', description: 'Email delivery', connected: true, icon: '📧' },
    { id: 'google', name: 'Google Business', description: 'Business profile sync', connected: false, icon: '🔍' },
    { id: 'facebook', name: 'Facebook', description: 'Social media integration', connected: false, icon: '📘' },
    { id: 'whatsapp', name: 'WhatsApp Business', description: 'Customer messaging', connected: false, icon: '💬' },
    { id: 'zapier', name: 'Zapier', description: 'Workflow automation', connected: false, icon: '⚡' },
  ]);

  const [showConnectModal, setShowConnectModal] = useState(false);
  const [selectedConnection, setSelectedConnection] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState('');

  const handleConnect = (id: string) => {
    setSelectedConnection(id);
    setShowConnectModal(true);
  };

  const handleDisconnect = (id: string) => {
    setConnections(
      connections.map((conn) => (conn.id === id ? { ...conn, connected: false } : conn))
    );
  };

  const handleSaveConnection = () => {
    if (selectedConnection && apiKey) {
      setConnections(
        connections.map((conn) =>
          conn.id === selectedConnection ? { ...conn, connected: true } : conn
        )
      );
      setShowConnectModal(false);
      setApiKey('');
      setSelectedConnection(null);
    }
  };

  const selectedConn = connections.find((c) => c.id === selectedConnection);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-2">Connections</h2>
        <p className="text-sm text-text-muted">Connect with third-party services</p>
      </div>

      {/* Connect Modal */}
      <Modal
        isOpen={showConnectModal}
        onClose={() => {
          setShowConnectModal(false);
          setApiKey('');
          setSelectedConnection(null);
        }}
        title={`Connect ${selectedConn?.name || ''}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-text-muted">
            Enter your API key to connect {selectedConn?.name}
          </p>
          <Input
            label="API Key"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Enter your API key"
          />
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowConnectModal(false);
                setApiKey('');
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveConnection} disabled={!apiKey}>
              Connect
            </Button>
          </div>
        </div>
      </Modal>

      {/* Connections Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {connections.map((conn) => (
          <div
            key={conn.id}
            className={cn(
              'rounded-xl border p-4 transition-all',
              conn.connected
                ? 'border-emerald-300 bg-emerald-50/50 dark:bg-emerald-900/10'
                : 'border-border'
            )}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{conn.icon}</span>
                <div>
                  <h3 className="font-medium flex items-center gap-2">
                    {conn.name}
                    {conn.connected && (
                      <span className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                        Connected
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-text-muted">{conn.description}</p>
                </div>
              </div>
              {conn.connected ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDisconnect(conn.id)}
                  className="text-red-600 border-red-300 hover:bg-red-50"
                >
                  <Unlink className="w-3 h-3 mr-1" />
                  Disconnect
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => handleConnect(conn.id)}>
                  <LinkIcon className="w-3 h-3 mr-1" />
                  Connect
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Info */}
      <div className="rounded-xl border border-primary-200 bg-primary-50/50 dark:bg-primary-900/10 p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-primary-500 mt-0.5" />
          <div>
            <h4 className="font-medium text-sm">Need a custom integration?</h4>
            <p className="text-xs text-text-muted mt-1">
              Contact our support team to discuss custom integration options for your business.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
