'use client';

import { useState, useEffect, memo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { usePendingBusinesses } from '@mot/api-client';
import {
  LayoutDashboard,
  Building2,
  Users,
  FolderTree,
  BarChart3,
  FileText,
  ChevronDown,
  Menu,
  X,
  Headphones,
  LogOut,
  CreditCard,
  Gift,
  Receipt,
  AlertTriangle,
  UserX,
  Loader2,
} from 'lucide-react';
import { cn, UserProfile, CompactThemeToggle } from '@mot/ui';
import { NotificationBell, NotificationCenter } from '@mot/notifications';

// ============================================================================
// NAVIGATION LOADING BAR
// ============================================================================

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
 * AdminNavigation Component
 * 
 * Responsive navigation for admin app:
 * - Desktop: Sidebar navigation
 * - Mobile: Collapsible sidebar with overlay
 * 
 * Features:
 * - Active route highlighting
 * - Nested navigation items
 * - User profile dropdown
 * - Notifications
 * - Super admin badge
 */

interface NavItem {
  name: string;
  href?: string;
  icon: any;
  subItems?: { name: string; href: string; badge?: number }[];
  superAdminOnly?: boolean;
  badge?: number;
}

export function AdminNavigation() {
  const router = useRouter();
  const pathname = usePathname();

  // Fetch pending businesses count
  const { data: pendingData } = usePendingBusinesses({ page: 1, page_size: 1 });
  const pendingCount = pendingData?.total || 0;

  // Navigation items with dynamic pending count
  const navigation: NavItem[] = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      name: 'Businesses',
      icon: Building2,
      badge: pendingCount,
      subItems: [
        { name: 'All Businesses', href: '/businesses' },
        { name: 'Pending Approval', href: '/businesses?filter=pending', badge: pendingCount },
      ],
    },
    {
      name: 'Users',
      icon: Users,
      subItems: [
        { name: 'All Users', href: '/users' },
        { name: 'Active Users', href: '/users?filter=active' },
        { name: 'Inactive Users', href: '/users?filter=inactive' },
      ],
    },
    {
      name: 'Categories',
      href: '/categories',
      icon: FolderTree,
    },
    {
      name: 'Analytics',
      icon: BarChart3,
      subItems: [
        { name: 'Overview', href: '/analytics' },
        { name: 'Revenue', href: '/analytics/revenue' },
        { name: 'User Growth', href: '/analytics/users' },
      ],
    },
    {
      name: 'Subscriptions',
      icon: CreditCard,
      subItems: [
        { name: 'Plans', href: '/subscriptions/plans' },
        { name: 'Subscribers', href: '/subscriptions/subscribers' },
        { name: 'Invoices', href: '/subscriptions/invoices' },
      ],
    },
    {
      name: 'Referrals',
      icon: Gift,
      subItems: [
        { name: 'Codes', href: '/referrals/codes' },
        { name: 'Rewards', href: '/referrals/rewards' },
      ],
    },
    {
      name: 'Billing',
      icon: Receipt,
      subItems: [
        { name: 'Payment Gateway', href: '/billing/gateway' },
        { name: 'Tax Config', href: '/billing/tax' },
      ],
    },
    {
      name: 'Audit Logs',
      href: '/audit-logs',
      icon: FileText,
    },
    {
      name: 'Support',
      href: '/support',
      icon: Headphones,
    },
  ];
  const { user, activeRole, logout, isImpersonating, impersonationInfo, stopImpersonation } = useAuth();
  const [isStoppingImpersonation, setIsStoppingImpersonation] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);

  const isSuperAdmin = activeRole?.role_name === 'super_admin';

  // Reset navigation loading state when pathname changes
  useEffect(() => {
    setNavigatingTo(null);
  }, [pathname]);

  const toggleExpanded = (itemName: string) => {
    setExpandedItems((prev) =>
      prev.includes(itemName) ? prev.filter((i) => i !== itemName) : [...prev, itemName]
    );
  };

  const handleNavigation = (href: string) => {
    // Don't navigate if already on this page
    if (pathname === href) return;

    setNavigatingTo(href);
    setMobileMenuOpen(false);
    router.push(href);
  };

  const handleLogout = () => {
    logout();
    router.push('/auth/login');
  };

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

  const handleProfileClick = () => {
    router.push('/profile');
  };

  const handleSettingsClick = () => {
    router.push('/settings');
  };

  const isActive = (href?: string, subItems?: { href: string }[]) => {
    if (href) return pathname === href;
    if (subItems) return subItems.some((item) => pathname === item.href);
    return false;
  };

  return (
    <>
      {/* Navigation Loading Bar */}
      <NavigationLoadingBar isNavigating={navigatingTo !== null} />

      {/* Impersonation Banner - Fixed at top */}
      {isImpersonating && impersonationInfo && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-amber-500 text-amber-950 px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <AlertTriangle className="w-4 h-4" />
              <span>
                Impersonating: <strong>{user?.name || user?.email}</strong>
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
              {isStoppingImpersonation ? 'Stopping...' : 'Stop Impersonation'}
            </button>
          </div>
        </div>
      )}

      {/* Mobile Menu Button */}
      <div className={cn(
        "lg:hidden fixed left-0 right-0 z-40 bg-surface/95 border-b border-border px-4 py-3 flex items-center justify-between backdrop-blur",
        isImpersonating ? "top-[40px]" : "top-0"
      )}>
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="MOT Logo" className="h-6 w-auto" />
          <span className="font-bold text-lg">Admin</span>
        </div>
        <div className="flex items-center gap-2">
          <CompactThemeToggle />
          <NotificationBell className="text-text-muted" />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg hover:bg-muted"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40 mt-[57px]"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 bottom-0 w-64 bg-surface border-r border-border z-50 transition-transform duration-300',
          'lg:translate-x-0',
          mobileMenuOpen ? 'translate-x-0 mt-[57px]' : '-translate-x-full'
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo - Desktop only */}
          <div className="hidden lg:flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="MOT Logo" className="h-8 w-auto" />
              <div>
                <h1 className="font-bold text-xl">Admin Panel</h1>
                {isSuperAdmin && (
                  <span className="text-xs text-amber-600 font-medium">Super Admin</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CompactThemeToggle />
              <NotificationBell className="text-text-muted hover:text-text" />
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {navigation.map((item) => {
              if (item.superAdminOnly && !isSuperAdmin) return null;

              const active = isActive(item.href, item.subItems);
              const expanded = expandedItems.includes(item.name);
              const isLoadingThis = Boolean(item.href && navigatingTo === item.href);

              return (
                <div key={item.name}>
                  <button
                    onClick={() => {
                      if (item.href) {
                        handleNavigation(item.href);
                      } else if (item.subItems) {
                        toggleExpanded(item.name);
                      }
                    }}
                    disabled={isLoadingThis}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors',
                      active
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-text-muted hover:bg-muted hover:text-text',
                      isLoadingThis && 'opacity-70'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {isLoadingThis ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <item.icon className="w-5 h-5" />
                      )}
                      <span>{item.name}</span>
                      {item.badge && item.badge > 0 && (
                        <span className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] text-center">
                          {item.badge > 99 ? '99+' : item.badge}
                        </span>
                      )}
                    </div>
                    {item.subItems && (
                      <ChevronDown
                        className={cn(
                          'w-4 h-4 transition-transform',
                          expanded && 'rotate-180'
                        )}
                      />
                    )}
                  </button>

                  {/* Sub Items */}
                  {item.subItems && expanded && (
                    <div className="ml-8 mt-1 space-y-1">
                      {item.subItems.map((subItem) => {
                        const isLoadingSubItem = navigatingTo === subItem.href;
                        return (
                        <button
                          key={subItem.href}
                          onClick={() => handleNavigation(subItem.href)}
                          disabled={isLoadingSubItem}
                          className={cn(
                            'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between',
                            pathname === subItem.href
                              ? 'bg-primary/10 text-primary font-medium'
                              : 'text-text-muted hover:bg-muted',
                            isLoadingSubItem && 'opacity-70'
                          )}
                        >
                          <span className="flex items-center gap-2">
                            {isLoadingSubItem && <Loader2 className="w-4 h-4 animate-spin" />}
                            {subItem.name}
                          </span>
                          {subItem.badge && subItem.badge > 0 && (
                            <span className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] text-center">
                              {subItem.badge > 99 ? '99+' : subItem.badge}
                            </span>
                          )}
                        </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* User Profile & Logout */}
          <div className="border-t border-border p-3 space-y-2">
            <UserProfile
              user={user}
              onLogout={handleLogout}
              onProfileClick={handleProfileClick}
              onSettingsClick={handleSettingsClick}
              className="w-full"
            />
            {/* Prominent Logout Button for visibility */}
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors border border-red-200"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Notification Center Modal */}
      <NotificationCenter />
    </>
  );
}

