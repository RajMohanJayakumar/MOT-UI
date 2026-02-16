'use client';

/**
 * Live Page - Orders & Queue Management
 * Refactored with:
 * - Stage-based navigation with counts
 * - Table and Board views for handling 100s/1000s of items
 * - Virtualized lists for performance
 * - Real-time WebSocket updates
 */

import { useState, useMemo, useEffect, useCallback, Suspense, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { getWebSocketSubscriptions } from '@mot/api-client';
import { useBusinessOrders, useUpdateOrderStatus, useOrderStats } from '../../hooks/useBusinessOrders';
import { useQueue, useQueueStats, useServeQueueEntry, useSkipQueueEntry, useMarkNoShow, useCompleteQueueEntry, useCancelQueueEntry } from '../../hooks/useBusinessQueue';
import { useOrderItems } from '../../hooks/useOrderItems';
import { useServices } from '../../hooks/useServices';
import { useLiveDashboard, type WorkItem } from '../../hooks/useLiveDashboard';
import { DashboardShell, DashboardTableView, DashboardBoardView, DashboardFloorView } from '../../components/live';
import {
  Clock, CheckCircle, Package, Truck, XCircle, AlertCircle, Phone, UserCheck,
  Search, Filter, ChevronDown, ChevronUp, RefreshCw, User, Mail, DollarSign, ShoppingBag,
  Radio, Plus, Briefcase, ShieldCheck, Wifi, WifiOff, Menu, Zap, BarChart3, Activity,
  Loader2,
  type LucideIcon,
} from 'lucide-react';
import { Button, cn } from '@mot/ui';
import { CreateQueueEntryModal } from '../../components/CreateQueueEntryModal';
import { VerifyCompletionPinModal } from '../../components/VerifyCompletionPinModal';
import { CreateVisitModal } from '../../components/CreateVisitModal';
import { toast } from 'sonner';

// ============================================================================
// NAVIGATION CONFIGURATION
// ============================================================================

interface NavSection {
  id: string;
  label: string;
  icon: LucideIcon;
}

interface NavMode {
  id: string;
  label: string;
  icon: LucideIcon;
  description: string;
  sections: NavSection[];
}

const NAVIGATION_MODES: NavMode[] = [
  {
    id: 'active',
    label: 'Active',
    icon: Radio,
    description: 'Real-time active orders and services',
    sections: [
      { id: 'dashboard', label: 'Dashboard', icon: Zap },
    ],
  },
  {
    id: 'orders',
    label: 'Orders',
    icon: ShoppingBag,
    description: 'Order management and history',
    sections: [
      { id: 'list', label: 'All Orders', icon: ShoppingBag },
      { id: 'stats', label: 'Statistics', icon: BarChart3 },
    ],
  },
  {
    id: 'services',
    label: 'Services',
    icon: Briefcase,
    description: 'Service queue management',
    sections: [
      { id: 'queue', label: 'Service Queue', icon: Activity },
    ],
  },
];

const statusConfig = {
  pending: {
    label: 'Pending',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    bgColor: 'bg-yellow-50',
    icon: Clock,
    nextStatus: 'confirmed',
    nextLabel: 'Confirm',
  },
  confirmed: {
    label: 'Confirmed',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    bgColor: 'bg-blue-50',
    icon: CheckCircle,
    nextStatus: 'preparing',
    nextLabel: 'Start Preparing',
  },
  preparing: {
    label: 'Preparing',
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    bgColor: 'bg-purple-50',
    icon: Package,
    nextStatus: 'ready',
    nextLabel: 'Mark Ready',
  },
  ready: {
    label: 'Ready',
    color: 'bg-green-100 text-green-800 border-green-200',
    bgColor: 'bg-green-50',
    icon: Truck,
    nextStatus: 'completed',
    nextLabel: 'Complete',
  },
  completed: {
    label: 'Completed',
    color: 'bg-gray-100 text-gray-700 border-gray-200',
    bgColor: 'bg-gray-50',
    icon: CheckCircle,
    nextStatus: null,
    nextLabel: null,
  },
  cancelled: {
    label: 'Cancelled',
    color: 'bg-red-100 text-red-700 border-red-200',
    bgColor: 'bg-red-50',
    icon: XCircle,
    nextStatus: null,
    nextLabel: null,
  },
};

type StatusFilter = 'all' | 'active' | 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';

/**
 * Live Page Content Component
 * URL structure: ?mode=active&section=dashboard
 */
function LivePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { businessId, branchId } = useAuth();

  // Mobile sidebar state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [loadingSection, setLoadingSection] = useState<string | null>(null);
  const [loadingMode, setLoadingMode] = useState<string | null>(null);

  // Clear loading state when transition completes
  useEffect(() => {
    if (!isPending) {
      setLoadingSection(null);
      setLoadingMode(null);
    }
  }, [isPending]);

  // Get mode and section from URL
  const currentMode = searchParams?.get('mode') || 'active';
  const currentSection = searchParams?.get('section') || 'dashboard';

  // Get current mode configuration
  const currentModeConfig = useMemo(() => {
    return NAVIGATION_MODES.find(m => m.id === currentMode) || NAVIGATION_MODES[0];
  }, [currentMode]);

  // Handle mode change
  const handleModeChange = (modeId: string) => {
    const mode = NAVIGATION_MODES.find(m => m.id === modeId);
    if (!mode) return;
    const firstSection = mode.sections[0]?.id || 'dashboard';
    setLoadingMode(modeId);
    setIsMobileSidebarOpen(false);
    startTransition(() => {
      router.push(`/live?mode=${modeId}&section=${firstSection}`);
    });
  };

  // Handle section change
  const handleSectionChange = (sectionId: string) => {
    setLoadingSection(sectionId);
    setIsMobileSidebarOpen(false);
    startTransition(() => {
      router.push(`/live?mode=${currentMode}&section=${sectionId}`);
    });
  };

  const [processingOrder, setProcessingOrder] = useState<number | null>(null);
  const [processingQueue, setProcessingQueue] = useState<number | null>(null);
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showPinVerifyModal, setShowPinVerifyModal] = useState(false);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [orderToVerify, setOrderToVerify] = useState<{ id: number; orderNumber: string; customerName?: string } | null>(null);
  const updateOrderStatus = useUpdateOrderStatus();

  // Orders history tab state
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOrder, setExpandedOrder] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('all');

  // WebSocket real-time updates state
  const [wsConnected, setWsConnected] = useState(false);

  // New Dashboard View state - toggle between legacy card view and new table/board view
  const [useLegacyView, setUseLegacyView] = useState(false);

  // Selected item for detail panel
  const [selectedItem, setSelectedItem] = useState<WorkItem | null>(null);

  // Live Dashboard hook for new table/board views
  // Always enabled to ensure data is ready when switching views
  const dashboard = useLiveDashboard({
    businessId: businessId || 0,
    branchId: branchId || undefined,
    initialTab: currentMode as 'active' | 'orders' | 'services',
    enabled: !!businessId,
  });

  // Sync dashboard tab with URL mode
  useEffect(() => {
    if (currentMode === 'active' || currentMode === 'orders' || currentMode === 'services') {
      dashboard.setFilters({ tab: currentMode as 'active' | 'orders' | 'services' });
    }
  }, [currentMode]);

  // Handle item click in new dashboard - show detail panel
  const handleItemClick = useCallback((item: WorkItem) => {
    setSelectedItem(item);
  }, []);

  // Handle stage change in new dashboard
  const handleDashboardStageChange = useCallback(async (item: WorkItem, newStageId: string) => {
    try {
      await dashboard.updateItemStage(item, newStageId);
      toast.success(`${item.type === 'order' ? 'Order' : 'Service'} updated to ${newStageId}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to update: ${errorMessage}`);
    }
  }, [dashboard]);

  // Queue hooks
  const { data: queueData, isLoading: queueLoading, refetch: refetchQueue } = useQueue(businessId || undefined);
  useQueueStats(businessId || undefined);
  const serveEntry = useServeQueueEntry();
  const skipEntry = useSkipQueueEntry();
  const markNoShow = useMarkNoShow();
  const completeQueueEntry = useCompleteQueueEntry();
  const cancelQueueEntry = useCancelQueueEntry();

  // Service entries from queue (queue_type === 'service')
  const serviceEntries = useMemo(() => {
    const entries = queueData?.entries || [];
    return entries.filter((entry: any) => entry.queue_type === 'service');
  }, [queueData]);

  // Active services (waiting, called, or serving - not completed or cancelled)
  const activeServices = useMemo(() => {
    return serviceEntries.filter((entry: any) =>
      !['completed', 'cancelled', 'no_show'].includes(entry.status)
    );
  }, [serviceEntries]);

  const [processingService, setProcessingService] = useState<number | null>(null);

  // Fetch menu items and services for Quick buttons visibility
  const { data: orderItems } = useOrderItems(businessId || 0);
  const { data: servicesData } = useServices(businessId || 0);
  const hasOrderItems = (orderItems?.length || 0) > 0;
  const hasServices = (servicesData?.length || 0) > 0;

  // Fetch all orders for the business
  const { data: ordersData, isLoading, error, refetch } = useBusinessOrders(businessId || undefined);
  const { data: orderStats } = useOrderStats(businessId || undefined);

  const allOrders = useMemo(() => {
    // Extract orders array from API response (handles { data: Order[] } structure)
    if (Array.isArray(ordersData)) return ordersData;
    return (ordersData as any)?.data || [];
  }, [ordersData]);

  // Active orders (not completed or cancelled)
  const activeOrders = useMemo(() => {
    return allOrders.filter((order: any) => !['completed', 'cancelled'].includes(order.status));
  }, [allOrders]);

  // Filtered orders for All Orders tab
  const filteredOrders = useMemo(() => {
    let orders = [...allOrders];
    if (statusFilter === 'active') {
      orders = orders.filter((o: any) => !['completed', 'cancelled'].includes(o.status));
    } else if (statusFilter !== 'all') {
      orders = orders.filter((o: any) => o.status === statusFilter);
    }
    if (dateRange !== 'all') {
      const now = new Date();
      let startDate: Date;
      if (dateRange === 'today') {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (dateRange === 'week') {
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }
      orders = orders.filter((o: any) => new Date(o.created_at) >= startDate);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      orders = orders.filter((o: any) =>
        o.id?.toString().includes(query) ||
        o.order_number?.toLowerCase().includes(query) ||
        o.customer_name?.toLowerCase().includes(query) ||
        o.user_name?.toLowerCase().includes(query) ||
        o.customer_phone?.includes(query)
      );
    }
    return orders.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [allOrders, statusFilter, dateRange, searchQuery]);

  // Queue entries (for future use)
  // eslint-disable-next-line no-unused-vars
  const _queueEntries = queueData?.entries || [];

  // Refresh all data callback
  const refreshAll = useCallback(() => {
    refetch();
    refetchQueue();
  }, [refetch, refetchQueue]);

  // WebSocket real-time updates
  useEffect(() => {
    if (!branchId) return;

    const wsSubscriptions = getWebSocketSubscriptions();

    // Subscribe to branch events for real-time updates
    const unsubscribe = wsSubscriptions.subscribeToBusinessEvents(branchId, {
      onNewOrder: (data) => {
        toast.success('New order received!', {
          description: `Order #${data.orderId}`,
          duration: 5000,
        });
        refetch(); // Refresh orders
      },
      onNewQueueEntry: (data) => {
        toast.info('New customer in queue!', {
          description: `Position: ${data.position}`,
          duration: 5000,
        });
        refetchQueue(); // Refresh queue (includes services)
      },
      onNewAppointment: (data) => {
        toast.info('New service booking!', {
          description: `Appointment at ${new Date(data.startTime).toLocaleTimeString()}`,
          duration: 5000,
        });
        refetchQueue(); // Refresh queue (includes services)
      },
    });

    // Track connection status
    const ws = wsSubscriptions as any;
    if (ws.ws?.onStatusChange) {
      ws.ws.onStatusChange((status: string) => {
        setWsConnected(status === 'connected');
      });
    }
    setWsConnected(true); // Assume connected initially

    return () => {
      unsubscribe();
    };
  }, [branchId, refetch, refetchQueue]);

  const handleStatusUpdate = async (orderId: number, newStatus: string) => {
    setProcessingOrder(orderId);
    try {
      await updateOrderStatus.mutateAsync({ orderId, status: newStatus });
      // Show success message based on the new status
      const statusLabels: Record<string, string> = {
        confirmed: 'Order confirmed',
        preparing: 'Order is being prepared',
        ready: 'Order is ready for pickup',
        completed: 'Order completed',
      };
      toast.success(statusLabels[newStatus] || `Order updated to ${newStatus}`);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to update order: ${errorMessage}`);
    } finally {
      setProcessingOrder(null);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    setProcessingOrder(orderId);
    try {
      await updateOrderStatus.mutateAsync({ orderId, status: 'cancelled' });
      toast.success('Order cancelled');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to cancel order: ${errorMessage}`);
    } finally {
      setProcessingOrder(null);
    }
  };

  // Queue handlers
  const handleServeEntry = async (queueId: number) => {
    setProcessingQueue(queueId);
    try {
      await serveEntry.mutateAsync({ queueId });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      alert(`Failed to serve: ${errorMessage}`);
    } finally {
      setProcessingQueue(null);
    }
  };

  // eslint-disable-next-line no-unused-vars
  const handleSkipEntry = async (queueId: number) => {
    if (!confirm('Skip this customer?')) return;
    setProcessingQueue(queueId);
    try {
      await skipEntry.mutateAsync({ queueId, reason: 'Skipped by staff' });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      alert(`Failed to skip: ${errorMessage}`);
    } finally {
      setProcessingQueue(null);
    }
  };

  // eslint-disable-next-line no-unused-vars
  const handleNoShow = async (queueId: number) => {
    if (!confirm('Mark as no-show?')) return;
    setProcessingQueue(queueId);
    try {
      await markNoShow.mutateAsync(queueId);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      alert(`Failed to mark no-show: ${errorMessage}`);
    } finally {
      setProcessingQueue(null);
    }
  };

  // Service handlers (services are queue entries with queue_type === 'service')
  const handleCompleteService = async (queueId: number) => {
    setProcessingService(queueId);
    try {
      await completeQueueEntry.mutateAsync(queueId);
      toast.success('Service completed!');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to complete: ${errorMessage}`);
    } finally {
      setProcessingService(null);
    }
  };

  const handleCancelService = async (queueId: number) => {
    if (!confirm('Cancel this service?')) return;
    setProcessingService(queueId);
    try {
      await cancelQueueEntry.mutateAsync(queueId);
      toast.success('Service cancelled');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to cancel: ${errorMessage}`);
    } finally {
      setProcessingService(null);
    }
  };

  // Generic service action handler for status transitions
  const handleServiceAction = async (queueId: number, action: 'serving' | 'completed' | 'cancelled') => {
    if (action === 'cancelled') {
      handleCancelService(queueId);
      return;
    }
    setProcessingService(queueId);
    try {
      if (action === 'serving') {
        await serveEntry.mutateAsync({ queueId });
        toast.success('Service started!');
      } else if (action === 'completed') {
        await completeQueueEntry.mutateAsync(queueId);
        toast.success('Service completed!');
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to update service: ${errorMessage}`);
    } finally {
      setProcessingService(null);
    }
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
          <AlertCircle className="h-12 w-12 text-primary-500 mx-auto mb-4" />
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
              <div className="flex items-center gap-3">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
                <h1 className="text-lg font-semibold">Live</h1>
                <span
                  className={cn(
                    "px-2 py-0.5 text-xs font-medium rounded-full flex items-center gap-1",
                    wsConnected
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                  )}
                  title={wsConnected ? "Real-time updates active" : "Connecting to real-time updates..."}
                >
                  {wsConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                  {wsConnected ? "Live" : "Connecting"}
                </span>
              </div>
            </div>

            {/* Center: Mode Switcher */}
            <nav className="hidden sm:flex items-center gap-1 p-1 bg-muted/50 rounded-xl">
              {NAVIGATION_MODES.map((mode) => {
                const ModeIcon = mode.icon;
                const isActive = currentMode === mode.id;
                const isLoading = loadingMode === mode.id && isPending;
                const badgeCount = mode.id === 'active' ? (activeOrders.length + activeServices.length) :
                                   mode.id === 'services' ? activeServices.length : 0;
                return (
                  <button
                    key={mode.id}
                    onClick={() => handleModeChange(mode.id)}
                    disabled={isLoading}
                    className={cn(
                      'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                      isActive
                        ? 'bg-surface text-text shadow-sm'
                        : 'text-text-muted hover:text-text hover:bg-muted/50',
                      isLoading && 'opacity-70'
                    )}
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ModeIcon className="w-4 h-4" />
                    )}
                    <span>{mode.label}</span>
                    {badgeCount > 0 && (
                      <span className={cn(
                        "px-1.5 py-0.5 text-xs font-bold rounded-full",
                        mode.id === 'active' ? "bg-primary text-white" : "bg-purple-500 text-white"
                      )}>
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
              {/* View Toggle - show for all modes */}
              <div className="hidden sm:flex items-center border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setUseLegacyView(false)}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium transition-colors',
                    !useLegacyView
                      ? 'bg-primary text-white'
                      : 'bg-surface text-text-muted hover:bg-muted/50'
                  )}
                  title="New Dashboard View"
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setUseLegacyView(true)}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium transition-colors',
                    useLegacyView
                      ? 'bg-primary text-white'
                      : 'bg-surface text-text-muted hover:bg-muted/50'
                  )}
                  title="Legacy Card View"
                >
                  Cards
                </button>
              </div>
              <Button onClick={() => setShowVisitModal(true)} size="sm" data-testid="create-visit-button">
                <Plus className="w-4 h-4 mr-1" />
                New
              </Button>
              {hasOrderItems && (
                <Button onClick={() => setShowOrderModal(true)} variant="outline" size="sm" className="hidden md:flex" data-testid="create-order-button">
                  <ShoppingBag className="w-4 h-4 mr-1" />
                  Quick Order
                </Button>
              )}
              {hasServices && (
                <Button onClick={() => setShowServiceModal(true)} variant="outline" size="sm" className="hidden md:flex" data-testid="create-service-button">
                  <Briefcase className="w-4 h-4 mr-1" />
                  Quick Service
                </Button>
              )}
              <Button onClick={refreshAll} variant="ghost" size="icon" title="Refresh all data" className="h-9 w-9">
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* ====== MAIN LAYOUT ====== */}
      <div className="flex">
        {/* Mobile Sidebar Overlay */}
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={cn(
            'fixed lg:sticky top-14 z-50 lg:z-auto h-[calc(100vh-3.5rem)] w-64 bg-surface border-r border-border overflow-y-auto transition-transform duration-300',
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          )}
        >
          <div className="p-4 space-y-6">
            {/* Mobile Mode Switcher */}
            <div className="lg:hidden space-y-2">
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wider px-2">Mode</p>
              <div className="flex flex-wrap gap-1 p-1 bg-muted/50 rounded-xl">
                {NAVIGATION_MODES.map((mode) => {
                  const ModeIcon = mode.icon;
                  const isActive = currentMode === mode.id;
                  const isModeLoading = loadingMode === mode.id && isPending;
                  return (
                    <button
                      key={mode.id}
                      onClick={() => handleModeChange(mode.id)}
                      disabled={isModeLoading}
                      className={cn(
                        'flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                        isActive
                          ? 'bg-surface text-text shadow-sm'
                          : 'text-text-muted hover:text-text',
                        isModeLoading && 'opacity-70'
                      )}
                    >
                      {isModeLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ModeIcon className="w-4 h-4" />
                      )}
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode Description */}
            <div className="px-2">
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-1">
                {currentModeConfig.label}
              </p>
              <p className="text-xs text-text-muted">{currentModeConfig.description}</p>
            </div>

            {/* Sections */}
            <div className="space-y-1">
              {currentModeConfig.sections.map((section) => {
                const SectionIcon = section.icon;
                const isActive = currentSection === section.id;
                const isSectionLoading = loadingSection === section.id && isPending;
                return (
                  <button
                    key={section.id}
                    onClick={() => handleSectionChange(section.id)}
                    disabled={isSectionLoading}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left',
                      isActive
                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800'
                        : 'text-text-muted hover:text-text hover:bg-muted/60',
                      isSectionLoading && 'opacity-70'
                    )}
                  >
                    {isSectionLoading ? (
                      <Loader2 className="w-4 h-4 flex-shrink-0 animate-spin text-primary-500" />
                    ) : (
                      <SectionIcon className="w-4 h-4 flex-shrink-0" />
                    )}
                    <span>{section.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto space-y-6">

            {/* Loading State */}
            {((currentMode === 'active' || currentMode === 'orders') ? isLoading : (currentMode === 'services' && queueLoading)) && (
              <div className="flex flex-col items-center justify-center py-12 text-text-muted">
                <div className="h-12 w-12 rounded-full border-2 border-primary-500/30 border-t-primary-500 animate-spin" />
                <p className="mt-4 text-sm">Loading...</p>
              </div>
            )}

            {/* Error State */}
            {error && (currentMode === 'active' || currentMode === 'orders') && (
              <div className="rounded-2xl border border-red-200 bg-red-50/80 p-6 text-center shadow-sm shadow-black/5">
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <p className="text-red-600 font-medium">Error loading orders</p>
                <Button onClick={() => refetch()} className="mt-4" variant="outline">
                  Try Again
                </Button>
              </div>
            )}

            {/* ==================== ACTIVE MODE - NEW DASHBOARD VIEW ==================== */}
            {currentMode === 'active' && !useLegacyView && (
              <div className="h-[calc(100vh-10rem)] -mx-4 sm:-mx-6 lg:-mx-8 -mb-4 sm:-mb-6 lg:-mb-8">
                <DashboardShell
                  filters={dashboard.filters}
                  countsByStage={dashboard.countsByStage}
                  totalItems={dashboard.total}
                  isLoading={dashboard.isLoading}
                  onFiltersChange={dashboard.setFilters}
                >
                  {dashboard.viewMode === 'table' ? (
                    <DashboardTableView
                      items={dashboard.items}
                      stages={dashboard.stages}
                      isLoading={dashboard.isLoading}
                      onItemClick={handleItemClick}
                      onStageChange={handleDashboardStageChange}
                      page={dashboard.page}
                      pageSize={dashboard.pageSize}
                      totalItems={dashboard.total}
                      totalPages={dashboard.totalPages}
                      onPageChange={dashboard.setPage}
                      onPageSizeChange={dashboard.setPageSize}
                    />
                  ) : dashboard.viewMode === 'board' ? (
                    <DashboardBoardView
                      items={dashboard.items}
                      stages={dashboard.stages}
                      countsByStage={dashboard.countsByStage}
                      isLoading={dashboard.isLoading}
                      onItemClick={handleItemClick}
                      onStageChange={handleDashboardStageChange}
                    />
                  ) : (
                    <DashboardFloorView
                      items={dashboard.items}
                      stages={dashboard.stages}
                      isLoading={dashboard.isLoading}
                      onItemClick={handleItemClick}
                      onStageChange={handleDashboardStageChange}
                    />
                  )}
                </DashboardShell>
              </div>
            )}

            {/* ==================== ACTIVE MODE - LEGACY CARD VIEW ==================== */}
            {currentMode === 'active' && useLegacyView && (
          <>
            {!isLoading && !queueLoading && !error && activeOrders.length === 0 && activeServices.length === 0 && (
              <div className="rounded-2xl border border-border bg-surface/80 p-10 text-center shadow-sm shadow-black/5">
                <CheckCircle className="h-16 w-16 mx-auto text-emerald-400 mb-4" />
                <h2 className="text-xl font-semibold mb-2">All caught up!</h2>
                <p className="text-text-muted">No active orders or services at the moment.</p>
              </div>
            )}
            {!isLoading && !error && (activeOrders.length > 0 || activeServices.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
                {/* Active Orders */}
                {activeOrders.map((order: any) => {
                  const config = statusConfig[order.status as keyof typeof statusConfig];
                  const StatusIcon = config?.icon || Clock;
                  const isProcessing = processingOrder === order.id;
                  return (
                    <div key={order.id} className={cn('rounded-2xl border-2 p-6 shadow-sm hover:shadow-md transition-all bg-surface/80', config?.color.split(' ')[2] || 'border-border')}>
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={cn('p-2 rounded-lg', config?.color.split(' ')[0] || 'bg-muted')}><StatusIcon className="w-5 h-5" /></div>
                          <div><h3 className="font-semibold text-lg">Order #{order.order_number || order.id}</h3><p className="text-sm text-text-muted">{order.order_type}</p></div>
                        </div>
                        <span className={cn('px-3 py-1 rounded-full text-xs font-semibold border bg-background/80', config?.color || '')}>{config?.label || order.status}</span>
                      </div>
                      <div className="space-y-2 mb-4 text-sm">
                        <div className="flex justify-between"><span className="text-text-muted">Customer:</span><span className="font-medium">{order.customer_name || order.user_name || 'Guest'}</span></div>
                        <div className="flex justify-between"><span className="text-text-muted">Subtotal:</span><span className="font-medium">${(order.subtotal || 0).toFixed(2)}</span></div>
                        {order.tax_amount > 0 && (<div className="flex justify-between"><span className="text-text-muted">Tax:</span><span className="font-medium">${order.tax_amount.toFixed(2)}</span></div>)}
                        {order.discount_amount > 0 && (<div className="flex justify-between"><span className="text-text-muted">Discount:</span><span className="font-medium text-green-600">-${order.discount_amount.toFixed(2)}</span></div>)}
                        <div className="flex justify-between border-t border-border pt-1"><span className="text-text-muted font-medium">Total:</span><span className="font-bold">${(order.final_amount || order.total_amount || 0).toFixed(2)}</span></div>
                        <div className="flex justify-between"><span className="text-text-muted">Items:</span><span className="font-medium">{order.items?.length || 0}</span></div>
                        <div className="flex justify-between"><span className="text-text-muted">Time:</span><span className="font-medium">{new Date(order.created_at).toLocaleTimeString()}</span></div>
                        {order.placed_by && (
                          <div className="flex justify-between items-center">
                            <span className="text-text-muted">Source:</span>
                            <span className={cn(
                              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                              order.placed_by === 'staff' ? "bg-purple-100 text-purple-700" : "bg-green-100 text-green-700"
                            )}>
                              {order.placed_by === 'staff' ? <Briefcase className="w-3 h-3" /> : <User className="w-3 h-3" />}
                              {order.placed_by === 'staff' ? 'Staff' : 'Customer'}
                            </span>
                          </div>
                        )}
                      </div>
                      {order.items && order.items.length > 0 && (
                        <div className="mb-4 p-3 rounded-xl bg-muted/60">
                          <p className="text-xs font-semibold text-text-muted mb-2">Items:</p>
                          <div className="space-y-1">{order.items.map((item: any, idx: number) => (<div key={idx} className="flex justify-between text-xs"><span>{item.quantity}x {item.item_name || `Item #${item.item_id}`}</span><span className="font-medium">${(item.total_price || 0).toFixed(2)}</span></div>))}</div>
                        </div>
                      )}
                      <div className="flex gap-2 flex-wrap">
                        {/* Show Verify PIN button for orders with completion_pin that are ready */}
                        {order.completion_pin && order.status === 'ready' && (
                          <Button
                            onClick={() => {
                              setOrderToVerify({
                                id: order.id,
                                orderNumber: order.order_number || String(order.id),
                                customerName: order.customer_name || order.user_name,
                              });
                              setShowPinVerifyModal(true);
                            }}
                            disabled={isProcessing}
                            size="sm"
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                          >
                            <ShieldCheck className="w-4 h-4 mr-1" />
                            Verify PIN
                          </Button>
                        )}
                        {config?.nextStatus && !order.completion_pin && (<Button onClick={() => handleStatusUpdate(order.id, config.nextStatus!)} disabled={isProcessing} className="flex-1" size="sm">{isProcessing ? 'Processing...' : config.nextLabel}</Button>)}
                        {config?.nextStatus && order.completion_pin && order.status !== 'ready' && (<Button onClick={() => handleStatusUpdate(order.id, config.nextStatus!)} disabled={isProcessing} className="flex-1" size="sm">{isProcessing ? 'Processing...' : config.nextLabel}</Button>)}
                        <Button onClick={() => handleCancelOrder(order.id)} disabled={isProcessing} variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">Cancel</Button>
                      </div>
                    </div>
                  );
                })}
                {/* Active Services */}
                {activeServices.map((entry: any) => {
                  const statusColors: Record<string, string> = {
                    waiting: 'border-yellow-300 bg-yellow-50',
                    called: 'border-orange-300 bg-orange-50',
                    serving: 'border-blue-300 bg-blue-50',
                  };
                  const statusLabels: Record<string, string> = {
                    waiting: 'Waiting',
                    called: 'Called',
                    serving: 'In Progress',
                  };
                  const isProcessing = processingService === entry.id;
                  return (
                    <div
                      key={`service-${entry.id}`}
                      className={cn(
                        "rounded-2xl border-2 p-6 shadow-sm hover:shadow-md transition-all",
                        statusColors[entry.status] || 'border-border bg-surface'
                      )}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-purple-100">
                            <Briefcase className="w-5 h-5 text-purple-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg">Service #{entry.token_number}</h3>
                            <p className="text-sm text-text-muted">Service</p>
                          </div>
                        </div>
                        <span className={cn(
                          'px-3 py-1 rounded-full text-xs font-semibold',
                          entry.status === 'waiting' ? 'bg-yellow-100 text-yellow-800 border border-yellow-300' :
                          entry.status === 'called' ? 'bg-orange-100 text-orange-800 border border-orange-300' :
                          'bg-blue-100 text-blue-800 border border-blue-300'
                        )}>
                          {statusLabels[entry.status] || entry.status}
                        </span>
                      </div>
                      <div className="space-y-2 mb-4 text-sm">
                        <div className="flex justify-between">
                          <span className="text-text-muted">Customer:</span>
                          <span className="font-medium">{entry.customer_name || 'Guest'}</span>
                        </div>
                        {entry.party_size && (
                          <div className="flex justify-between">
                            <span className="text-text-muted">Party Size:</span>
                            <span className="font-medium">{entry.party_size}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-text-muted">Joined:</span>
                          <span className="font-medium">{new Date(entry.joined_at || entry.created_at).toLocaleTimeString()}</span>
                        </div>
                        {entry.notes && (
                          <div className="flex justify-between">
                            <span className="text-text-muted">Notes:</span>
                            <span className="font-medium truncate max-w-[150px]">{entry.notes}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        {entry.status === 'waiting' && (
                          <Button
                            onClick={() => handleServiceAction(entry.id, 'serving')}
                            disabled={isProcessing}
                            size="sm"
                            className="flex-1"
                          >
                            <Zap className="w-4 h-4 mr-1" />
                            {isProcessing ? 'Processing...' : 'Start'}
                          </Button>
                        )}
                        {entry.status === 'serving' && (
                          <Button
                            onClick={() => handleServiceAction(entry.id, 'completed')}
                            disabled={isProcessing}
                            size="sm"
                            className="flex-1 bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            {isProcessing ? 'Processing...' : 'Complete'}
                          </Button>
                        )}
                        <Button
                          onClick={() => handleServiceAction(entry.id, 'cancelled')}
                          disabled={isProcessing}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

            {/* ==================== ORDERS MODE - NEW DASHBOARD VIEW ==================== */}
            {currentMode === 'orders' && !useLegacyView && (
              <div className="h-[calc(100vh-10rem)] -mx-4 sm:-mx-6 lg:-mx-8 -mb-4 sm:-mb-6 lg:-mb-8">
                <DashboardShell
                  filters={dashboard.filters}
                  countsByStage={dashboard.countsByStage}
                  totalItems={dashboard.total}
                  isLoading={dashboard.isLoading}
                  onFiltersChange={dashboard.setFilters}
                >
                  {dashboard.viewMode === 'table' ? (
                    <DashboardTableView
                      items={dashboard.items}
                      stages={dashboard.stages}
                      isLoading={dashboard.isLoading}
                      onItemClick={handleItemClick}
                      onStageChange={handleDashboardStageChange}
                      page={dashboard.page}
                      pageSize={dashboard.pageSize}
                      totalItems={dashboard.total}
                      totalPages={dashboard.totalPages}
                      onPageChange={dashboard.setPage}
                      onPageSizeChange={dashboard.setPageSize}
                    />
                  ) : dashboard.viewMode === 'board' ? (
                    <DashboardBoardView
                      items={dashboard.items}
                      stages={dashboard.stages}
                      countsByStage={dashboard.countsByStage}
                      isLoading={dashboard.isLoading}
                      onItemClick={handleItemClick}
                      onStageChange={handleDashboardStageChange}
                    />
                  ) : (
                    <DashboardFloorView
                      items={dashboard.items}
                      stages={dashboard.stages}
                      isLoading={dashboard.isLoading}
                      onItemClick={handleItemClick}
                      onStageChange={handleDashboardStageChange}
                    />
                  )}
                </DashboardShell>
              </div>
            )}

            {/* ==================== ORDERS MODE - LEGACY VIEW ==================== */}
            {currentMode === 'orders' && useLegacyView && (
          <>
            {/* Stats Cards */}
            {orderStats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="rounded-xl border border-border bg-surface p-4"><div className="flex items-center gap-2 text-text-muted mb-1"><ShoppingBag className="h-4 w-4" /><span className="text-xs font-medium">Total</span></div><p className="text-2xl font-bold">{orderStats.total_orders || 0}</p></div>
                <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4"><div className="flex items-center gap-2 text-yellow-700 mb-1"><Clock className="h-4 w-4" /><span className="text-xs font-medium">Pending</span></div><p className="text-2xl font-bold text-yellow-800">{orderStats.pending_orders || 0}</p></div>
                <div className="rounded-xl border border-green-200 bg-green-50 p-4"><div className="flex items-center gap-2 text-green-700 mb-1"><CheckCircle className="h-4 w-4" /><span className="text-xs font-medium">Completed</span></div><p className="text-2xl font-bold text-green-800">{orderStats.completed_orders || 0}</p></div>
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4"><div className="flex items-center gap-2 text-primary mb-1"><DollarSign className="h-4 w-4" /><span className="text-xs font-medium">Revenue</span></div><p className="text-2xl font-bold text-primary">${(orderStats.total_revenue || 0).toFixed(2)}</p></div>
              </div>
            )}
            {/* Filters */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                  <input type="text" placeholder="Search orders..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                </div>
                <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className="gap-2"><Filter className="h-4 w-4" />Filters{showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</Button>
              </div>
              {showFilters && (
                <div className="p-4 rounded-xl border border-border bg-surface/50 space-y-4">
                  <div><label className="text-xs font-medium text-text-muted mb-2 block">Date Range</label><div className="flex flex-wrap gap-2">{[{ value: 'today', label: 'Today' }, { value: 'week', label: 'Last 7 Days' }, { value: 'month', label: 'Last 30 Days' }, { value: 'all', label: 'All Time' }].map((opt) => (<button key={opt.value} onClick={() => setDateRange(opt.value as any)} className={cn('px-3 py-1.5 rounded-lg text-sm font-medium transition-colors', dateRange === opt.value ? 'bg-primary text-white' : 'bg-muted hover:bg-muted/80 text-text')}>{opt.label}</button>))}</div></div>
                </div>
              )}
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'pending', label: 'Pending' }, { value: 'confirmed', label: 'Confirmed' }, { value: 'preparing', label: 'Preparing' }, { value: 'ready', label: 'Ready' }, { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled' }].map((tab) => (<button key={tab.value} onClick={() => setStatusFilter(tab.value as StatusFilter)} className={cn('px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors', statusFilter === tab.value ? 'bg-primary text-white shadow-sm' : 'bg-muted hover:bg-muted/80 text-text')}>{tab.label}</button>))}
              </div>
            </div>
            {/* Orders List */}
            {!isLoading && !error && filteredOrders.length === 0 && (
              <div className="rounded-2xl border border-border bg-surface p-10 text-center"><ShoppingBag className="h-16 w-16 mx-auto text-text-muted/50 mb-4" /><h2 className="text-xl font-semibold mb-2">No orders found</h2><p className="text-text-muted">{searchQuery || statusFilter !== 'all' ? 'Try adjusting your filters' : 'Orders will appear here'}</p></div>
            )}
            {!isLoading && !error && filteredOrders.length > 0 && (
              <div className="space-y-3">
                {filteredOrders.map((order: any) => {
                  const config = statusConfig[order.status as keyof typeof statusConfig];
                  const StatusIcon = config?.icon || Clock;
                  const isExpanded = expandedOrder === order.id;
                  const isProcessing = processingOrder === order.id;
                  return (
                    <div key={order.id} className={cn('rounded-2xl border-2 overflow-hidden transition-all', config?.color.split(' ')[2] || 'border-border', isExpanded ? 'shadow-lg' : 'shadow-sm hover:shadow-md')}>
                      <div className={cn('p-4 cursor-pointer', config?.bgColor || 'bg-surface')} onClick={() => setExpandedOrder(isExpanded ? null : order.id)}>
                        <div className="flex items-center gap-4">
                          <div className={cn('p-2.5 rounded-xl', config?.color.split(' ')[0] || 'bg-muted')}><StatusIcon className="w-5 h-5" /></div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-semibold">Order #{order.order_number || order.id}</h3>
                              <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-semibold border', config?.color || '')}>{config?.label || order.status}</span>
                              {order.placed_by && (
                                <span className={cn(
                                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                                  order.placed_by === 'staff' ? "bg-purple-100 text-purple-700" : "bg-green-100 text-green-700"
                                )}>
                                  {order.placed_by === 'staff' ? <Briefcase className="w-3 h-3" /> : <User className="w-3 h-3" />}
                                  {order.placed_by === 'staff' ? 'Staff' : 'Customer'}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-sm text-text-muted mt-1"><span className="flex items-center gap-1"><User className="h-3 w-3" />{order.customer_name || order.user_name || 'Guest'}</span><span>•</span><span>{new Date(order.created_at).toLocaleString()}</span></div>
                          </div>
                          <div className="text-right"><p className="font-bold text-lg">${(order.final_amount || order.total_amount || 0).toFixed(2)}</p><p className="text-xs text-text-muted">{order.items?.length || 0} items</p></div>
                          <div className="pl-2">{isExpanded ? <ChevronUp className="h-5 w-5 text-text-muted" /> : <ChevronDown className="h-5 w-5 text-text-muted" />}</div>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="border-t border-border bg-surface p-4 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="flex items-center gap-2"><User className="h-4 w-4 text-text-muted" /><div><p className="text-xs text-text-muted">Customer</p><p className="font-medium">{order.customer_name || order.user_name || 'Guest'}</p></div></div>
                            {order.customer_phone && <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-text-muted" /><div><p className="text-xs text-text-muted">Phone</p><p className="font-medium">{order.customer_phone}</p></div></div>}
                            {order.customer_email && <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-text-muted" /><div><p className="text-xs text-text-muted">Email</p><p className="font-medium">{order.customer_email}</p></div></div>}
                          </div>
                          {order.items && order.items.length > 0 && (
                            <div className="rounded-xl bg-muted/50 p-4">
                              <p className="text-xs font-semibold text-text-muted mb-3">Order Items</p>
                              <div className="space-y-2">
                                {order.items.map((item: any, idx: number) => (<div key={idx} className="flex justify-between text-sm"><span>{item.quantity}x {item.item_name || item.product_name || `Item #${item.item_id || item.product_id}`}</span><span className="font-medium">${(item.total_price || item.unit_price * item.quantity || 0).toFixed(2)}</span></div>))}
                                <div className="border-t border-border pt-2 mt-2 space-y-1">
                                  <div className="flex justify-between text-sm"><span className="text-text-muted">Subtotal</span><span>${(order.subtotal || 0).toFixed(2)}</span></div>
                                  {order.tax_amount > 0 && <div className="flex justify-between text-sm"><span className="text-text-muted">Tax</span><span>${order.tax_amount.toFixed(2)}</span></div>}
                                  {order.discount_amount > 0 && <div className="flex justify-between text-sm"><span className="text-text-muted">Discount</span><span className="text-green-600">-${order.discount_amount.toFixed(2)}</span></div>}
                                  <div className="flex justify-between font-semibold pt-1 border-t border-border"><span>Total</span><span>${(order.final_amount || order.total_amount || 0).toFixed(2)}</span></div>
                                </div>
                              </div>
                            </div>
                          )}
                          {order.notes && <div className="rounded-xl bg-yellow-50 border border-yellow-200 p-3"><p className="text-xs font-semibold text-yellow-700 mb-1">Notes</p><p className="text-sm text-yellow-800">{order.notes}</p></div>}
                          <div className="flex flex-wrap gap-2 pt-2">
                            {config?.nextStatus && <Button onClick={() => handleStatusUpdate(order.id, config.nextStatus!)} disabled={isProcessing} size="sm">{isProcessing ? 'Processing...' : config.nextLabel}</Button>}
                            {!['completed', 'cancelled'].includes(order.status) && <Button onClick={() => handleCancelOrder(order.id)} disabled={isProcessing} variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">Cancel Order</Button>}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {!isLoading && filteredOrders.length > 0 && <p className="text-center text-sm text-text-muted">Showing {filteredOrders.length} of {allOrders.length} orders</p>}
          </>
        )}

            {/* ==================== SERVICES MODE - NEW DASHBOARD VIEW ==================== */}
            {currentMode === 'services' && !useLegacyView && (
              <div className="h-[calc(100vh-10rem)] -mx-4 sm:-mx-6 lg:-mx-8 -mb-4 sm:-mb-6 lg:-mb-8">
                <DashboardShell
                  filters={dashboard.filters}
                  countsByStage={dashboard.countsByStage}
                  totalItems={dashboard.total}
                  isLoading={dashboard.isLoading}
                  onFiltersChange={dashboard.setFilters}
                >
                  {dashboard.viewMode === 'table' ? (
                    <DashboardTableView
                      items={dashboard.items}
                      stages={dashboard.stages}
                      isLoading={dashboard.isLoading}
                      onItemClick={handleItemClick}
                      onStageChange={handleDashboardStageChange}
                      page={dashboard.page}
                      pageSize={dashboard.pageSize}
                      totalItems={dashboard.total}
                      totalPages={dashboard.totalPages}
                      onPageChange={dashboard.setPage}
                      onPageSizeChange={dashboard.setPageSize}
                    />
                  ) : dashboard.viewMode === 'board' ? (
                    <DashboardBoardView
                      items={dashboard.items}
                      stages={dashboard.stages}
                      countsByStage={dashboard.countsByStage}
                      isLoading={dashboard.isLoading}
                      onItemClick={handleItemClick}
                      onStageChange={handleDashboardStageChange}
                    />
                  ) : (
                    <DashboardFloorView
                      items={dashboard.items}
                      stages={dashboard.stages}
                      isLoading={dashboard.isLoading}
                      onItemClick={handleItemClick}
                      onStageChange={handleDashboardStageChange}
                    />
                  )}
                </DashboardShell>
              </div>
            )}

            {/* ==================== SERVICES MODE - LEGACY VIEW ==================== */}
            {currentMode === 'services' && useLegacyView && (
          <>
            {/* Empty State */}
            {!queueLoading && serviceEntries.length === 0 && (
              <div className="rounded-2xl border border-border bg-surface/80 p-10 text-center shadow-sm shadow-black/5">
                <Briefcase className="h-16 w-16 mx-auto text-purple-400 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No active services</h2>
                <p className="text-text-muted">Service appointments will appear here.</p>
                <Button onClick={() => setShowVisitModal(true)} className="mt-4">
                  <Plus className="w-4 h-4 mr-1" />
                  Create Service
                </Button>
              </div>
            )}

            {/* Service Entries (from queue with queue_type='service') */}
            {!queueLoading && serviceEntries.length > 0 && (
              <div className="space-y-3">
                {serviceEntries.map((entry: any) => {
                  const statusColors: Record<string, string> = {
                    waiting: 'border-yellow-300 bg-yellow-50',
                    called: 'border-orange-300 bg-orange-50',
                    serving: 'border-blue-300 bg-blue-50',
                    completed: 'border-green-300 bg-green-50',
                    cancelled: 'border-red-300 bg-red-50',
                    no_show: 'border-gray-300 bg-gray-50',
                  };
                  const statusLabels: Record<string, string> = {
                    waiting: 'Waiting',
                    called: 'Called',
                    serving: 'In Progress',
                    completed: 'Completed',
                    cancelled: 'Cancelled',
                    no_show: 'No Show',
                  };

                  return (
                    <div
                      key={entry.id}
                      className={cn(
                        "rounded-xl border-2 p-4 transition-all",
                        statusColors[entry.status] || 'border-border bg-surface'
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                          <Briefcase className="w-6 h-6 text-purple-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold truncate">{entry.customer_name || 'Guest'}</p>
                            <span className="text-sm text-primary font-mono">#{entry.token_number}</span>
                            <span className={cn(
                              "px-2 py-0.5 text-xs font-medium rounded-full",
                              entry.status === 'serving' ? 'bg-blue-500 text-white' :
                              entry.status === 'completed' ? 'bg-green-500 text-white' :
                              entry.status === 'cancelled' ? 'bg-red-500 text-white' :
                              entry.status === 'called' ? 'bg-orange-500 text-white' :
                              'bg-yellow-500 text-white'
                            )}>
                              {statusLabels[entry.status] || entry.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-sm text-text-muted mt-1">
                            {entry.notes && (
                              <span className="truncate max-w-[200px]">{entry.notes}</span>
                            )}
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(entry.joined_at || entry.created_at).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {entry.status === 'waiting' && (
                            <Button
                              size="sm"
                              onClick={() => handleServeEntry(entry.id)}
                              disabled={processingQueue === entry.id}
                            >
                              {processingQueue === entry.id ? (
                                <span className="animate-spin">⏳</span>
                              ) : (
                                <UserCheck className="w-4 h-4 mr-1" />
                              )}
                              Start
                            </Button>
                          )}
                          {entry.status === 'serving' && (
                            <>
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => handleCompleteService(entry.id)}
                                disabled={processingService === entry.id}
                              >
                                {processingService === entry.id ? (
                                  <span className="animate-spin">⏳</span>
                                ) : (
                                  <CheckCircle className="w-4 h-4 mr-1" />
                                )}
                                Complete
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-600 hover:bg-red-50"
                                onClick={() => handleCancelService(entry.id)}
                                disabled={processingService === entry.id}
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                          {entry.status === 'completed' && (
                            <span className="flex items-center gap-1 text-green-600 text-sm font-medium">
                              <CheckCircle className="w-4 h-4" />
                              Done
                            </span>
                          )}
                          {entry.status === 'cancelled' && (
                            <span className="flex items-center gap-1 text-red-600 text-sm font-medium">
                              <XCircle className="w-4 h-4" />
                              Cancelled
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showVisitModal && businessId && (
        <CreateVisitModal
          businessId={businessId}
          branchId={branchId || undefined}
          onClose={() => setShowVisitModal(false)}
          onSuccess={() => {
            refetch();
            refetchQueue();
          }}
        />
      )}
      {showQueueModal && businessId && (
        <CreateQueueEntryModal
          businessId={businessId}
          branchId={branchId || undefined}
          onClose={() => setShowQueueModal(false)}
          onSuccess={() => refetchQueue()}
        />
      )}
      {showOrderModal && businessId && (
        <CreateVisitModal
          businessId={businessId}
          branchId={branchId || undefined}
          onClose={() => setShowOrderModal(false)}
          onSuccess={() => {
            refetch();
            refetchQueue();
          }}
          initialType="order"
        />
      )}
      {showServiceModal && businessId && (
        <CreateVisitModal
          businessId={businessId}
          branchId={branchId || undefined}
          onClose={() => setShowServiceModal(false)}
          onSuccess={() => {
            refetch();
            refetchQueue();
          }}
          initialType="service"
        />
      )}
      {showPinVerifyModal && orderToVerify && (
        <VerifyCompletionPinModal
          itemId={orderToVerify.id}
          itemNumber={orderToVerify.orderNumber}
          itemType="order"
          customerName={orderToVerify.customerName}
          onClose={() => {
            setShowPinVerifyModal(false);
            setOrderToVerify(null);
          }}
          onSuccess={() => {
            setShowPinVerifyModal(false);
            setOrderToVerify(null);
            refetch();
          }}
        />
      )}

      {/* Item Detail Panel */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setSelectedItem(null)}>
          <div className="bg-surface rounded-2xl shadow-xl max-w-lg w-full mx-4 max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center',
                  selectedItem.type === 'order' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'
                )}>
                  {selectedItem.type === 'order' ? <ShoppingBag className="w-5 h-5" /> : <User className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{selectedItem.code}</h3>
                  <p className="text-sm text-text-muted capitalize">{selectedItem.type}</p>
                </div>
              </div>
              <button onClick={() => setSelectedItem(null)} className="p-2 hover:bg-muted rounded-lg transition-colors">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              {/* Customer Info */}
              {selectedItem.customerName && (
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <User className="w-5 h-5 text-text-muted" />
                  <div>
                    <p className="font-medium">{selectedItem.customerName}</p>
                    {selectedItem.customerPhone && (
                      <p className="text-sm text-text-muted flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {selectedItem.customerPhone}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Status */}
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <span className="text-text-muted">Status</span>
                <span className={cn(
                  'px-3 py-1 rounded-full text-sm font-medium',
                  selectedItem.stageId === 'completed' ? 'bg-green-100 text-green-700' :
                  selectedItem.stageId === 'cancelled' ? 'bg-red-100 text-red-700' :
                  selectedItem.stageId === 'serving' || selectedItem.stageId === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                  'bg-amber-100 text-amber-700'
                )}>
                  {selectedItem.stageId.replace('_', ' ')}
                </span>
              </div>

              {/* Order Details */}
              {selectedItem.type === 'order' && (
                <>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="text-text-muted">Items</span>
                    <span className="font-medium">{selectedItem.itemsCount || 0} items</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="text-text-muted">Total</span>
                    <span className="font-semibold text-lg">
                      {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(selectedItem.totalAmount || 0)}
                    </span>
                  </div>
                </>
              )}

              {/* Service Details */}
              {selectedItem.type === 'service' && selectedItem.partySize && (
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-text-muted">Party Size</span>
                  <span className="font-medium">{selectedItem.partySize} people</span>
                </div>
              )}

              {/* Created Time */}
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <span className="text-text-muted">Created</span>
                <span className="font-medium">{new Date(selectedItem.createdAt).toLocaleString()}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="p-4 border-t border-border flex gap-2">
              {(() => {
                const currentStage = dashboard.stages.find(s => s.id === selectedItem.stageId);
                const nextStages = currentStage?.nextStages || [];
                return (
                  <>
                    {nextStages.map(ns => (
                      <Button
                        key={ns.id}
                        onClick={() => {
                          handleDashboardStageChange(selectedItem, ns.id);
                          setSelectedItem(null);
                        }}
                        className={cn(
                          ns.id === 'completed' || ns.id === 'done' || ns.id === 'ready' ? 'bg-green-600 hover:bg-green-700' :
                          ns.id === 'serving' || ns.id === 'in_progress' ? 'bg-blue-600 hover:bg-blue-700' :
                          'bg-primary-600 hover:bg-primary-700'
                        )}
                      >
                        {ns.label}
                      </Button>
                    ))}
                    {selectedItem.stageId !== 'cancelled' && selectedItem.stageId !== 'completed' && (
                      <Button
                        variant="outline"
                        className="text-red-600 border-red-200 hover:bg-red-50"
                        onClick={() => {
                          handleDashboardStageChange(selectedItem, 'cancelled');
                          setSelectedItem(null);
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/**
 * Live Page - Wrapped with Suspense for useSearchParams
 */
export default function LivePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-12 w-12 rounded-full border-2 border-primary-500/30 border-t-primary-500 animate-spin" />
      </div>
    }>
      <LivePageContent />
    </Suspense>
  );
}
