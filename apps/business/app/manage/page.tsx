'use client';

import { Suspense, useState, useCallback, useMemo, memo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { cn } from '@mot/ui';
import { useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Building2,
  Settings,
  Package,
  Workflow,
  ChevronDown,
  GitBranch,
  Check,
  AlertCircle,
  Briefcase,
  Calendar,
  ShoppingCart,
  Tag,
  Activity,
  Receipt,
  Bell,
  QrCode,
  LayoutGrid,
  ListTodo,
  Zap,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  ServicesTab,
  OrdersTab,
  ProcessStagesTab,
  StaffTab,
  BranchesTab,
  TagsTab,
  LabelsTab,
  CustomerActivityTab,
  TaxSettingsTab,
  NotificationSoundSettingsTab,
  SelfOrderQRTab,
  StationsDashboardTab,
  TasksTab,
  BillingTab,
  BillingConfigTab,
  BranchPrintersTab,
  FloorTab,
  StockOverviewTab,
} from '../../components/manage';
import { useBusinessBranches } from '../../hooks/useBusiness';

// ============================================================================
// NAVIGATION CONFIGURATION
// ============================================================================

interface NavSection {
  id: string;
  label: string;
  icon: LucideIcon;
  businessOnly?: boolean; // Only show in business context
  branchOnly?: boolean; // Only show in branch context
}

interface NavMode {
  id: string;
  label: string;
  icon: LucideIcon;
  description: string;
  sections: NavSection[];
}

/**
 * Navigation configuration with 4 core modes (restructured).
 *
 * Work: Live operations - Floor (stations + items), Queue, Tasks, Billing
 * Catalog & Setup: Item templates, tags, QR codes - configuration only
 * Team: People management (staff + branches)
 * Settings: Process rules, tax, billing config, printers, notifications
 *
 * KEY CHANGE: Stations + Orders/Services are now combined in a single "Floor" tab
 * under Work mode for seamless live operations workflow.
 */
const NAVIGATION_MODES: NavMode[] = [
  {
    id: 'work',
    label: 'Work',
    icon: Zap,
    description: 'Live operations - floor, queue, tasks, billing',
    sections: [
      { id: 'floor', label: 'Floor', icon: LayoutGrid, branchOnly: true },
      { id: 'activity', label: 'Queue / Activity', icon: Activity, branchOnly: true },
      { id: 'tasks', label: 'Tasks', icon: ListTodo, branchOnly: true },
      { id: 'billing', label: 'Billing', icon: Receipt, branchOnly: true },
    ],
  },
  {
    id: 'catalog',
    label: 'Catalog & Setup',
    icon: Package,
    description: 'Item templates, categories, labels, tags, and self-order',
    sections: [
      { id: 'services', label: 'Services', icon: Calendar },
      { id: 'orders', label: 'Products', icon: ShoppingCart },
      { id: 'stock', label: 'Stock Overview', icon: Package },
      { id: 'stations', label: 'Stations Config', icon: LayoutGrid, branchOnly: true },
      { id: 'labels', label: 'Labels', icon: Tag },
      { id: 'tags', label: 'Tags', icon: Tag },
      { id: 'self-order', label: 'Self-Order QR', icon: QrCode, branchOnly: true },
    ],
  },
  {
    id: 'team',
    label: 'Team',
    icon: Users,
    description: 'Staff and branch management',
    sections: [
      { id: 'staff', label: 'Staff', icon: Users },
      { id: 'branches', label: 'Branches', icon: Building2, businessOnly: true },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    description: 'Process rules, tax, billing config, and preferences',
    sections: [
      { id: 'process', label: 'Process Stages', icon: Workflow },
      { id: 'tax', label: 'Tax Settings', icon: Receipt },
      { id: 'billing-config', label: 'Billing Config', icon: Receipt },
      { id: 'printers', label: 'Printers', icon: Receipt, branchOnly: true },
      { id: 'notifications', label: 'Notifications', icon: Bell },
    ],
  },
];

/**
 * Business Manage Page - 2-Level Navigation Layout
 *
 * Level 1: Mode Switcher (horizontal top bar)
 * Level 2: Vertical Sidebar (mode-specific sections)
 *
 * URL structure: ?mode=catalog&section=services&context=branch&branch=1
 */

function ManagePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { businessId, activeBranchId, setActiveBranchId, setActiveBusinessId, businessContexts } = useAuth();
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);
  const [showBusinessDropdown, setShowBusinessDropdown] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // ============================================================================
  // INTERNAL STATE FOR INSTANT TAB SWITCHING
  // Use internal state for section/mode changes to avoid router.push() delays
  // URL is synced via replaceState for bookmarking without triggering re-renders
  // ============================================================================

  // Initialize from URL params on first render only
  const initialContext = searchParams?.get('context') || 'business';
  const initialMode = searchParams?.get('mode') || 'catalog';
  const initialSection = searchParams?.get('section') || 'services';
  const initialBranchId = searchParams?.get('branch');

  // Internal state for instant switching (no router.push)
  const [currentContext, setCurrentContext] = useState(initialContext);
  const [currentMode, setCurrentMode] = useState(initialMode);
  const [currentSection, setCurrentSection] = useState(initialSection);
  const [selectedBranchIdState, setSelectedBranchIdState] = useState<number | null>(
    initialBranchId ? parseInt(initialBranchId) : activeBranchId
  );

  // Fetch branches for the selector
  const { data: branchesData, isLoading: branchesLoading } = useBusinessBranches(businessId || 0, {
    enabled: !!businessId
  });

  // Extract branches array from API response
  type BranchData = { id: number; branch_name: string; is_main_branch?: boolean };
  const branches: BranchData[] = Array.isArray(branchesData)
    ? branchesData
    : (branchesData as unknown as { data?: BranchData[] })?.data || [];

  // Get current business name
  const currentBusiness = businessContexts?.find(b => b.business_id === businessId);
  const businessName = currentBusiness?.business_name || 'Select Business';
  const isBranchContext = currentContext === 'branch';

  // Use internal state for branch selection
  const selectedBranchId = selectedBranchIdState || activeBranchId;
  const selectedBranch = branches.find((b) => b.id === selectedBranchId);
  const hasBranchSelected = selectedBranchId && selectedBranchId > 0;

  // ============================================================================
  // URL SYNC - Update URL for bookmarking without triggering re-renders
  // Uses history.replaceState to avoid Next.js router overhead
  // ============================================================================
  const syncUrlToState = useCallback(() => {
    const params = new URLSearchParams();
    params.set('mode', currentMode);
    params.set('section', currentSection);
    params.set('context', currentContext);
    if (isBranchContext && selectedBranchId) {
      params.set('branch', selectedBranchId.toString());
    }
    // Use replaceState to update URL without navigation
    window.history.replaceState(null, '', `/manage?${params.toString()}`);
  }, [currentMode, currentSection, currentContext, isBranchContext, selectedBranchId]);

  // Sync URL whenever state changes (for bookmarking)
  useEffect(() => {
    syncUrlToState();
  }, [syncUrlToState]);

  // Get current mode configuration and filter sections based on context
  const currentModeConfig = useMemo(() => {
    const mode = NAVIGATION_MODES.find(m => m.id === currentMode) || NAVIGATION_MODES[1];
    return {
      ...mode,
      sections: mode.sections.filter(section => {
        if (isBranchContext && section.businessOnly) return false;
        if (!isBranchContext && section.branchOnly) return false;
        return true;
      })
    };
  }, [currentMode, isBranchContext]);

  // ============================================================================
  // INSTANT HANDLERS - Use setState instead of router.push for instant switching
  // ============================================================================

  // Handle mode change - INSTANT via setState
  const handleModeChange = useCallback((modeId: string) => {
    const mode = NAVIGATION_MODES.find(m => m.id === modeId);
    if (!mode) return;

    // Get first available section for this mode
    const availableSections = mode.sections.filter(s => {
      if (isBranchContext && s.businessOnly) return false;
      if (!isBranchContext && s.branchOnly) return false;
      return true;
    });
    const firstSection = availableSections[0]?.id || mode.sections[0]?.id;

    setCurrentMode(modeId);
    setCurrentSection(firstSection);
    setIsMobileSidebarOpen(false);
  }, [isBranchContext]);

  // Handle section change - INSTANT via setState
  const handleSectionChange = useCallback((sectionId: string) => {
    setCurrentSection(sectionId);
    setIsMobileSidebarOpen(false);
  }, []);

  // Handle context change (Business vs Branch) - INSTANT via setState
  const handleContextChange = useCallback((context: 'business' | 'branch') => {
    setCurrentContext(context);
    setCurrentMode('catalog');
    setCurrentSection('services');
  }, []);

  // Handle branch selection - INSTANT via setState
  const handleBranchSelect = useCallback((branchId: number) => {
    setSelectedBranchIdState(branchId);
    setActiveBranchId(branchId);
  }, [setActiveBranchId]);

  // Handle business change - requires data refresh, so use router
  const handleBusinessChange = useCallback((newBusinessId: number) => {
    setActiveBusinessId(newBusinessId);
    queryClient.invalidateQueries({ queryKey: ['business'] });
    queryClient.invalidateQueries({ queryKey: ['branches'] });
    queryClient.invalidateQueries({ queryKey: ['services'] });
    queryClient.invalidateQueries({ queryKey: ['items'] });
    setShowBusinessDropdown(false);
    // Reset to default state
    setCurrentMode('catalog');
    setCurrentSection('services');
    setCurrentContext('business');
    router.push('/manage?mode=catalog&section=services');
  }, [setActiveBusinessId, queryClient, router]);

  if (!businessId) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-16 text-text">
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
                <h1 className="text-lg font-semibold">Manage</h1>
              </div>
            </div>

            {/* Center: Context Toggle + Selectors */}
            <div className="hidden sm:flex items-center gap-3">
              {/* Context Toggle */}
              <div className="inline-flex rounded-lg border border-border bg-muted/30 p-0.5">
                <button
                  onClick={() => handleContextChange('business')}
                  className={cn(
                    'px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5',
                    !isBranchContext
                      ? 'bg-surface text-text shadow-sm'
                      : 'text-text-muted hover:text-text'
                  )}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  Business
                </button>
                <button
                  onClick={() => handleContextChange('branch')}
                  className={cn(
                    'px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5',
                    isBranchContext
                      ? 'bg-surface text-text shadow-sm'
                      : 'text-text-muted hover:text-text'
                  )}
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  Branch
                </button>
              </div>

              {/* Business Selector */}
              <div className="relative">
                <button
                  onClick={() => setShowBusinessDropdown(!showBusinessDropdown)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-muted/30 border border-border text-xs hover:border-primary-300 dark:hover:border-primary-700 transition-all"
                >
                  <Briefcase className="w-3.5 h-3.5 text-primary-500" />
                  <span className="font-medium max-w-[100px] truncate">{businessName}</span>
                  <ChevronDown className={cn('w-3.5 h-3.5 text-text-muted transition-transform', showBusinessDropdown && 'rotate-180')} />
                </button>
                {showBusinessDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowBusinessDropdown(false)} />
                    <div className="absolute top-full right-0 mt-2 z-50 min-w-[200px] max-h-[280px] overflow-y-auto rounded-xl border border-border bg-surface shadow-2xl shadow-black/15 py-1">
                      <div className="px-3 py-2 border-b border-border">
                        <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Switch Business</p>
                      </div>
                      {businessContexts?.map((business) => (
                        <button
                          key={business.business_id}
                          onClick={() => handleBusinessChange(business.business_id)}
                          className={cn(
                            'w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors',
                            business.business_id === businessId
                              ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                              : 'hover:bg-muted/60'
                          )}
                        >
                          {business.business_id === businessId && <Check className="w-3.5 h-3.5" />}
                          <span className="flex-1 truncate">{business.business_name}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Branch Selector */}
              {isBranchContext && (
                <div className="relative">
                  <button
                    onClick={() => setShowBranchDropdown(!showBranchDropdown)}
                    className={cn(
                      'flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs border transition-all',
                      selectedBranch
                        ? 'bg-muted/30 border-border hover:border-primary-300'
                        : 'bg-amber-50/80 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400'
                    )}
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    <span className="font-medium max-w-[100px] truncate">
                      {selectedBranch ? selectedBranch.branch_name : 'Select Branch'}
                    </span>
                    <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', showBranchDropdown && 'rotate-180')} />
                  </button>
                  {showBranchDropdown && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowBranchDropdown(false)} />
                      <div className="absolute top-full right-0 mt-2 z-50 min-w-[180px] max-h-[260px] overflow-y-auto rounded-xl border border-border bg-surface shadow-2xl shadow-black/15 py-1">
                        <div className="px-3 py-2 border-b border-border">
                          <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Switch Branch</p>
                        </div>
                        {branchesLoading ? (
                          <div className="px-3 py-3 text-xs text-text-muted text-center">Loading...</div>
                        ) : branches?.length === 0 ? (
                          <div className="px-3 py-3 text-xs text-text-muted text-center">No branches</div>
                        ) : (
                          branches?.map((branch) => (
                            <button
                              key={branch.id}
                              onClick={() => {
                                handleBranchSelect(branch.id);
                                setShowBranchDropdown(false);
                              }}
                              className={cn(
                                'w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors',
                                branch.id === selectedBranchId
                                  ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                  : 'hover:bg-muted/60'
                              )}
                            >
                              {branch.id === selectedBranchId && <Check className="w-3.5 h-3.5" />}
                              <span className="flex-1 truncate">{branch.branch_name}</span>
                              {branch.is_main_branch && (
                                <span className="text-[9px] px-1 py-0.5 rounded bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400">Main</span>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Right: Quick actions placeholder */}
            <div className="w-8" />
          </div>
        </div>
      </header>

      {/* ====== MODE SWITCHER BAR ====== */}
      <nav className="border-b border-border bg-surface/50">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-1">
            {NAVIGATION_MODES.map((mode) => {
              const isActive = currentMode === mode.id;
              const ModeIcon = mode.icon;
              // Check if mode has any visible sections
              const hasVisibleSections = mode.sections.some(s => {
                if (isBranchContext && s.businessOnly) return false;
                if (!isBranchContext && s.branchOnly) return false;
                return true;
              });
              if (!hasVisibleSections) return null;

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
                const isDisabled = isBranchContext && !hasBranchSelected;

                return (
                  <button
                    key={section.id}
                    onClick={() => !isDisabled && handleSectionChange(section.id)}
                    disabled={isDisabled}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left',
                      isActive
                        ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border-l-2 border-primary-500'
                        : isDisabled
                          ? 'text-text-muted/40 cursor-not-allowed'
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
          {/* Branch Required Warning */}
          {isBranchContext && !hasBranchSelected ? (
            <BranchRequiredPrompt
              branches={branches || []}
              onSelect={handleBranchSelect}
              isLoading={branchesLoading}
            />
          ) : (
            <div className="rounded-2xl border border-border bg-surface/80 p-4 lg:p-6 shadow-sm shadow-black/5">
              <TabContent
                section={currentSection}
                isBranchContext={isBranchContext}
                businessId={businessId}
                branchId={selectedBranchId || undefined}
              />
            </div>
          )}
        </main>
      </div>
    </main>
  );
}

/**
 * Tab Content Component - Keeps all visited tabs mounted for instant switching
 * Uses CSS display:none to hide inactive tabs instead of unmounting
 * This prevents data refetching and preserves scroll position
 */
const TabContent = memo(function TabContent({
  section,
  isBranchContext,
  businessId,
  branchId,
}: {
  section: string;
  isBranchContext: boolean;
  businessId: number;
  branchId?: number;
}) {
  // Only pass branchId when in branch context - prevents business-level items from
  // showing branch-specific UI like "Import from Business" button
  const effectiveBranchId = isBranchContext ? branchId : undefined;
  // Track which tabs have been visited to lazy-mount them
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(new Set([section]));

  // Add current section to visited tabs
  useEffect(() => {
    setVisitedTabs(prev => {
      if (prev.has(section)) return prev;
      return new Set([...prev, section]);
    });
  }, [section]);

  // Helper to render a tab panel with proper visibility
  const renderTab = (id: string, component: React.ReactNode) => {
    if (!visitedTabs.has(id)) return null;
    return (
      <div key={id} style={{ display: section === id ? 'block' : 'none' }}>
        {component}
      </div>
    );
  };

  return (
    <>
      {/* Work mode - live operations */}
      {renderTab('floor', <FloorTab businessId={businessId} branchId={effectiveBranchId} />)}
      {renderTab('billing', <BillingTab businessId={businessId} branchId={effectiveBranchId} />)}
      {renderTab('activity', <CustomerActivityTab branchId={effectiveBranchId} />)}
      {renderTab('tasks', <TasksTab branchId={effectiveBranchId} />)}

      {/* Catalog & Setup mode - item configuration */}
      {renderTab('services', <ServicesTab branchId={effectiveBranchId} />)}
      {renderTab('orders', <OrdersTab branchId={effectiveBranchId} />)}
      {renderTab('stock', <StockOverviewTab branchId={effectiveBranchId} />)}
      {renderTab('stations', <StationsDashboardTab branchId={effectiveBranchId} />)}
      {renderTab('labels', <LabelsTab branchId={effectiveBranchId} />)}
      {renderTab('tags', <TagsTab branchId={effectiveBranchId} />)}
      {renderTab('self-order', <SelfOrderQRTab branchId={effectiveBranchId} />)}

      {/* Team mode */}
      {renderTab('staff', <StaffTab branchId={effectiveBranchId} />)}
      {renderTab('branches', <BranchesTab />)}

      {/* Settings mode */}
      {renderTab('process', <ProcessStagesTab branchId={effectiveBranchId} />)}
      {renderTab('tax', <TaxSettingsTab branchId={effectiveBranchId} />)}
      {renderTab('billing-config', <BillingConfigTab branchId={effectiveBranchId} />)}
      {renderTab('printers', <BranchPrintersTab branchId={effectiveBranchId} />)}
      {renderTab('notifications', <NotificationSoundSettingsTab branchId={effectiveBranchId} />)}
    </>
  );
});

/**
 * Prompt shown when branch selection is required but none selected
 */
function BranchRequiredPrompt({
  branches,
  onSelect,
  isLoading,
}: {
  branches: Array<{ id: number; branch_name: string }>;
  onSelect: (_branchId: number) => void;
  isLoading: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-4">
        <AlertCircle className="w-8 h-8 text-amber-600" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
        Select a Branch
      </h3>
      <p className="text-sm text-text-muted max-w-md mb-6">
        This section is branch-specific. Please select a branch to manage its settings, items, process rules, and staff.
      </p>

      {isLoading ? (
        <div className="text-sm text-text-muted">Loading branches...</div>
      ) : branches.length > 0 ? (
        <div className="flex flex-wrap gap-2 justify-center">
          {branches.map((branch) => (
            <button
              key={branch.id}
              onClick={() => onSelect(branch.id)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
            >
              <GitBranch className="w-4 h-4" />
              {branch.branch_name}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-text-muted">No branches found. Create a branch first.</p>
      )}
    </div>
  );
}

export default function ManagePage() {
  return (
    <Suspense
      fallback={
        <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-16 text-text">
          {/* Ambient gradients */}
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -top-40 -right-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
            <div className="absolute -bottom-40 -left-32 h-72 w-72 rounded-full bg-secondary-500/10 blur-3xl" />
          </div>

          <div className="max-w-sm w-full rounded-3xl border border-border/60 bg-surface/80 backdrop-blur-xl shadow-xl shadow-black/10 p-6 md:p-8 text-center">
            <div className="mx-auto h-12 w-12 rounded-full border-2 border-primary-500/40 border-t-primary-500 animate-spin" />
            <p className="mt-4 text-sm md:text-base text-text-muted">Loading...</p>
          </div>
        </div>
      }
    >
      <ManagePageContent />
    </Suspense>
  );
}

