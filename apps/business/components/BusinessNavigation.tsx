'use client';

import React, { useCallback, useState, useRef, useEffect, createContext, useContext, memo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Radio,
  BarChart3,
  Settings,
  MapPin,
  ChevronDown,
  GitBranch,
  Check,
  Loader2,
  AlertTriangle,
  UserX,
} from 'lucide-react';
import { cn, UserProfile, CompactThemeToggle } from '@mot/ui';
import { NotificationBell, NotificationCenter } from '@mot/notifications';
import { LanguageSwitcher } from '@mot/i18n';
import { BusinessContextTree } from './BusinessContextTree';
import { usePermissions } from '../hooks/usePermissions';
import { useBusinessBranches } from '../hooks/useBusiness';

// ============================================================================
// NAVIGATION LOADING CONTEXT
// ============================================================================

interface NavigationLoadingContextValue {
  isNavigating: boolean;
  navigatingTo: string | null;
  startNavigation: (_href: string) => void;
  endNavigation: () => void;
}

const NavigationLoadingContext = createContext<NavigationLoadingContextValue>({
  isNavigating: false,
  navigatingTo: null,
  startNavigation: () => {},
  endNavigation: () => {},
});

export const useNavigationLoading = () => useContext(NavigationLoadingContext);

/**
 * NavigationLoadingBar - Top loading bar that shows during navigation
 */
const NavigationLoadingBar = memo(function NavigationLoadingBar({ isNavigating }: { isNavigating: boolean }) {
  if (!isNavigating) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] h-1 bg-primary/20">
      <div className="h-full bg-primary animate-[loading-bar_1s_ease-in-out_infinite]" />
      <style jsx>{`
        @keyframes loading-bar {
          0% { width: 0%; margin-left: 0%; }
          50% { width: 30%; margin-left: 35%; }
          100% { width: 0%; margin-left: 100%; }
        }
      `}</style>
    </div>
  );
});

/**
 * NavLink - Navigation link with immediate loading feedback
 */
const NavLink = memo(function NavLink({
  href,
  children,
  className,
  activeClassName,
  inactiveClassName,
  isActive,
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  activeClassName?: string;
  inactiveClassName?: string;
  isActive?: boolean;
  onClick?: () => void;
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const pathname = usePathname();

  // Reset loading state when pathname changes (navigation complete)
  useEffect(() => {
    setIsLoading(false);
  }, [pathname]);

  const handleClick = (e: React.MouseEvent) => {
    // Don't show loading if already on this page
    if (isActive) {
      return;
    }
    e.preventDefault();
    setIsLoading(true);
    onClick?.();
    router.push(href);
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      className={cn(
        className,
        isActive ? activeClassName : inactiveClassName,
        isLoading && 'opacity-70'
      )}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          {children}
        </>
      ) : (
        children
      )}
    </a>
  );
});

/**
 * MobileNavLink - Mobile navigation link with immediate loading feedback
 */
