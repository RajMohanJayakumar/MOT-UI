'use client';

import { useState } from 'react';
import { useAuth } from '@mot/auth';
import { useDashboardOverview, useRealtimeMetrics, useActiveOrders } from '../../hooks/useDashboard';
import {
  DollarSign,
  ShoppingBag,
  Users,
  Clock,
  TrendingUp,
  TrendingDown,
  Activity,
  ArrowRight,
  Briefcase,
  Settings,
  BarChart3,
  AlertTriangle,
  Package,
  Building2,
  ChevronDown,
  MapPin,
  Check,
  UserCheck,
  Target,
  LayoutDashboard,
} from 'lucide-react';
import { cn } from '@mot/ui';
import Link from 'next/link';
import { BusinessSetupWizard } from '../../components/BusinessSetupWizard';
import { PendingApprovalBanner } from '../../components/PendingApprovalBanner';
import { useQuery } from '@tanstack/react-query';
import { apiClient, enhancedInventoryService, enhancedBranchService, enhancedAnalyticsService } from '@mot/api-client';
import { format, subDays } from 'date-fns';

/**
 * Business Dashboard Page
 * 
 * Features:
 * - Real-time metrics (revenue, orders, customers)
 * - Active orders list
 * - Quick action tiles
 * - Responsive design for all devices
 */
