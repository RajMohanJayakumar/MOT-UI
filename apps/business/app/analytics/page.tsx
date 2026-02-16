'use client';

import { useState, useMemo } from 'react';
import { useAuth } from '@mot/auth';
import { usePermissions, PERMISSIONS } from '../../hooks/usePermissions';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, useRouter } from 'next/navigation';
import { enhancedAnalyticsService, enhancedBusinessInsightsService, enhancedBranchService, type BranchInfo } from '@mot/api-client';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  Users,
  Star,
  Clock,
  Zap,
  AlertCircle,
  Target,
  Activity,
  BarChart3,
  UserX,
  Timer,
  Layers,
  UserCheck,
  CalendarClock,
  RefreshCw,
  Menu,
  X,
  LayoutDashboard,
  Wallet,
  UserCircle,
  Settings2,
  FileText,
  Building2,
  MapPin,
  Download,
  FileSpreadsheet,
  History,
} from 'lucide-react';
import { useReportTemplates, useGenerateReport, useReportHistory } from '../../hooks/useReports';
import type { ReportTemplate, ReportFormat } from '@mot/api-client';
import { format, subDays, startOfDay, endOfDay, subMonths, subYears, addDays } from 'date-fns';
import { cn } from '@mot/ui';

// Navigation modes for analytics
const ANALYTICS_MODES = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    description: 'Key metrics at a glance',
    sections: [
      { id: 'summary', label: 'Summary', icon: BarChart3 },
      { id: 'insights', label: 'Quick Insights', icon: Zap },
      { id: 'today', label: "Today's Snapshot", icon: Clock },
    ],
  },
  {
    id: 'revenue',
    label: 'Revenue',
    icon: Wallet,
    description: 'Revenue and financial metrics',
    sections: [
      { id: 'daily', label: 'Daily Revenue', icon: DollarSign },
      { id: 'forecast', label: 'Forecast', icon: TrendingUp },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    icon: UserCircle,
    description: 'Customer analytics',
    sections: [
      { id: 'breakdown', label: 'Breakdown', icon: Users },
      { id: 'top', label: 'Top Customers', icon: Star },
    ],
  },
  {
    id: 'operations',
    label: 'Operations',
    icon: Settings2,
    description: 'Operational performance',
    sections: [
      { id: 'metrics', label: 'Metrics', icon: Activity },
      { id: 'queue', label: 'Queue', icon: Timer },
      { id: 'funnel', label: 'Order Funnel', icon: Layers },
      { id: 'staff', label: 'Staff', icon: UserCheck },
      { id: 'peak', label: 'Peak Times', icon: CalendarClock },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: FileText,
    description: 'Generate and download reports',
    sections: [
      { id: 'business-report', label: 'Business Report', icon: Building2 },
      { id: 'branch-report', label: 'Branch Report', icon: MapPin },
      { id: 'report-history', label: 'Report History', icon: History },
    ],
  },
];

// Period options for date range selector
type PeriodOption = 'today' | '7d' | '30d' | '90d' | '12m' | 'all';

const PERIOD_OPTIONS: { value: PeriodOption; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: '12m', label: '12 Months' },
  { value: 'all', label: 'All Time' },
];

/**
 * Business Analytics Page
 *
 * 2-Level Navigation Layout matching manage page:
 * - Level 1: Horizontal mode switcher
 * - Level 2: Vertical sidebar for sections
 */