const MobileNavLink = memo(function MobileNavLink({
  href,
  icon: Icon,
  label,
  isActive,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  isActive?: boolean;
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const pathname = usePathname();

  // Reset loading state when pathname changes (navigation complete)
  useEffect(() => {
    setIsLoading(false);
  }, [pathname]);

  const handleClick = (e: React.MouseEvent) => {
    // Don't show loading if already on this page
    if (isActive) {
      return;
    }
    e.preventDefault();
    setIsLoading(true);
    router.push(href);
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      className={cn(
        'flex flex-col items-center justify-center gap-1 py-2 rounded-lg transition-colors',
        'min-h-touch touch-target',
        isActive
          ? 'text-primary'
          : 'text-text-muted active:bg-muted'
      )}
    >
      {isLoading ? (
        <Loader2 className="w-6 h-6 animate-spin" />
      ) : (
        <Icon className={cn('w-6 h-6', isActive && 'fill-primary-100')} />
      )}
      <span className="text-xs font-medium">{label}</span>
    </a>
  );
});

/**
 * BusinessNavigation - Mobile-first navigation for business app
 *
 * Navigation Structure (WORK vs MANAGE):
 * - WORK: Today/Queue (Live), Orders, Analytics - day-to-day operations
 * - MANAGE: Settings, Branches, Items, Staff - configuration
 *
 * Mobile: Bottom navigation bar (iOS/Android style)
 * Tablet/Desktop: Top navigation bar with business/branch selector
 *
 * Features:
 * - Touch-friendly (44px minimum touch targets)
 * - Active state indicators
 * - Business/Branch selector
 * - User profile dropdown
 * - Notifications badge
 * - Responsive layout
 * - Permission-based nav item visibility
 * - Immediate loading feedback on navigation
 */
export function BusinessNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);

  // Reset navigation state when pathname changes
  useEffect(() => {
    setIsNavigating(false);
  }, [pathname]);
  const queryClient = useQueryClient();
  const {
    user,
    logout,
    activeRole,
    businessContexts,
    branchContexts,
    communityContexts,
    activeBusinessId,
    activeBranchId,
    setActiveBusinessId,
    setActiveBranchId,
    isImpersonating,
    impersonationInfo,
    stopImpersonation,
  } = useAuth();
  const [isStoppingImpersonation, setIsStoppingImpersonation] = useState(false);

  // Get permission checks
  const { canManageBusiness, canManageBranch } = usePermissions();

  // Handle business change - update store and invalidate queries
  const handleBusinessChange = useCallback((businessId: number) => {
    setActiveBusinessId(businessId);
    // Invalidate all business-related queries to refetch data for new business
    queryClient.invalidateQueries({ queryKey: ['business'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['services'] });
    queryClient.invalidateQueries({ queryKey: ['items'] });
    queryClient.invalidateQueries({ queryKey: ['staff'] });
    queryClient.invalidateQueries({ queryKey: ['branches'] });
    queryClient.invalidateQueries({ queryKey: ['inventory'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
  }, [setActiveBusinessId, queryClient]);

  // Handle branch change - update store and invalidate queries
  const handleBranchChange = useCallback((branchId: number) => {
    setActiveBranchId(branchId);
    // Invalidate branch-specific queries
    queryClient.invalidateQueries({ queryKey: ['branch'] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
  }, [setActiveBranchId, queryClient]);

  // Handle stop impersonation
  const handleStopImpersonation = async () => {
    try {
      setIsStoppingImpersonation(true);
      await stopImpersonation();
      // stopImpersonation handles redirect
    } catch (error) {
      console.error('Failed to stop impersonation:', error);
      setIsStoppingImpersonation(false);
    }
  };

  // Don't show navigation on no-access page
  // IMPORTANT: This check must be AFTER all hooks are called to follow React's rules of hooks
  if (pathname === '/no-access') {
    return null;
  }

  // Hide navigation on auth pages
  const publicRoutes = ['/auth/login', '/auth/register', '/auth/forgot-password'];
  const isPublicRoute = publicRoutes.some(route => pathname?.startsWith(route));

  // Check if user is a business owner (legacy role or new ownership) or has no business yet
  const showBusinessSelector = activeRole?.role_name === 'business_owner' ||
    (businessContexts && businessContexts.length > 0) ||
    (!businessContexts || businessContexts.length === 0);

  // Check if user is a community owner (for future use)
  // eslint-disable-next-line no-unused-vars
  const _hasCommunityOwnership = communityContexts && communityContexts.length > 0;

  // Handle role switch - open customer app in new tab
  const handleSwitchToCustomer = () => {
    window.open('http://localhost:3001/discover', '_blank');
  };

  // Check if we're on the manage page - hide outer selectors there
  const isManagePage = pathname?.startsWith('/manage');

  // WORK section - day-to-day operations (visible to all with business access)
  const workItems = [
    { href: '/live', label: 'Live', icon: Radio },
    { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  ];

  // MANAGE section - single link to manage page (which has its own internal navigation)
  const showManageLink = canManageBusiness || canManageBranch;

  // Mobile nav items - simplified for bottom bar
  const mobileNavItems = [
    { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
    { href: '/live', label: 'Live', icon: Radio },
    { href: '/analytics', label: 'Analytics', icon: BarChart3 },
    { href: '/manage', label: 'Manage', icon: Settings },
  ];

  const isActive = (href: string) => {
    if (href.includes('?')) {
      // For URLs with query params, check exact match or base path
      const basePath = href.split('?')[0];
      return pathname === basePath || pathname?.startsWith(basePath + '/');
    }
    return pathname?.startsWith(href);
  };

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  const handleProfileClick = () => {
    router.push('/profile');
  };

  const handleSettingsClick = () => {
    router.push('/settings');
  };

  // Don't render navigation on public routes
  if (isPublicRoute) {
    return null;
  }

  // Get active business name from contexts
  const activeBusinessName = businessContexts?.find(b => b.business_id === activeBusinessId)?.business_name
    || activeRole?.business_name
    || 'Select Business';

  return (
    <>
      {/* Impersonation Banner - Fixed at top */}
      {isImpersonating && impersonationInfo && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-amber-500 text-amber-950 px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <AlertTriangle className="w-4 h-4" />
              <span>
                Admin viewing as: <strong>{user?.name || user?.email}</strong>
                {impersonationInfo.target_context && (
                  <span className="ml-1 opacity-75">({impersonationInfo.target_context})</span>
                )}
              </span>
            </div>
            <button
              onClick={handleStopImpersonation}
              disabled={isStoppingImpersonation}
              className="flex items-center gap-1 px-3 py-1 bg-amber-700 hover:bg-amber-800 text-white text-sm font-medium rounded-md transition-colors disabled:opacity-50"
            >
              <UserX className="w-4 h-4" />
              {isStoppingImpersonation ? 'Stopping...' : 'Return to Admin'}
            </button>
          </div>
        </div>
      )}

      {/* Global Navigation Loading Bar */}
      <NavigationLoadingBar isNavigating={isNavigating} />

      {/* Desktop/Tablet Navigation - Top Bar */}
      <nav className={cn(
        "hidden md:block bg-surface border-b border-border sticky z-40",
        isImpersonating ? "top-[40px]" : "top-0"
      )}>
        <div className="px-4 lg:px-6">
          <div className="flex items-center h-14 gap-6">
            {/* Logo - Compact */}
            <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
              <img src="/logo.png" alt="MOT Logo" className="h-8 w-auto" />
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-bold text-text">Make</span>
                <span className="text-sm font-bold text-text">On Time</span>
              </div>
            </Link>

            {/* Business Context - Hidden on manage page (manage page has its own selectors) */}
            {showBusinessSelector && !isManagePage && (
              <BusinessContextTree
                businessContexts={businessContexts || []}
                branchContexts={branchContexts || []}
                communityContexts={communityContexts || []}
                activeBusinessId={activeBusinessId}
                activeBranchId={activeBranchId}
                activeBusinessName={activeBusinessName}
                onBusinessChange={handleBusinessChange}
                onBranchChange={handleBranchChange}
                onSwitchToCustomer={handleSwitchToCustomer}
                hasCustomerRole={true}
              />
            )}

            {/* Branch Selector - Hidden on manage page (manage page has its own selectors) */}
            {activeBusinessId && !isManagePage && (
              <BranchSelector
                businessId={activeBusinessId}
                activeBranchId={activeBranchId}
                onBranchChange={handleBranchChange}
              />
            )}

            {/* Spacer */}
            <div className="flex-1" />

            {/* Navigation Sections */}
            <div className="flex items-center gap-1">
              {/* WORK Section */}
              {workItems.map((item) => (
                <NavLink
                  key={item.href}
                  href={item.href}
                  isActive={isActive(item.href)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors"
                  activeClassName="bg-primary/10 text-primary font-medium"
                  inactiveClassName="text-text-muted hover:bg-muted hover:text-text"
                  onClick={() => setIsNavigating(true)}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}

              {/* Divider */}
              {showManageLink && (
                <div className="h-5 w-px bg-border mx-2" />
              )}

              {/* MANAGE Section - Single link to manage page */}
              {showManageLink && (
                <NavLink
                  href="/manage"
                  isActive={isManagePage}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors"
                  activeClassName="bg-primary/10 text-primary font-medium"
                  inactiveClassName="text-text-muted hover:bg-muted hover:text-text"
                  onClick={() => setIsNavigating(true)}
                >
                  <Settings className="w-4 h-4" />
                  <span>Manage</span>
                </NavLink>
              )}
            </div>

            {/* Right Side - Language, Theme, Notifications, User */}
            <div className="flex items-center gap-2 shrink-0">
              <LanguageSwitcher variant="compact" />
              <CompactThemeToggle />
              <NotificationBell className="text-text-muted hover:text-text" />
              <UserProfile
                user={user}
                onLogout={handleLogout}
                onProfileClick={handleProfileClick}
                onSettingsClick={handleSettingsClick}
              />
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation - Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-border z-50 safe-bottom">
        <div className="grid grid-cols-4 gap-1 px-2 py-2">
          {mobileNavItems.map((item) => (
            <MobileNavLink
              key={item.href}
              href={item.href}
              icon={item.icon}
              label={item.label}
              isActive={isActive(item.href)}
            />
          ))}
        </div>
      </nav>

      {/* Mobile Top Bar - Logo, Business Selector, and Menu */}
      <div className="md:hidden bg-surface/95 border-b border-border sticky top-0 z-40 safe-top backdrop-blur">
        <div className="flex items-center justify-between h-14 px-4">
          <Link href="/dashboard" className="flex items-center gap-2">
            <img src="/logo.png" alt="MOT Logo" className="h-8 w-auto" />
            <span className="text-lg font-bold text-text">MOT</span>
            <span className="ml-1 px-1.5 py-0.5 bg-primary-100 text-primary-700 text-[10px] font-medium rounded">
              Business
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <CompactThemeToggle />

            {/* Business/Community Context Switcher - Mobile (hidden on manage page) */}
            {showBusinessSelector && !isManagePage && (
              <BusinessContextTree
                businessContexts={businessContexts || []}
                branchContexts={branchContexts || []}
                communityContexts={communityContexts || []}
                activeBusinessId={activeBusinessId}
                activeBranchId={activeBranchId}
                activeBusinessName={activeRole?.business_name ?? undefined}
                onBusinessChange={handleBusinessChange}
                onBranchChange={handleBranchChange}
                onSwitchToCustomer={handleSwitchToCustomer}
                hasCustomerRole={true}
              />
            )}

            {/* Notifications */}
            <NotificationBell className="text-text-muted" />
          </div>
        </div>
      </div>

      {/* Notification Center Modal */}
      <NotificationCenter />

      {/* Spacer for mobile bottom nav */}
      <div className="md:hidden h-20"></div>
    </>
  );
}

/**
 * BranchSelector - Dropdown for quick branch switching
 * Shows "All Branches" option plus individual branches for the current business
 */
const BranchSelector = memo(function BranchSelector({
  businessId,
  activeBranchId,
  onBranchChange,
}: {
  businessId: number;
  activeBranchId: number | null;
  onBranchChange: (_branchId: number) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch branches for the active business
  const { data: branchesData, isLoading } = useBusinessBranches(businessId, {
    enabled: !!businessId,
  });

  // Extract branches array from API response (handles { data: Branch[] } structure)
  type BranchData = { id: number; branch_name: string; is_main_branch?: boolean };
  const branches: BranchData[] = Array.isArray(branchesData)
    ? branchesData
    : (branchesData as unknown as { data?: BranchData[] })?.data || [];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get active branch name
  const activeBranch = branches.find((b) => b.id === activeBranchId);
  const displayName = activeBranch?.branch_name || 'All Branches';

  // Handle "All Branches" selection - clear active branch
  const handleAllBranches = () => {
    // Setting to 0 or null clears the branch filter
    onBranchChange(0);
    setIsOpen(false);
  };

  const handleBranchSelect = (branchId: number) => {
    onBranchChange(branchId);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'flex items-center gap-2 px-3 py-2 text-sm text-text bg-surface hover:bg-muted rounded-lg border border-border transition-all',
          'min-h-[44px]',
          isOpen && 'ring-2 ring-blue-500/30 border-blue-500/50'
        )}
        data-testid="branch-selector"
      >
        <GitBranch className="w-4 h-4 text-blue-500" />
        <span className="font-medium max-w-[140px] truncate">{displayName}</span>
        <ChevronDown className={cn('w-4 h-4 text-text-muted transition-transform', isOpen && 'rotate-180')} />
      </button>

      {isOpen && (
        <div
          className="absolute left-0 mt-2 w-64 bg-surface rounded-xl shadow-xl border border-border overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200"
          data-testid="branch-selector-dropdown"
        >
          <div className="px-3 py-2 bg-muted/50 border-b border-border">
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Select Branch</p>
          </div>

          <div className="max-h-64 overflow-y-auto py-1">
            {/* All Branches Option */}
            <button
              onClick={handleAllBranches}
              className={cn(
                'w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors',
                !activeBranchId ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' : 'hover:bg-muted'
              )}
            >
              <MapPin className="w-4 h-4 text-text-muted" />
              <span className="flex-1">All Branches</span>
              {!activeBranchId && <Check className="w-4 h-4 text-blue-600" />}
            </button>

            {/* Divider */}
            {branches && branches.length > 0 && (
              <div className="h-px bg-border mx-2 my-1" />
            )}

            {/* Branch List */}
            {isLoading ? (
              <div className="px-3 py-4 text-center text-sm text-text-muted">Loading branches...</div>
            ) : branches && branches.length > 0 ? (
              branches.map((branch) => {
                const isActive = activeBranchId === branch.id;
                return (
                  <button
                    key={branch.id}
                    onClick={() => handleBranchSelect(branch.id)}
                    className={cn(
                      'w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors',
                      isActive ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' : 'hover:bg-muted'
                    )}
                  >
                    <GitBranch className={cn('w-4 h-4', isActive ? 'text-blue-600' : 'text-text-muted')} />
                    <span className="flex-1 truncate">{branch.branch_name}</span>
                    {branch.is_main_branch && (
                      <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded font-medium">
                        Main
                      </span>
                    )}
                    {isActive && <Check className="w-4 h-4 text-blue-600" />}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-4 text-center text-sm text-text-muted">No branches yet</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