export default function DashboardPage() {
  const { businessId, activeRole, user } = useAuth();
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);

  // Fetch business data for the current user
  const { data: businesses, isLoading: businessesLoading } = useQuery({
    queryKey: ['my-businesses', user?.id],
    queryFn: async () => {
      const response = await apiClient.get('/business/my');
      // Response interceptor already extracts the data field, so response is directly the array
      // If it's still wrapped (edge case), extract it
      if (Array.isArray(response)) {
        return response;
      }
      if (response?.data && Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    },
    enabled: !!user?.id && activeRole?.role_name === 'business_owner',
  });

  // Get the first business (business owners typically have one business)
  const business = businesses?.[0];

  // Check if this is a placeholder business that needs setup
  const isPlaceholderBusiness = business &&
    (business.name === 'My Business' || business.description === 'Business setup pending');

  // Fetch branches for the business
  const { data: branchesData } = useQuery({
    queryKey: ['business-branches', businessId],
    queryFn: async () => {
      try {
        if (!businessId) return { data: [], total: 0 };
        return await enhancedBranchService.getBranches(businessId, { is_active: true });
      } catch {
        return { data: [], total: 0 };
      }
    },
    enabled: !!businessId && !isPlaceholderBusiness,
    staleTime: 300000,
  });

  const branches = branchesData?.data || [];
  const selectedBranch = branches.find((b: any) => b.id === selectedBranchId) || branches[0];
  const hasBranches = branches.length > 1;

  // Fetch dashboard data (only if businessId exists and not a placeholder)
  const { data: overview, isLoading: overviewLoading } = useDashboardOverview(
    isPlaceholderBusiness ? undefined : businessId ?? undefined
  );

  const { data: realtimeMetrics } = useRealtimeMetrics(
    isPlaceholderBusiness ? undefined : businessId ?? undefined
  );

  useActiveOrders(
    isPlaceholderBusiness ? undefined : businessId ?? undefined
  );

  // Fetch low stock items
  const { data: lowStockItems = [] } = useQuery({
    queryKey: ['low-stock-items', businessId],
    queryFn: async () => {
      try {
        return await enhancedInventoryService.getLowStockItems({ business_id: businessId ?? undefined });
      } catch {
        return [];
      }
    },
    enabled: !!businessId && !isPlaceholderBusiness,
    staleTime: 60000,
  });

  // Check if user is staff (not owner)
  const isStaff = activeRole?.role_name === 'staff' || activeRole?.role_name === 'manager';

  // Fetch staff performance for current user (if staff)
  const { data: myPerformance } = useQuery({
    queryKey: ['my-performance', businessId, user?.id],
    queryFn: async () => {
      try {
        const startDate = format(subDays(new Date(), 7), 'yyyy-MM-dd');
        const endDate = format(new Date(), 'yyyy-MM-dd');
        return await enhancedAnalyticsService.getStaffPerformanceAnalytics({
          business_id: businessId!,
          staff_id: user?.id,
          start_date: startDate,
          end_date: endDate,
        });
      } catch {
        return null;
      }
    },
    enabled: !!businessId && !!user?.id && isStaff && !isPlaceholderBusiness,
    staleTime: 60000,
  });

  // Get current user's performance from the list
  const currentUserPerformance = myPerformance?.staff_performance?.find(
    (s: any) => s.staff_id === user?.id
  ) || myPerformance?.staff_performance?.[0];

  // Determine what to render
  const showSetupWizard = (!business || isPlaceholderBusiness) && !businessesLoading && activeRole?.role_name === 'business_owner';
  const showLoading = overviewLoading || businessesLoading;

  // If showing setup wizard
  if (showSetupWizard) {
    return <BusinessSetupWizard existingBusinessId={business?.id} />;
  }

  // Show loading state
  if (showLoading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-16 text-text">
        {/* Ambient gradients */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 -right-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -bottom-40 -left-32 h-72 w-72 rounded-full bg-secondary-500/10 blur-3xl" />
        </div>

        <div className="max-w-sm w-full rounded-3xl border border-border/60 bg-surface/80 backdrop-blur-xl shadow-xl shadow-black/10 p-6 md:p-8 text-center">
          <div className="mx-auto h-12 w-12 rounded-full border-2 border-primary-500/40 border-t-primary-500 animate-spin" />
          <p className="mt-4 text-sm md:text-base text-text-muted">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Metrics for display
  const metrics = [
    {
      title: "Today's Revenue",
      value: `$${(realtimeMetrics?.today_revenue || 0).toFixed(2)}`,
      change: overview?.revenue_growth || 0,
      icon: DollarSign,
      gradient: 'from-emerald-500 to-emerald-600',
    },
    {
      title: "Today's Orders",
      value: realtimeMetrics?.active_orders || 0,
      change: overview?.orders_growth || 0,
      icon: ShoppingBag,
      gradient: 'from-blue-500 to-blue-600',
    },
    {
      title: 'Total Customers',
      value: overview?.total_customers || 0,
      change: overview?.customers_growth || 0,
      icon: Users,
      gradient: 'from-purple-500 to-purple-600',
    },
    {
      title: 'Pending Orders',
      value: realtimeMetrics?.pending_orders || 0,
      icon: Clock,
      gradient: 'from-amber-500 to-amber-600',
    },
  ];

  // Quick action tiles
  const quickActions = [
    {
      title: 'Live Orders',
      description: 'Process customer orders in real-time',
      icon: ShoppingBag,
      href: '/live',
      gradient: 'from-green-500 to-green-600',
    },
    {
      title: 'Manage Services',
      description: 'Add, edit, or manage your services',
      icon: Briefcase,
      href: '/manage?tab=services',
      gradient: 'from-blue-500 to-blue-600',
    },
    {
      title: 'Analytics',
      description: 'View insights and reports',
      icon: BarChart3,
      href: '/analytics',
      gradient: 'from-cyan-500 to-cyan-600',
    },
    {
      title: 'Settings',
      description: 'Configure your business',
      icon: Settings,
      href: '/settings',
      gradient: 'from-slate-500 to-slate-600',
    },
  ];

  return (
    <div className="min-h-screen bg-background text-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 lg:space-y-8">
        {/* Pending Approval Banner */}
        {business && (
          <PendingApprovalBanner
            status={business.status}
            rejectionReason={business.rejection_reason}
          />
        )}

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-2xl bg-muted px-3 py-1 text-xs font-medium text-text-muted mb-2">
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Business overview</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Dashboard</h1>
            <p className="mt-1 text-sm lg:text-base text-text-muted">
              Real-time performance, orders, and revenue in one place.
            </p>
          </div>
          <div className="flex items-center gap-4">
            {/* Branch Selector */}
            {hasBranches && (
              <div className="relative">
                <button
                  onClick={() => setShowBranchDropdown(!showBranchDropdown)}
                  onBlur={() => setTimeout(() => setShowBranchDropdown(false), 200)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted transition-colors"
                >
                  <Building2 className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium max-w-[150px] truncate">
                    {selectedBranch?.name || 'All Branches'}
                  </span>
                  <ChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', showBranchDropdown && 'rotate-180')} />
                </button>
                {showBranchDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-background border border-border rounded-xl shadow-lg z-50 overflow-hidden">
                    <div className="py-2">
                      <button
                        onClick={() => { setSelectedBranchId(null); setShowBranchDropdown(false); }}
                        className={cn('w-full flex items-center gap-3 px-4 py-2.5 hover:bg-muted transition-colors text-left',
                          !selectedBranchId && 'bg-primary/10'
                        )}
                      >
                        <Building2 className="w-4 h-4 text-muted-foreground" />
                        <span className="flex-1 text-sm">All Branches</span>
                        {!selectedBranchId && <Check className="w-4 h-4 text-primary" />}
                      </button>
                      <div className="h-px bg-border mx-4 my-1" />
                      {branches.map((branch: any) => (
                        <button
                          key={branch.id}
                          onClick={() => { setSelectedBranchId(branch.id); setShowBranchDropdown(false); }}
                          className={cn('w-full flex items-center gap-3 px-4 py-2.5 hover:bg-muted transition-colors text-left',
                            selectedBranchId === branch.id && 'bg-primary/10'
                          )}
                        >
                          <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <span className="block text-sm font-medium truncate">{branch.branch_name}</span>
                            <span className="block text-xs text-muted-foreground truncate">{branch.city}</span>
                          </div>
                          {selectedBranchId === branch.id && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            <div className="hidden md:flex items-center gap-2 text-sm text-text-muted">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Live</span>
            </div>
          </div>
        </div>

        {/* Metrics Grid - Responsive */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {metrics.map((metric, index) => (
            <MetricCard key={index} {...metric} />
          ))}
        </div>

        {/* Staff Performance Widget - Only for staff members */}
        {isStaff && currentUserPerformance && (
          <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-surface dark:from-teal-950/30 dark:to-surface p-4 lg:p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-teal-100 dark:bg-teal-900/50">
                <UserCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-teal-800 dark:text-teal-200">My Performance</h2>
                <p className="text-sm text-teal-600 dark:text-teal-400">Last 7 days</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-surface rounded-xl p-4 border border-teal-100 dark:border-teal-800 text-center">
                <p className="text-2xl font-bold text-teal-600">{currentUserPerformance.orders_handled || 0}</p>
                <p className="text-xs text-text-muted mt-1">Orders Handled</p>
              </div>
              <div className="bg-white dark:bg-surface rounded-xl p-4 border border-teal-100 dark:border-teal-800 text-center">
                <p className="text-2xl font-bold text-blue-600">{currentUserPerformance.queue_entries_handled || 0}</p>
                <p className="text-xs text-text-muted mt-1">Queue Served</p>
              </div>
              <div className="bg-white dark:bg-surface rounded-xl p-4 border border-teal-100 dark:border-teal-800 text-center">
                <p className="text-2xl font-bold text-purple-600">{currentUserPerformance.bookings_handled || 0}</p>
                <p className="text-xs text-text-muted mt-1">Bookings</p>
              </div>
              <div className="bg-white dark:bg-surface rounded-xl p-4 border border-teal-100 dark:border-teal-800 text-center">
                <p className="text-2xl font-bold text-emerald-600">{(currentUserPerformance.avg_handling_time || 0).toFixed(0)}m</p>
                <p className="text-xs text-text-muted mt-1">Avg Time</p>
              </div>
            </div>
            {myPerformance?.on_time_completion_rate !== undefined && (
              <div className="mt-4 pt-4 border-t border-teal-100 dark:border-teal-800">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-text-muted flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    On-time Completion Rate
                  </span>
                  <span className="font-semibold text-emerald-600">{myPerformance.on_time_completion_rate.toFixed(0)}%</span>
                </div>
                <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${Math.min(myPerformance.on_time_completion_rate, 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick Actions - Responsive */}
        <div>
          <h2 className="text-lg lg:text-xl font-semibold mb-4">Quick actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action, index) => (
              <QuickActionCard key={index} {...action} />
            ))}
          </div>
        </div>

        {/* Low Stock Alerts */}
        {lowStockItems.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-800 p-4 lg:p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/50">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-amber-800 dark:text-amber-200">Low Stock Alerts</h2>
                <p className="text-sm text-amber-600 dark:text-amber-400">{lowStockItems.length} items need restocking</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {lowStockItems.slice(0, 6).map((item: any) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-surface border border-amber-200 dark:border-amber-800"
                >
                  <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/50">
                    <Package className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text truncate">{item.name}</p>
                    <p className="text-xs text-text-muted">
                      {item.quantity} {item.unit} left (min: {item.reorder_level})
                    </p>
                  </div>
                  <span className={cn(
                    'px-2 py-1 rounded-full text-xs font-medium',
                    item.quantity === 0
                      ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                  )}>
                    {item.quantity === 0 ? 'Out' : 'Low'}
                  </span>
                </div>
              ))}
            </div>
            {lowStockItems.length > 6 && (
              <Link
                href="/manage?tab=inventory"
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-300 hover:underline"
              >
                View all {lowStockItems.length} items
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// Metric Card Component
// ============================================

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: React.ElementType;
  gradient: string;
}

function MetricCard({ title, value, change, icon: Icon, gradient }: MetricCardProps) {
  const hasChange = change !== undefined;
  const isPositive = (change || 0) >= 0;

  return (
    <div className="rounded-2xl border border-border bg-surface/80 p-4 lg:p-6 shadow-sm shadow-black/5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-text-muted font-medium">{title}</p>
          <p className="mt-2 text-2xl lg:text-3xl font-semibold text-text">{value}</p>
          {hasChange && (
            <div
              className={cn(
                'mt-2 flex items-center gap-1 text-sm',
                isPositive ? 'text-emerald-500' : 'text-red-500'
              )}
            >
              {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{Math.abs(change!).toFixed(1)}%</span>
            </div>
          )}
        </div>
        <div className={cn('p-3 rounded-xl bg-gradient-to-br', gradient)}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

// ============================================
// Quick Action Card Component
// ============================================

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: React.ElementType;
  href: string;
  gradient: string;
}

function QuickActionCard({ title, description, icon: Icon, href, gradient }: QuickActionCardProps) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-border bg-surface/80 p-4 lg:p-6 shadow-sm shadow-black/5 hover:shadow-md transition-all hover:border-primary-400"
    >
      <div className="flex items-start gap-4">
        <div className={cn('p-3 rounded-xl bg-gradient-to-br shrink-0', gradient)}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base lg:text-lg font-semibold text-text group-hover:text-primary-500 transition-colors">
            {title}
          </h3>
          <p className="mt-1 text-sm text-text-muted line-clamp-2">{description}</p>
        </div>
        <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-primary-500 group-hover:translate-x-1 transition-all shrink-0" />
      </div>
    </Link>
  );
}