export default function AnalyticsPage() {
  const { businessId } = useAuth();
  const { can, isOwner } = usePermissions();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Navigation state
  const currentMode = searchParams?.get('mode') || 'overview';
  const currentSection = searchParams?.get('section') || 'summary';
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Get current mode config
  const currentModeConfig = ANALYTICS_MODES.find(m => m.id === currentMode) || ANALYTICS_MODES[0];

  // Handle mode change
  const handleModeChange = (modeId: string) => {
    const mode = ANALYTICS_MODES.find(m => m.id === modeId);
    const firstSection = mode?.sections[0]?.id || 'summary';
    const params = new URLSearchParams();
    params.set('mode', modeId);
    params.set('section', firstSection);
    router.push(`/analytics?${params.toString()}`);
    setIsMobileSidebarOpen(false);
  };

  // Handle section change
  const handleSectionChange = (sectionId: string) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.set('section', sectionId);
    router.push(`/analytics?${params.toString()}`);
    setIsMobileSidebarOpen(false);
  };

  // Period selection state
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodOption>('30d');

  // Calculate date range based on selected period
  // Note: Backend expects start_date and end_date params, but some endpoints use from_date/to_date
  const dateRange = useMemo(() => {
    const now = new Date();
    const end_date = format(endOfDay(now), 'yyyy-MM-dd');

    switch (selectedPeriod) {
      case 'today':
        return { from_date: format(startOfDay(now), 'yyyy-MM-dd'), to_date: end_date, start_date: format(startOfDay(now), 'yyyy-MM-dd'), end_date };
      case '7d':
        return { from_date: format(subDays(now, 7), 'yyyy-MM-dd'), to_date: end_date, start_date: format(subDays(now, 7), 'yyyy-MM-dd'), end_date };
      case '30d':
        return { from_date: format(subDays(now, 30), 'yyyy-MM-dd'), to_date: end_date, start_date: format(subDays(now, 30), 'yyyy-MM-dd'), end_date };
      case '90d':
        return { from_date: format(subDays(now, 90), 'yyyy-MM-dd'), to_date: end_date, start_date: format(subDays(now, 90), 'yyyy-MM-dd'), end_date };
      case '12m':
        return { from_date: format(subMonths(now, 12), 'yyyy-MM-dd'), to_date: end_date, start_date: format(subMonths(now, 12), 'yyyy-MM-dd'), end_date };
      case 'all':
        return { from_date: format(subYears(now, 10), 'yyyy-MM-dd'), to_date: end_date, start_date: format(subYears(now, 10), 'yyyy-MM-dd'), end_date };
      default:
        return { from_date: format(subDays(now, 30), 'yyyy-MM-dd'), to_date: end_date, start_date: format(subDays(now, 30), 'yyyy-MM-dd'), end_date };
    }
  }, [selectedPeriod]);

  // Get period label for display
  const periodLabel = PERIOD_OPTIONS.find(p => p.value === selectedPeriod)?.label || '30 Days';

  // Permission check
  const canViewAnalytics = isOwner || can(PERMISSIONS.ANALYTICS_VIEW);

  // Real-time refresh interval (30s for today, 60s for other periods)
  const refreshInterval = selectedPeriod === 'today' ? 30000 : 60000;

  // Fetch analytics data with real-time refresh
  const { data: dashboardStats, isLoading: loadingDashboard, refetch: refetchDashboard, isFetching: fetchingDashboard } = useQuery({
    queryKey: ['business-analytics-dashboard', businessId, dateRange],
    queryFn: async () => {
      console.log('[Analytics] Fetching dashboard stats for business:', businessId, 'dateRange:', dateRange);
      try {
        const result = await enhancedAnalyticsService.getDashboardStats({
          business_id: businessId!,
          ...dateRange,
        });
        console.log('[Analytics] Dashboard stats result:', result);
        return result;
      } catch (error) {
        console.error('[Analytics] Dashboard stats error:', error);
        return null;
      }
    },
    enabled: !!businessId && canViewAnalytics,
    refetchInterval: refreshInterval,
    staleTime: 15000,
  });

  const { data: revenueAnalytics, isLoading: loadingRevenue } = useQuery({
    queryKey: ['business-analytics-revenue', businessId, dateRange],
    queryFn: async () => {
      try {
        return await enhancedAnalyticsService.getRevenueAnalytics({
          business_id: businessId!,
          ...dateRange,
        });
      } catch {
        return null;
      }
    },
    enabled: !!businessId && canViewAnalytics,
    refetchInterval: refreshInterval,
    staleTime: 30000,
  });

  const { data: customerAnalytics, isLoading: loadingCustomers } = useQuery({
    queryKey: ['business-analytics-customers', businessId, dateRange],
    queryFn: async () => {
      try {
        return await enhancedAnalyticsService.getCustomerAnalytics({
          business_id: businessId!,
          ...dateRange,
        });
      } catch {
        return null;
      }
    },
    enabled: !!businessId && canViewAnalytics,
    staleTime: 60000,
  });

  // Fetch predictive analytics
  const { data: predictiveData } = useQuery({
    queryKey: ['business-predictive', businessId],
    queryFn: async () => {
      try {
        return await enhancedBusinessInsightsService.getPredictiveAnalytics({
          business_id: businessId!,
          forecast_days: 7,
        });
      } catch {
        return null;
      }
    },
    enabled: !!businessId && canViewAnalytics,
    staleTime: 300000, // 5 minutes for forecasts
  });

  // Fetch operational metrics
  const { data: operationalData } = useQuery({
    queryKey: ['business-operations', businessId, dateRange],
    queryFn: async () => {
      try {
        return await enhancedBusinessInsightsService.getOperationalMetrics({
          business_id: businessId!,
          ...dateRange,
        });
      } catch {
        return null;
      }
    },
    enabled: !!businessId && canViewAnalytics,
    staleTime: 60000,
  });

  // Fetch queue analytics with real-time refresh
  const { data: queueAnalytics } = useQuery({
    queryKey: ['business-queue-analytics', businessId, dateRange],
    queryFn: async () => {
      try {
        return await enhancedAnalyticsService.getEnhancedQueueAnalytics({
          business_id: businessId!,
          start_date: dateRange.from_date,
          end_date: dateRange.to_date,
        });
      } catch {
        return null;
      }
    },
    enabled: !!businessId && canViewAnalytics,
    refetchInterval: selectedPeriod === 'today' ? 15000 : 60000, // More frequent for today
    staleTime: 10000,
  });

  // Fetch staff performance
  const { data: staffPerformance } = useQuery({
    queryKey: ['business-staff-performance', businessId, dateRange],
    queryFn: async () => {
      try {
        return await enhancedAnalyticsService.getStaffPerformanceAnalytics({
          business_id: businessId!,
          start_date: dateRange.from_date,
          end_date: dateRange.to_date,
        });
      } catch {
        return null;
      }
    },
    enabled: !!businessId && canViewAnalytics,
    staleTime: 60000,
  });

  // Fetch peak hours analysis
  const { data: peakHoursData } = useQuery({
    queryKey: ['business-peak-hours', businessId, dateRange],
    queryFn: async () => {
      try {
        return await enhancedAnalyticsService.getPeakHoursAnalysis({
          business_id: businessId!,
          start_date: dateRange.from_date,
          end_date: dateRange.to_date,
        });
      } catch {
        return null;
      }
    },
    enabled: !!businessId && canViewAnalytics,
  });

  // Fetch order funnel
  const { data: orderFunnel } = useQuery({
    queryKey: ['business-order-funnel', businessId, dateRange],
    queryFn: async () => {
      try {
        return await enhancedAnalyticsService.getOrderFunnelAnalytics({
          business_id: businessId!,
          start_date: dateRange.from_date,
          end_date: dateRange.to_date,
        });
      } catch {
        return null;
      }
    },
    enabled: !!businessId && canViewAnalytics,
  });

  // Fetch report templates
  const { data: reportTemplates } = useReportTemplates(businessId!, { enabled: !!businessId && canViewAnalytics });

  // Fetch report history
  const { data: reportHistory } = useReportHistory(businessId!, { enabled: !!businessId && canViewAnalytics });

  // Fetch branches for branch report
  const { data: branchesData } = useQuery({
    queryKey: ['business-branches', businessId],
    queryFn: async () => {
      try {
        const response = await enhancedBranchService.getBranches(businessId!);
        return response.data || [];
      } catch {
        return [];
      }
    },
    enabled: !!businessId && canViewAnalytics,
  });

  // Generate report mutation
  const generateReportMutation = useGenerateReport();

  const isLoading = loadingDashboard || loadingRevenue || loadingCustomers;

  // Helper functions
  const formatCurrency = (amount: number) => {
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
    if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}K`;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toLocaleString();
  };

  // Generate quick insights based on data
  const quickInsights = useMemo(() => {
    if (!dashboardStats) return [];
    const insights: { type: 'success' | 'warning' | 'info'; message: string }[] = [];

    const growth_metrics = dashboardStats.growth_metrics;

    if (growth_metrics?.revenue_growth && growth_metrics.revenue_growth > 10) {
      insights.push({ type: 'success', message: `Revenue up ${growth_metrics.revenue_growth.toFixed(0)}% — great momentum!` });
    } else if (growth_metrics?.revenue_growth && growth_metrics.revenue_growth < -10) {
      insights.push({ type: 'warning', message: `Revenue down ${Math.abs(growth_metrics.revenue_growth).toFixed(0)}% — consider promotions` });
    }

    if (growth_metrics?.customers_growth && growth_metrics.customers_growth > 15) {
      insights.push({ type: 'success', message: `${growth_metrics.customers_growth.toFixed(0)}% more new customers this period` });
    }

    if (dashboardStats.average_rating && dashboardStats.average_rating >= 4.5) {
      insights.push({ type: 'success', message: `Excellent ${dashboardStats.average_rating.toFixed(1)}★ rating from customers` });
    } else if (dashboardStats.average_rating && dashboardStats.average_rating < 4.0 && dashboardStats.total_reviews > 0) {
      insights.push({ type: 'warning', message: `Rating at ${dashboardStats.average_rating.toFixed(1)}★ — focus on service quality` });
    }

    if (customerAnalytics?.customer_retention_rate && customerAnalytics.customer_retention_rate > 60) {
      insights.push({ type: 'success', message: `${customerAnalytics.customer_retention_rate.toFixed(0)}% customer retention — loyal base!` });
    }

    return insights.slice(0, 3); // Max 3 insights
  }, [dashboardStats, customerAnalytics]);

  // Calculate max revenue for chart scaling
  const maxDailyRevenue = useMemo(() => {
    if (!revenueAnalytics?.revenue_by_day) return 1;
    return Math.max(...revenueAnalytics.revenue_by_day.map(d => d.revenue), 1);
  }, [revenueAnalytics]);

  // Calculate average order value
  const avgOrderValue = useMemo(() => {
    if (!dashboardStats || dashboardStats.total_orders === 0) return 0;
    return dashboardStats.total_revenue / dashboardStats.total_orders;
  }, [dashboardStats]);

  // Permission denied
  if (!canViewAnalytics) {
    return (
      <div className="min-h-screen bg-background px-4 sm:px-6 lg:px-8 py-6 lg:py-8 text-text">
        <div className="max-w-3xl mx-auto">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-6 shadow-sm shadow-black/5">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-amber-900">Access denied</h4>
                <p className="text-sm text-amber-700 mt-1">
                  You don&apos;t have permission to view analytics. Contact your business owner.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold">Analytics</h1>
                {/* Real-time indicator */}
                {(selectedPeriod === 'today' || fetchingDashboard) && (
                  <div className="flex items-center gap-1 text-xs text-emerald-600">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span>Live</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Period selector + Refresh */}
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1 p-1 bg-muted/50 rounded-lg">
                {PERIOD_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setSelectedPeriod(option.value)}
                    className={cn(
                      'px-2 py-1 text-xs font-medium rounded-md transition-all',
                      selectedPeriod === option.value
                        ? 'bg-surface text-text shadow-sm'
                        : 'text-text-muted hover:text-text'
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => refetchDashboard()}
                disabled={fetchingDashboard}
                className="p-2 rounded-lg hover:bg-muted/50 text-text-muted hover:text-text transition-colors disabled:opacity-50"
                title="Refresh data"
              >
                <RefreshCw className={cn('w-4 h-4', fetchingDashboard && 'animate-spin')} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ====== MODE SWITCHER BAR ====== */}
      <nav className="border-b border-border bg-surface/50">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-1">
            {ANALYTICS_MODES.map((mode) => {
              const isActive = currentMode === mode.id;
              const ModeIcon = mode.icon;

              return (
                <button
                  key={mode.id}
                  data-testid={`analytics-mode-${mode.id}`}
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
            <nav className="space-y-1" data-testid="analytics-section-nav">
              {currentModeConfig.sections.map((section) => {
                const isActive = currentSection === section.id;
                const SectionIcon = section.icon;

                return (
                  <button
                    key={section.id}
                    data-testid={`analytics-section-${section.id}`}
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
        <main className="flex-1 min-w-0 p-4 lg:p-6" data-testid="analytics-content-area">
          <div className="rounded-2xl border border-border bg-surface/80 p-4 lg:p-6 shadow-sm shadow-black/5">
            {/* Loading State */}
            {isLoading && (
              <div data-testid="analytics-loading" className="flex items-center justify-center py-16 text-text-muted">
                <div className="h-8 w-8 rounded-full border-2 border-primary-500/30 border-t-primary-500 animate-spin" />
              </div>
            )}

            {/* Empty State */}
            {!isLoading && !dashboardStats && (
              <div data-testid="analytics-no-data" className="text-center py-8">
                <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="w-6 h-6 text-text-muted" />
                </div>
                <h3 className="text-lg font-medium mb-2">No Analytics Data</h3>
                <p className="text-sm text-text-muted max-w-md mx-auto">
                  Start processing orders and services to see your business analytics here.
                </p>
              </div>
            )}

            {/* Analytics Content */}
            {!isLoading && (dashboardStats || currentMode === 'reports') && (
              <AnalyticsContent
                section={currentSection}
                mode={currentMode}
                dashboardStats={dashboardStats}
                revenueAnalytics={revenueAnalytics}
                customerAnalytics={customerAnalytics}
                predictiveData={predictiveData}
                operationalData={operationalData}
                queueAnalytics={queueAnalytics}
                staffPerformance={staffPerformance}
                peakHoursData={peakHoursData}
                orderFunnel={orderFunnel}
                quickInsights={quickInsights}
                periodLabel={periodLabel}
                formatCurrency={formatCurrency}
                formatNumber={formatNumber}
                maxDailyRevenue={maxDailyRevenue}
                avgOrderValue={avgOrderValue}
                reportTemplates={reportTemplates}
                reportHistory={reportHistory}
                branches={branchesData}
                businessId={businessId!}
                generateReportMutation={generateReportMutation}
                dateRange={dateRange}
              />
            )}
          </div>
        </main>
      </div>
    </main>
  );
}

/**
 * Analytics Content Component - Renders the appropriate content based on mode and section
 */
function AnalyticsContent({
  section,
  mode,
  dashboardStats,
  revenueAnalytics,
  customerAnalytics,
  predictiveData,
  operationalData,
  queueAnalytics,
  staffPerformance,
  peakHoursData,
  orderFunnel,
  quickInsights,
  periodLabel,
  formatCurrency,
  formatNumber,
  maxDailyRevenue,
  avgOrderValue,
  reportTemplates,
  reportHistory,
  branches,
  businessId,
  generateReportMutation,
  dateRange,
}: {
  section: string;
  mode: string;
  dashboardStats: any;
  revenueAnalytics: any;
  customerAnalytics: any;
  predictiveData: any;
  operationalData: any;
  queueAnalytics: any;
  staffPerformance: any;
  peakHoursData: any;
  orderFunnel: any;
  quickInsights: any[];
  periodLabel: string;
  formatCurrency: (_amount: number) => string;
  formatNumber: (_num: number) => string;
  maxDailyRevenue: number;
  avgOrderValue: number;
  reportTemplates?: ReportTemplate[];
  reportHistory?: any[];
  branches?: BranchInfo[];
  businessId: number;
  generateReportMutation: any;
  dateRange: { from_date: string; to_date: string; start_date: string; end_date: string };
}) {
  // State for report generation
  const [selectedFormat, setSelectedFormat] = useState<ReportFormat>('pdf');
  const [selectedBranchId, setSelectedBranchId] = useState<number | undefined>(undefined);
  const [isGenerating, setIsGenerating] = useState(false);
  // Overview Mode
  if (mode === 'overview') {
    if (section === 'summary') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Summary</h2>
            <p className="text-sm text-text-muted">Key metrics at a glance</p>
          </div>

          {/* Total Revenue Card */}
          <div className="rounded-xl border border-border bg-gradient-to-r from-emerald-50 to-surface dark:from-emerald-900/20 dark:to-surface p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-600">{formatCurrency(dashboardStats.total_revenue)}</p>
                <p className="text-xs text-text-muted">Total Revenue ({periodLabel})</p>
              </div>
            </div>
            {dashboardStats.growth_metrics?.revenue_growth !== undefined && (
              <div className={cn(
                'flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium',
                dashboardStats.growth_metrics.revenue_growth >= 0
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
              )}>
                {dashboardStats.growth_metrics.revenue_growth >= 0 ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {Math.abs(dashboardStats.growth_metrics.revenue_growth).toFixed(1)}%
              </div>
            )}
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 mb-2">
                <ShoppingBag className="w-4 h-4 text-primary-500" />
                <span className="text-xs text-text-muted">Orders</span>
              </div>
              <p className="text-xl font-semibold">{formatNumber(dashboardStats.total_orders || 0)}</p>
              {dashboardStats.growth_metrics && (
                <p className={cn('text-xs mt-0.5', (dashboardStats.growth_metrics.orders_growth || 0) >= 0 ? 'text-emerald-600' : 'text-red-500')}>
                  {(dashboardStats.growth_metrics.orders_growth || 0) >= 0 ? '↑' : '↓'} {Math.abs(dashboardStats.growth_metrics.orders_growth || 0).toFixed(0)}%
                </p>
              )}
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-4 h-4 text-purple-500" />
                <span className="text-xs text-text-muted">Customers</span>
              </div>
              <p className="text-xl font-semibold">{formatNumber(dashboardStats.total_customers || 0)}</p>
              {dashboardStats.growth_metrics && (
                <p className={cn('text-xs mt-0.5', (dashboardStats.growth_metrics.customers_growth || 0) >= 0 ? 'text-emerald-600' : 'text-red-500')}>
                  {(dashboardStats.growth_metrics.customers_growth || 0) >= 0 ? '↑' : '↓'} {Math.abs(dashboardStats.growth_metrics.customers_growth || 0).toFixed(0)}%
                </p>
              )}
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-emerald-500" />
                <span className="text-xs text-text-muted">Avg Order</span>
              </div>
              <p className="text-xl font-semibold">{formatCurrency(avgOrderValue)}</p>
              <p className="text-xs text-text-muted mt-0.5">per order</p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Star className="w-4 h-4 text-amber-500" />
                <span className="text-xs text-text-muted">Rating</span>
              </div>
              <p className="text-xl font-semibold">{(dashboardStats.average_rating || 0).toFixed(1)}</p>
              <p className="text-xs text-text-muted mt-0.5">{dashboardStats.total_reviews || 0} reviews</p>
            </div>
          </div>
        </div>
      );
    }

    if (section === 'insights') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Quick Insights</h2>
            <p className="text-sm text-text-muted">Actionable insights based on your data</p>
          </div>

          {quickInsights.length > 0 ? (
            <div className="space-y-3">
              {quickInsights.map((insight, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'flex items-center gap-3 p-4 rounded-xl border',
                    insight.type === 'success' ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800' :
                    insight.type === 'warning' ? 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800' :
                    'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800'
                  )}
                >
                  {insight.type === 'success' ? <TrendingUp className="w-5 h-5 text-emerald-600" /> :
                   insight.type === 'warning' ? <TrendingDown className="w-5 h-5 text-amber-600" /> :
                   <Zap className="w-5 h-5 text-blue-600" />}
                  <span className="text-sm font-medium">{insight.message}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <Zap className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No insights available yet. Keep collecting data!</p>
            </div>
          )}
        </div>
      );
    }

    if (section === 'today') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Today&apos;s Snapshot</h2>
            <p className="text-sm text-text-muted">Real-time performance today</p>
          </div>

          <div className="rounded-xl border border-border bg-gradient-to-r from-primary-50 to-surface dark:from-primary-900/20 dark:to-surface p-6">
            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-2xl font-semibold">{formatCurrency(dashboardStats.revenue_today || 0)}</p>
                <p className="text-sm text-text-muted">Revenue</p>
              </div>
              <div>
                <p className="text-2xl font-semibold">{dashboardStats.orders_today || 0}</p>
                <p className="text-sm text-text-muted">Orders</p>
              </div>
              <div>
                <p className="text-2xl font-semibold">{dashboardStats.queue_waiting || 0}</p>
                <p className="text-sm text-text-muted">In Queue</p>
              </div>
            </div>
          </div>
        </div>
      );
    }
  }

  // Revenue Mode
  if (mode === 'revenue') {
    if (section === 'daily') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Daily Revenue</h2>
            <p className="text-sm text-text-muted">Revenue trends over time</p>
          </div>

          {revenueAnalytics && revenueAnalytics.revenue_by_day && revenueAnalytics.revenue_by_day.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Last 7 days</span>
              </div>
              <div className="flex items-end gap-1 h-40">
                {revenueAnalytics.revenue_by_day.slice(-7).map((day: any, idx: number) => {
                  const height = (day.revenue / maxDailyRevenue) * 100;
                  const isToday = idx === revenueAnalytics.revenue_by_day.slice(-7).length - 1;
                  return (
                    <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                      <div className="w-full flex flex-col items-center justify-end h-32">
                        <span className="text-[10px] text-text-muted mb-1">
                          {day.revenue > 0 ? formatCurrency(day.revenue) : ''}
                        </span>
                        <div
                          className={cn('w-full rounded-t transition-all', isToday ? 'bg-primary-500' : 'bg-emerald-500/70')}
                          style={{ height: `${Math.max(height, 2)}%` }}
                        />
                      </div>
                      <span className="text-xs text-text-muted">
                        {format(new Date(day.date), 'EEE')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <DollarSign className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No revenue data available</p>
            </div>
          )}
        </div>
      );
    }

    if (section === 'forecast') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Revenue Forecast</h2>
            <p className="text-sm text-text-muted">Predicted revenue for the next 7 days</p>
          </div>

          {predictiveData && predictiveData.revenue_forecast && predictiveData.revenue_forecast.length > 0 ? (
            <div className="space-y-3">
              {predictiveData.revenue_forecast.slice(0, 7).map((forecast: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
                  <span className="text-sm text-text-muted">
                    {format(addDays(new Date(), idx + 1), 'EEE, MMM d')}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{formatCurrency(forecast.predicted_revenue || 0)}</span>
                    <span className="text-xs text-text-muted px-2 py-0.5 bg-muted rounded-full">
                      {((forecast.confidence_level || 0) * 100).toFixed(0)}% conf
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Forecast data not available yet</p>
            </div>
          )}
        </div>
      );
    }
  }

  // Customers Mode
  if (mode === 'customers') {
    if (section === 'breakdown') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Customer Breakdown</h2>
            <p className="text-sm text-text-muted">New vs returning customers</p>
          </div>

          {customerAnalytics ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                  <span>New Customers</span>
                </div>
                <span className="font-semibold">{customerAnalytics.new_customers || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span>Returning Customers</span>
                </div>
                <span className="font-semibold">{customerAnalytics.returning_customers || 0}</span>
              </div>
              <div className="pt-4 border-t border-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-text-muted">Retention Rate</span>
                  <span className="font-semibold text-emerald-600">
                    {(customerAnalytics.customer_retention_rate || 0).toFixed(0)}%
                  </span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${Math.min(customerAnalytics.customer_retention_rate || 0, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No customer data available</p>
            </div>
          )}
        </div>
      );
    }

    if (section === 'top') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Top Customers</h2>
            <p className="text-sm text-text-muted">Your highest-value customers</p>
          </div>

          {customerAnalytics && customerAnalytics.top_customers && customerAnalytics.top_customers.length > 0 ? (
            <div className="space-y-2">
              {customerAnalytics.top_customers.slice(0, 10).map((customer: any, idx: number) => (
                <div key={customer.customer_id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-xs flex items-center justify-center font-medium">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-medium">{customer.customer_name}</p>
                      <p className="text-xs text-text-muted">{customer.total_orders} orders</p>
                    </div>
                  </div>
                  <span className="font-semibold">{formatCurrency(customer.total_spent)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <Star className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No top customers data available</p>
            </div>
          )}
        </div>
      );
    }
  }

  // Operations Mode
  if (mode === 'operations') {
    if (section === 'metrics') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Operational Metrics</h2>
            <p className="text-sm text-text-muted">Key operational performance indicators</p>
          </div>

          {operationalData ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="w-4 h-4 text-blue-500" />
                  <span className="text-xs text-text-muted">Capacity Used</span>
                </div>
                <p className="text-2xl font-semibold">{(operationalData.capacity_utilization || 0).toFixed(0)}%</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span className="text-xs text-text-muted">Avg Wait Time</span>
                </div>
                <p className="text-2xl font-semibold">{(operationalData.average_wait_time || 0).toFixed(0)}m</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <UserX className="w-4 h-4 text-red-500" />
                  <span className="text-xs text-text-muted">No-show Rate</span>
                </div>
                <p className="text-2xl font-semibold">{(operationalData.no_show_rate || 0).toFixed(1)}%</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-green-500" />
                  <span className="text-xs text-text-muted">Completion Rate</span>
                </div>
                <p className="text-2xl font-semibold">{(operationalData.service_completion_rate || 0).toFixed(0)}%</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No operational data available</p>
            </div>
          )}
        </div>
      );
    }

    if (section === 'queue') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Queue Performance</h2>
            <p className="text-sm text-text-muted">Queue analytics and metrics</p>
          </div>

          {queueAnalytics ? (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="rounded-xl border border-border bg-muted/30 p-4 text-center">
                <p className="text-xl font-semibold">{queueAnalytics.total_entries}</p>
                <p className="text-xs text-text-muted">Total Entries</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4 text-center">
                <p className="text-xl font-semibold text-emerald-600">{queueAnalytics.completed_entries || 0}</p>
                <p className="text-xs text-text-muted">Completed</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4 text-center">
                <p className="text-xl font-semibold">{queueAnalytics.average_wait_time?.toFixed(0) || 0}m</p>
                <p className="text-xs text-text-muted">Avg Wait</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4 text-center">
                <p className="text-xl font-semibold text-amber-600">{queueAnalytics.no_show_rate?.toFixed(1) || 0}%</p>
                <p className="text-xs text-text-muted">No-show Rate</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4 text-center">
                <p className="text-xl font-semibold text-blue-600">{queueAnalytics.current_queue_length || 0}</p>
                <p className="text-xs text-text-muted">Current Queue</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <Timer className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No queue data available</p>
            </div>
          )}
        </div>
      );
    }

    if (section === 'funnel') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Order Funnel</h2>
            <p className="text-sm text-text-muted">Order conversion stages</p>
          </div>

          {orderFunnel && orderFunnel.funnel ? (
            <div className="space-y-4">
              {orderFunnel.funnel.map((stage: any, idx: number) => (
                <div key={stage.stage}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="capitalize">{stage.stage}</span>
                    <span className="font-medium">{stage.count} ({stage.percentage.toFixed(0)}%)</span>
                  </div>
                  <div className="h-3 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        idx === 0 ? 'bg-blue-500' :
                        idx === orderFunnel.funnel.length - 1 ? 'bg-emerald-500' :
                        'bg-purple-500'
                      )}
                      style={{ width: `${stage.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
              {orderFunnel.conversion_rates && (
                <div className="pt-4 border-t border-border grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-text-muted">Completion Rate</span>
                    <p className="text-lg font-semibold text-emerald-600">{orderFunnel.conversion_rates.overall_completion_rate?.toFixed(1) || 0}%</p>
                  </div>
                  <div>
                    <span className="text-sm text-text-muted">Cancellation Rate</span>
                    <p className="text-lg font-semibold text-red-500">{orderFunnel.conversion_rates.cancellation_rate?.toFixed(1) || 0}%</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <Layers className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No funnel data available</p>
            </div>
          )}
        </div>
      );
    }

    if (section === 'staff') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Staff Performance</h2>
            <p className="text-sm text-text-muted">Team performance metrics</p>
          </div>

          {staffPerformance && staffPerformance.staff_performance && staffPerformance.staff_performance.length > 0 ? (
            <div className="space-y-4">
              <div className="space-y-2">
                {staffPerformance.staff_performance.slice(0, 10).map((staff: any, idx: number) => (
                  <div key={staff.staff_id || idx} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-600 text-xs flex items-center justify-center font-medium">
                        {idx + 1}
                      </span>
                      <span className="font-medium">{staff.staff_name || 'Staff'}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-text-muted">{staff.orders_handled || 0} orders</span>
                      <span className="text-text-muted">{staff.bookings_handled || 0} bookings</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-border grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm text-text-muted">On-time Rate</span>
                  <p className="text-lg font-semibold text-emerald-600">{staffPerformance.on_time_completion_rate?.toFixed(0) || 0}%</p>
                </div>
                <div>
                  <span className="text-sm text-text-muted">Avg Handling Time</span>
                  <p className="text-lg font-semibold">{staffPerformance.average_handling_time?.toFixed(0) || 0}m</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <UserCheck className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No staff performance data available</p>
            </div>
          )}
        </div>
      );
    }

    if (section === 'peak') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Peak Times</h2>
            <p className="text-sm text-text-muted">Busiest hours and days</p>
          </div>

          {peakHoursData && peakHoursData.peak_hour ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {peakHoursData.peak_hour && (
                  <span className="px-3 py-1.5 bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 rounded-full text-sm font-medium">
                    Peak Hour: {peakHoursData.peak_hour.hour}:00
                  </span>
                )}
                {peakHoursData.peak_day && (
                  <span className="px-3 py-1.5 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full text-sm font-medium">
                    Peak Day: {peakHoursData.peak_day.day_name}
                  </span>
                )}
              </div>
              {peakHoursData.orders_by_hour && peakHoursData.orders_by_hour.length > 0 && (
                <div className="flex items-end gap-1 h-32">
                  {peakHoursData.orders_by_hour.map((hourData: any) => {
                    const maxCount = Math.max(...peakHoursData.orders_by_hour.map((h: any) => h.order_count || 0), 1);
                    const height = ((hourData.order_count || 0) / maxCount) * 100;
                    const isPeak = peakHoursData.peak_hour && hourData.hour === peakHoursData.peak_hour.hour;
                    return (
                      <div key={hourData.hour} className="flex-1 flex flex-col items-center">
                        <div
                          className={cn('w-full rounded-t transition-all', isPeak ? 'bg-orange-500' : 'bg-blue-400/70')}
                          style={{ height: `${Math.max(height, 4)}%` }}
                          title={`${hourData.hour}:00 - ${hourData.order_count} orders`}
                        />
                        {hourData.hour % 3 === 0 && (
                          <span className="text-[8px] text-text-muted mt-1">{hourData.hour}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <CalendarClock className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No peak hours data available</p>
            </div>
          )}
        </div>
      );
    }
  }

  // Reports Mode
  if (mode === 'reports') {
    // Get business and branch report templates
    const businessTemplate = reportTemplates?.find(t => t.report_type === 'business');
    const branchTemplate = reportTemplates?.find(t => t.report_type === 'branch');

    const handleGenerateReport = async (reportType: 'business' | 'branch', templateId?: number) => {
      if (!businessId) return;

      setIsGenerating(true);
      try {
        const reportName = reportType === 'business'
          ? `Business Summary Report - ${format(new Date(), 'MMM d, yyyy')}`
          : `Branch Report - ${branches?.find(b => b.id === selectedBranchId)?.name || 'All Branches'} - ${format(new Date(), 'MMM d, yyyy')}`;

        await generateReportMutation.mutateAsync({
          businessId,
          data: {
            template_id: templateId,
            report_type: reportType,
            report_name: reportName,
            format: selectedFormat,
            branch_id: reportType === 'branch' ? selectedBranchId : undefined,
            date_range_start: dateRange.from_date,
            date_range_end: dateRange.to_date,
          },
        });
      } catch (error) {
        console.error('Failed to generate report:', error);
      } finally {
        setIsGenerating(false);
      }
    };

    if (section === 'business-report') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Business Summary Report</h2>
            <p className="text-sm text-text-muted">Generate a comprehensive report for your entire business</p>
          </div>

          {/* Report Template Info */}
          <div className="rounded-xl border border-border bg-gradient-to-r from-blue-50 to-surface dark:from-blue-900/20 dark:to-surface p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{businessTemplate?.name || 'Business Summary Report'}</h3>
                <p className="text-sm text-text-muted mt-1">
                  {businessTemplate?.description || 'Comprehensive business overview including all branches, revenue, customers, and performance metrics'}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">Revenue Analysis</span>
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">Customer Metrics</span>
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">Staff Performance</span>
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">All Branches</span>
                </div>
              </div>
            </div>
          </div>

          {/* Format Selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Export Format</label>
            <div className="flex gap-2">
              {(['pdf', 'csv', 'xlsx', 'json'] as ReportFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setSelectedFormat(fmt)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg border transition-all',
                    selectedFormat === fmt
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                      : 'border-border hover:border-primary-300 hover:bg-muted/50'
                  )}
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span className="uppercase text-sm font-medium">{fmt}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={() => handleGenerateReport('business', businessTemplate?.id)}
            disabled={isGenerating || generateReportMutation.isPending}
            className={cn(
              'w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium transition-all',
              'bg-primary-500 text-white hover:bg-primary-600',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            {isGenerating || generateReportMutation.isPending ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Generating Report...</span>
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                <span>Generate Business Report</span>
              </>
            )}
          </button>
        </div>
      );
    }

    if (section === 'branch-report') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Branch Performance Report</h2>
            <p className="text-sm text-text-muted">Generate a detailed report for a specific branch</p>
          </div>

          {/* Report Template Info */}
          <div className="rounded-xl border border-border bg-gradient-to-r from-emerald-50 to-surface dark:from-emerald-900/20 dark:to-surface p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <MapPin className="w-6 h-6 text-emerald-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{branchTemplate?.name || 'Branch Performance Report'}</h3>
                <p className="text-sm text-text-muted mt-1">
                  {branchTemplate?.description || 'Detailed branch-level performance analysis with sales, queue, and staff metrics'}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="px-2 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded text-xs">Sales Metrics</span>
                  <span className="px-2 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded text-xs">Queue Analytics</span>
                  <span className="px-2 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded text-xs">Staff Performance</span>
                  <span className="px-2 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded text-xs">Inventory Status</span>
                </div>
              </div>
            </div>
          </div>

          {/* Branch Selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Select Branch</label>
            <select
              value={selectedBranchId || ''}
              onChange={(e) => setSelectedBranchId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-4 py-3 rounded-lg border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">All Branches (Combined Report)</option>
              {branches?.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name} - {branch.city}, {branch.state}
                </option>
              ))}
            </select>
          </div>

          {/* Format Selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Export Format</label>
            <div className="flex gap-2">
              {(['pdf', 'csv', 'xlsx', 'json'] as ReportFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setSelectedFormat(fmt)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg border transition-all',
                    selectedFormat === fmt
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                      : 'border-border hover:border-primary-300 hover:bg-muted/50'
                  )}
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span className="uppercase text-sm font-medium">{fmt}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={() => handleGenerateReport('branch', branchTemplate?.id)}
            disabled={isGenerating || generateReportMutation.isPending}
            className={cn(
              'w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium transition-all',
              'bg-emerald-500 text-white hover:bg-emerald-600',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            {isGenerating || generateReportMutation.isPending ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Generating Report...</span>
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                <span>Generate Branch Report</span>
              </>
            )}
          </button>
        </div>
      );
    }

    if (section === 'report-history') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Report History</h2>
            <p className="text-sm text-text-muted">View and download previously generated reports</p>
          </div>

          {reportHistory && reportHistory.length > 0 ? (
            <div className="space-y-3">
              {reportHistory.map((report: any) => (
                <div key={report.id} className="flex items-center justify-between p-4 rounded-xl border border-border bg-muted/30 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center',
                      report.report_type === 'business' ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-emerald-100 dark:bg-emerald-900/30'
                    )}>
                      {report.report_type === 'business' ? (
                        <Building2 className="w-5 h-5 text-blue-600" />
                      ) : (
                        <MapPin className="w-5 h-5 text-emerald-600" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{report.report_name}</p>
                      <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5">
                        <span className="uppercase">{report.format}</span>
                        <span>•</span>
                        <span>{format(new Date(report.created_at), 'MMM d, yyyy h:mm a')}</span>
                        <span>•</span>
                        <span className={cn(
                          'px-1.5 py-0.5 rounded',
                          report.status === 'completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                          report.status === 'pending' || report.status === 'generating' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                          'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        )}>
                          {report.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  {report.status === 'completed' && report.file_url && (
                    <a
                      href={report.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-500 text-white hover:bg-primary-600 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span className="text-sm font-medium">Download</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-text-muted">
              <History className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">No reports generated yet</p>
              <p className="text-sm mt-1">Generate a business or branch report to see it here</p>
            </div>
          )}
        </div>
      );
    }
  }

  return (
    <div className="text-center py-8 text-text-muted">
      Select a section from the sidebar
    </div>
  );
}
