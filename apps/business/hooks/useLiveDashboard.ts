'use client';

/**
 * Live Dashboard Hook
 * Unified hook for managing the live dashboard with:
 * - Filter state management
 * - Paginated data fetching
 * - Stage-based counts
 * - Real-time updates
 * - Optimistic updates for stage transitions
 */

import { useState, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, useRouter } from 'next/navigation';
import { apiClient } from '@mot/api-client';

// ============================================
// Types
// ============================================

export type ItemType = 'all' | 'order' | 'service' | 'booking';
export type ViewMode = 'table' | 'board' | 'floor';
export type TimeRange = 'today' | 'shift' | 'last2h' | 'week' | 'all';

export interface WorkItem {
  id: number;
  type: 'order' | 'service' | 'booking';
  code: string; // order_number or token_number or confirmation_code
  stageId: string;
  stageName: string;
  stageColor?: string;
  createdAt: string;
  updatedAt: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  source: 'staff' | 'customer' | 'kiosk';
  branchId?: number;
  assignedTo?: number;
  assignedToName?: string;
  // Order-specific
  orderType?: string;
  subtotal?: number;
  taxAmount?: number;
  discountAmount?: number;
  totalAmount?: number;
  itemsCount?: number;
  items?: WorkItemDetail[];
  notes?: string;
  // Service-specific
  partySize?: number;
  estimatedWaitTime?: number;
  // PIN verification
  completionPin?: string;
  pinVerified?: boolean;
  // Station assignment (for floor view)
  stationId?: number;
  stationLabel?: string;
  stationKind?: string;
  stationPosX?: number;
  stationPosY?: number;
  stationWidth?: number;
  stationHeight?: number;
  // Booking/Schedule-specific
  showId?: number;
  showName?: string;
  scheduledStartAt?: string;
  scheduledEndAt?: string;
  bookingDate?: string;
}

export interface WorkItemDetail {
  id: number;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface StageCount {
  stageId: string;
  stageName: string;
  stageColor?: string;
  count: number;
  isInitial?: boolean;
  isFinal?: boolean;
  isCancelled?: boolean;
  sortOrder: number;
}

export interface DashboardFilters {
  tab: 'active' | 'orders' | 'services';
  type: ItemType;
  stageIds: string[];
  branchId?: number;
  timeRange: TimeRange;
  search: string;
  viewMode: ViewMode;
  page: number;
  pageSize: number;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  showDelayed?: boolean;
  showHighPriority?: boolean;
  assignedToMe?: boolean;
}

export interface DashboardData {
  items: WorkItem[];
  total: number;
  page: number;
  pageSize: number;
  countsByStage: StageCount[];
}

export interface StageDefinition {
  id: string;
  name: string;
  color: string;
  icon?: string;
  isInitial: boolean;
  isFinal: boolean;
  isCancelled: boolean;
  sortOrder: number;
  nextStages: { id: string; name: string; label: string }[];
}

// Default stage definitions (fallback when no custom stages)
export const DEFAULT_ORDER_STAGES: StageDefinition[] = [
  { id: 'pending', name: 'Pending', color: '#FEF3C7', isInitial: true, isFinal: false, isCancelled: false, sortOrder: 0, nextStages: [{ id: 'confirmed', name: 'Confirmed', label: 'Confirm' }] },
  { id: 'confirmed', name: 'Confirmed', color: '#DBEAFE', isInitial: false, isFinal: false, isCancelled: false, sortOrder: 1, nextStages: [{ id: 'preparing', name: 'Preparing', label: 'Start Preparing' }] },
  { id: 'preparing', name: 'Preparing', color: '#E9D5FF', isInitial: false, isFinal: false, isCancelled: false, sortOrder: 2, nextStages: [{ id: 'ready', name: 'Ready', label: 'Mark Ready' }] },
  { id: 'ready', name: 'Ready', color: '#D1FAE5', isInitial: false, isFinal: false, isCancelled: false, sortOrder: 3, nextStages: [{ id: 'completed', name: 'Completed', label: 'Complete' }] },
  { id: 'completed', name: 'Completed', color: '#F3F4F6', isInitial: false, isFinal: true, isCancelled: false, sortOrder: 4, nextStages: [] },
  { id: 'cancelled', name: 'Cancelled', color: '#FEE2E2', isInitial: false, isFinal: true, isCancelled: true, sortOrder: 5, nextStages: [] },
];

export const DEFAULT_SERVICE_STAGES: StageDefinition[] = [
  { id: 'waiting', name: 'Waiting', color: '#FEF3C7', isInitial: true, isFinal: false, isCancelled: false, sortOrder: 0, nextStages: [{ id: 'serving', name: 'In Progress', label: 'Start' }] },
  { id: 'called', name: 'Called', color: '#FFEDD5', isInitial: false, isFinal: false, isCancelled: false, sortOrder: 1, nextStages: [{ id: 'serving', name: 'In Progress', label: 'Start' }] },
  { id: 'serving', name: 'In Progress', color: '#DBEAFE', isInitial: false, isFinal: false, isCancelled: false, sortOrder: 2, nextStages: [{ id: 'completed', name: 'Completed', label: 'Complete' }] },
  { id: 'completed', name: 'Completed', color: '#D1FAE5', isInitial: false, isFinal: true, isCancelled: false, sortOrder: 3, nextStages: [] },
  { id: 'cancelled', name: 'Cancelled', color: '#FEE2E2', isInitial: false, isFinal: true, isCancelled: true, sortOrder: 4, nextStages: [] },
  { id: 'no_show', name: 'No Show', color: '#F3F4F6', isInitial: false, isFinal: true, isCancelled: false, sortOrder: 5, nextStages: [] },
];

// Query keys
export const liveDashboardKeys = {
  all: ['liveDashboard'] as const,
  items: (businessId: number, filters: Partial<DashboardFilters>) =>
    [...liveDashboardKeys.all, 'items', businessId, filters] as const,
  counts: (businessId: number, filters: Partial<DashboardFilters>) =>
    [...liveDashboardKeys.all, 'counts', businessId, filters] as const,
  stages: (businessId: number, type: ItemType) =>
    [...liveDashboardKeys.all, 'stages', businessId, type] as const,
};

// ============================================
// API Functions
// ============================================

const liveDashboardApi = {
  /**
   * Fetch work items with pagination and filters
   * This combines orders and queue entries into a unified WorkItem format
   */
  getItems: async (
    businessId: number,
    filters: Partial<DashboardFilters>
  ): Promise<DashboardData> => {
    console.log('[useLiveDashboard.getItems] START - businessId:', businessId, 'tab:', filters.tab, 'timeRange:', filters.timeRange);
    const items: WorkItem[] = [];
    const countsByStage: Map<string, StageCount> = new Map();

    // Determine what to fetch based on tab/type
    // 'active' tab shows both orders and services
    // 'orders' tab shows only orders, 'services' tab shows only services
    const fetchOrders = filters.tab === 'active' || filters.tab === 'orders';
    const fetchServices = filters.tab === 'active' || filters.tab === 'services';
    console.log('[useLiveDashboard.getItems] fetchOrders:', fetchOrders, 'fetchServices:', fetchServices);

    // Fetch orders
    if (fetchOrders) {
      try {
        console.log('[useLiveDashboard] Fetching orders for businessId:', businessId, 'filters:', filters);
        const ordersResponse = await apiClient.get<any>(`/biz/${businessId}/orders`, {
          params: { limit: 1000 }, // Get all for client-side filtering
        });
        console.log('[useLiveDashboard] Orders API response:', ordersResponse);
        // Handle both array response and { orders: [...] } response
        let orders: any[] = [];
        if (Array.isArray(ordersResponse)) {
          orders = ordersResponse;
        } else if (ordersResponse && typeof ordersResponse === 'object') {
          orders = ordersResponse.orders || ordersResponse.data || [];
        }
        console.log('[useLiveDashboard] Parsed orders count:', orders.length);

        orders.forEach((order: any) => {
          const stageId = order.status || 'pending';
          const workItem: WorkItem = {
            id: order.id,
            type: 'order',
            code: order.order_number || `ORD-${order.id}`,
            stageId,
            stageName: stageId.charAt(0).toUpperCase() + stageId.slice(1),
            createdAt: order.created_at,
            updatedAt: order.updated_at || order.created_at,
            customerName: order.customer_name || order.user_name,
            customerPhone: order.customer_phone,
            customerEmail: order.customer_email,
            source: order.placed_by || 'customer',
            branchId: order.branch_id,
            orderType: order.order_type,
            subtotal: order.subtotal,
            taxAmount: order.tax_amount,
            discountAmount: order.discount_amount,
            totalAmount: order.final_amount || order.total_amount,
            itemsCount: order.items?.length || 0,
            items: order.items?.map((item: any) => ({
              id: item.id || item.item_id,
              name: item.item_name || item.product_name || `Item #${item.item_id}`,
              quantity: item.quantity,
              unitPrice: item.unit_price,
              totalPrice: item.total_price,
            })),
            notes: order.notes,
            completionPin: order.completion_pin,
            pinVerified: !!order.pin_verified_at,
          };

          // Apply filters
          if (filters.tab === 'active' && ['completed', 'cancelled'].includes(stageId)) {
            return; // Skip completed/cancelled for active tab
          }
          if (filters.stageIds?.length && !filters.stageIds.includes(stageId)) {
            return;
          }
          if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            const matches =
              workItem.code.toLowerCase().includes(searchLower) ||
              workItem.customerName?.toLowerCase().includes(searchLower) ||
              workItem.customerPhone?.includes(searchLower);
            if (!matches) return;
          }
          if (filters.timeRange && filters.timeRange !== 'all') {
            const createdDate = new Date(workItem.createdAt);
            const now = new Date();
            if (filters.timeRange === 'today') {
              const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
              if (createdDate < startOfDay) return;
            } else if (filters.timeRange === 'last2h') {
              const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
              if (createdDate < twoHoursAgo) return;
            } else if (filters.timeRange === 'week') {
              const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
              if (createdDate < weekAgo) return;
            }
          }

          items.push(workItem);
        });

        // Build counts for orders - apply same filters as items for accurate counts
        DEFAULT_ORDER_STAGES.forEach(stage => {
          const existing = countsByStage.get(stage.id) || {
            stageId: stage.id,
            stageName: stage.name,
            stageColor: stage.color,
            count: 0,
            isInitial: stage.isInitial,
            isFinal: stage.isFinal,
            isCancelled: stage.isCancelled,
            sortOrder: stage.sortOrder,
          };
          countsByStage.set(stage.id, existing);
        });
        orders.forEach((order: any) => {
          const stageId = order.status || 'pending';

          // Apply time range filter for accurate counts
          if (filters.timeRange && filters.timeRange !== 'all') {
            const createdDate = new Date(order.created_at);
            const now = new Date();
            if (filters.timeRange === 'today') {
              const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
              if (createdDate < startOfDay) return;
            } else if (filters.timeRange === 'last2h') {
              const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
              if (createdDate < twoHoursAgo) return;
            } else if (filters.timeRange === 'week') {
              const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
              if (createdDate < weekAgo) return;
            }
          }

          const existing = countsByStage.get(stageId);
          if (existing) {
            existing.count++;
          }
        });
      } catch (err) {
        console.error('Failed to fetch orders:', err);
      }
    }

    // Fetch services (queue entries)
    if (fetchServices) {
      console.log('[useLiveDashboard] Fetching queue entries for businessId:', businessId);
      try {
        const queueResponse = await apiClient.get<any>(`/business/${businessId}/queue`);
        console.log('[useLiveDashboard] Queue API raw response:', queueResponse);
        // Handle both array response and { entries: [...] } response
        let entries: any[] = [];
        if (Array.isArray(queueResponse)) {
          entries = queueResponse;
        } else if (queueResponse && typeof queueResponse === 'object') {
          entries = queueResponse.entries || queueResponse.data || [];
        }
        console.log('[useLiveDashboard] Queue entries parsed:', entries.length, 'entries');
        const serviceEntries = entries.filter((e: any) => e.queue_type === 'service');
        console.log('[useLiveDashboard] Service entries after filter:', serviceEntries.length);

        serviceEntries.forEach((entry: any) => {
          const stageId = entry.status || 'waiting';
          console.log('[useLiveDashboard] Processing service entry:', entry.id, 'status:', stageId, 'entry:', entry);
          const workItem: WorkItem = {
            id: entry.id,
            type: 'service',
            code: entry.token_number || `SVC-${entry.id}`,
            stageId,
            stageName: stageId === 'serving' ? 'In Progress' : stageId.charAt(0).toUpperCase() + stageId.slice(1),
            createdAt: entry.joined_at || entry.created_at,
            updatedAt: entry.updated_at || entry.created_at,
            customerName: entry.customer_name,
            customerPhone: entry.customer_phone,
            customerEmail: entry.customer_email,
            source: entry.placed_by || 'customer',
            branchId: entry.branch_id,
            partySize: entry.party_size,
            estimatedWaitTime: entry.estimated_wait_time,
            notes: entry.notes,
          };

          // Apply filters
          if (filters.tab === 'active' && ['completed', 'cancelled', 'no_show'].includes(stageId)) {
            console.log('[useLiveDashboard] Entry', entry.id, 'filtered out by tab filter (completed/cancelled/no_show)');
            return;
          }
          if (filters.stageIds?.length && !filters.stageIds.includes(stageId)) {
            console.log('[useLiveDashboard] Entry', entry.id, 'filtered out by stageIds filter. stageId:', stageId, 'filters.stageIds:', filters.stageIds);
            return;
          }
          if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            const matches =
              workItem.code.toLowerCase().includes(searchLower) ||
              workItem.customerName?.toLowerCase().includes(searchLower) ||
              workItem.customerPhone?.includes(searchLower);
            if (!matches) {
              console.log('[useLiveDashboard] Entry', entry.id, 'filtered out by search filter');
              return;
            }
          }
          if (filters.timeRange && filters.timeRange !== 'all') {
            const createdDate = new Date(workItem.createdAt);
            const now = new Date();
            if (filters.timeRange === 'today') {
              const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
              if (createdDate < startOfDay) {
                console.log('[useLiveDashboard] Entry', entry.id, 'filtered out by timeRange=today filter. createdDate:', createdDate);
                return;
              }
            } else if (filters.timeRange === 'last2h') {
              const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
              if (createdDate < twoHoursAgo) {
                console.log('[useLiveDashboard] Entry', entry.id, 'filtered out by timeRange=last2h filter. createdDate:', createdDate);
                return;
              }
            } else if (filters.timeRange === 'week') {
              const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
              if (createdDate < weekAgo) {
                console.log('[useLiveDashboard] Entry', entry.id, 'filtered out by timeRange=week filter. createdDate:', createdDate);
                return;
              }
            }
          }

          console.log('[useLiveDashboard] Entry', entry.id, 'PASSED all filters, adding to items');
          items.push(workItem);
        });

        // Build counts for services - apply same filters as items for accurate counts
        DEFAULT_SERVICE_STAGES.forEach(stage => {
          const existing = countsByStage.get(stage.id) || {
            stageId: stage.id,
            stageName: stage.name,
            stageColor: stage.color,
            count: 0,
            isInitial: stage.isInitial,
            isFinal: stage.isFinal,
            isCancelled: stage.isCancelled,
            sortOrder: stage.sortOrder,
          };
          countsByStage.set(stage.id, existing);
        });
        serviceEntries.forEach((entry: any) => {
          const stageId = entry.status || 'waiting';

          // Apply time range filter for accurate counts
          if (filters.timeRange && filters.timeRange !== 'all') {
            const createdDate = new Date(entry.joined_at || entry.created_at);
            const now = new Date();
            if (filters.timeRange === 'today') {
              const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
              if (createdDate < startOfDay) return;
            } else if (filters.timeRange === 'last2h') {
              const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
              if (createdDate < twoHoursAgo) return;
            } else if (filters.timeRange === 'week') {
              const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
              if (createdDate < weekAgo) return;
            }
          }

          const existing = countsByStage.get(stageId);
          if (existing) {
            existing.count++;
          }
        });
      } catch (err) {
        console.error('Failed to fetch queue entries:', err);
      }
    }

    // Sort items by created date (newest first by default)
    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Paginate
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 50;
    const startIdx = (page - 1) * pageSize;
    const paginatedItems = items.slice(startIdx, startIdx + pageSize);

    // Convert counts map to array
    const countsArray = Array.from(countsByStage.values()).sort((a, b) => a.sortOrder - b.sortOrder);

    console.log('[useLiveDashboard] Final result - total items:', items.length, 'paginated:', paginatedItems.length, 'counts:', countsArray);

    return {
      items: paginatedItems,
      total: items.length,
      page,
      pageSize,
      countsByStage: countsArray,
    };
  },

  /**
   * Update order status
   */
  updateOrderStatus: async (orderId: number, status: string): Promise<void> => {
    await apiClient.patch(`/orders/${orderId}/status`, { status });
  },

  /**
   * Update queue entry status
   */
  updateQueueStatus: async (queueId: number, status: string): Promise<void> => {
    await apiClient.post(`/queue/${queueId}/status`, { status });
  },

  /**
   * Serve queue entry (start service)
   */
  serveQueueEntry: async (queueId: number): Promise<void> => {
    await apiClient.post(`/dashboard/queue/${queueId}/serve`, {});
  },
};

// ============================================
// Default Filter Values
// ============================================

const DEFAULT_FILTERS: DashboardFilters = {
  tab: 'active',
  type: 'all',
  stageIds: [],
  branchId: undefined,
  timeRange: 'all',  // Changed from 'today' to 'all' to show all entries during development
  search: '',
  viewMode: 'table',
  page: 1,
  pageSize: 50,
  sortBy: 'createdAt',
  sortDir: 'desc',
  showDelayed: false,
  showHighPriority: false,
  assignedToMe: false,
};

// ============================================
// Main Hook
// ============================================

export interface UseLiveDashboardOptions {
  businessId: number;
  branchId?: number;
  initialTab?: 'active' | 'orders' | 'services';
  enabled?: boolean;
}

export interface UseLiveDashboardReturn {
  // Data
  items: WorkItem[];
  total: number;
  countsByStage: StageCount[];
  stages: StageDefinition[];
  isLoading: boolean;
  isRefetching: boolean;
  error: Error | null;

  // Filters
  filters: DashboardFilters;
  setFilters: (filters: Partial<DashboardFilters>) => void;
  resetFilters: () => void;

  // Pagination
  page: number;
  pageSize: number;
  totalPages: number;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  nextPage: () => void;
  prevPage: () => void;

  // Actions
  updateItemStage: (item: WorkItem, newStageId: string) => Promise<void>;
  refreshData: () => void;

  // View
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;

  // URL sync
  syncToUrl: () => void;
}

export function useLiveDashboard(options: UseLiveDashboardOptions): UseLiveDashboardReturn {
  const { businessId, branchId, initialTab = 'active', enabled = true } = options;
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filters from URL or defaults
  const [filters, setFiltersState] = useState<DashboardFilters>(() => {
    const urlTab = searchParams?.get('tab') as DashboardFilters['tab'] || initialTab;
    const urlType = searchParams?.get('type') as ItemType || 'all';
    const urlStages = searchParams?.get('stages')?.split(',').filter(Boolean) || [];
    const urlView = searchParams?.get('view') as ViewMode || 'table';
    const urlPage = parseInt(searchParams?.get('page') || '1', 10);
    const urlSearch = searchParams?.get('search') || '';
    const urlTimeRange = searchParams?.get('time') as TimeRange || 'all';

    return {
      ...DEFAULT_FILTERS,
      tab: urlTab,
      type: urlType,
      stageIds: urlStages,
      branchId,
      timeRange: urlTimeRange,
      search: urlSearch,
      viewMode: urlView,
      page: urlPage,
    };
  });

  // Update filters
  const setFilters = useCallback((newFilters: Partial<DashboardFilters>) => {
    setFiltersState(prev => {
      const updated = { ...prev, ...newFilters };
      // Reset page when filters change (except page itself)
      if (!('page' in newFilters)) {
        updated.page = 1;
      }
      return updated;
    });
  }, []);

  // Reset filters
  const resetFilters = useCallback(() => {
    setFiltersState({ ...DEFAULT_FILTERS, tab: filters.tab, branchId });
  }, [filters.tab, branchId]);

  // Fetch data
  const {
    data,
    isLoading,
    isFetching: isRefetching,
    error,
    refetch,
  } = useQuery({
    queryKey: liveDashboardKeys.items(businessId, filters),
    queryFn: () => liveDashboardApi.getItems(businessId, filters),
    enabled: enabled && !!businessId,
    refetchInterval: 10000, // Auto-refresh every 10 seconds
    staleTime: 5000,
  });

  // Get stages based on current tab/type
  const stages = useMemo(() => {
    if (filters.tab === 'services' || (filters.tab === 'active' && filters.type === 'service')) {
      return DEFAULT_SERVICE_STAGES;
    }
    if (filters.tab === 'orders' || (filters.tab === 'active' && filters.type === 'order')) {
      return DEFAULT_ORDER_STAGES;
    }
    // For 'all' type in active tab, merge both
    return [...DEFAULT_ORDER_STAGES, ...DEFAULT_SERVICE_STAGES.filter(s => !DEFAULT_ORDER_STAGES.find(o => o.id === s.id))];
  }, [filters.tab, filters.type]);

  // Pagination helpers
  const totalPages = Math.ceil((data?.total || 0) / filters.pageSize);

  const setPage = useCallback((page: number) => {
    setFilters({ page: Math.max(1, Math.min(page, totalPages || 1)) });
  }, [setFilters, totalPages]);

  const setPageSize = useCallback((size: number) => {
    setFilters({ pageSize: size, page: 1 });
  }, [setFilters]);

  const nextPage = useCallback(() => {
    if (filters.page < totalPages) {
      setFilters({ page: filters.page + 1 });
    }
  }, [filters.page, totalPages, setFilters]);

  const prevPage = useCallback(() => {
    if (filters.page > 1) {
      setFilters({ page: filters.page - 1 });
    }
  }, [filters.page, setFilters]);

  // Update item stage
  const updateStageMutation = useMutation({
    mutationFn: async ({ item, newStageId }: { item: WorkItem; newStageId: string }) => {
      if (item.type === 'order') {
        await liveDashboardApi.updateOrderStatus(item.id, newStageId);
      } else {
        if (newStageId === 'serving') {
          await liveDashboardApi.serveQueueEntry(item.id);
        } else {
          await liveDashboardApi.updateQueueStatus(item.id, newStageId);
        }
      }
    },
    onMutate: async ({ item, newStageId }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: liveDashboardKeys.items(businessId, filters) });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<DashboardData>(liveDashboardKeys.items(businessId, filters));

      // Optimistically update
      if (previousData) {
        const newItems = previousData.items.map(i =>
          i.id === item.id && i.type === item.type
            ? { ...i, stageId: newStageId, stageName: newStageId.charAt(0).toUpperCase() + newStageId.slice(1) }
            : i
        );
        queryClient.setQueryData<DashboardData>(liveDashboardKeys.items(businessId, filters), {
          ...previousData,
          items: newItems,
        });
      }

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(liveDashboardKeys.items(businessId, filters), context.previousData);
      }
    },
    onSettled: () => {
      // Refetch after mutation
      queryClient.invalidateQueries({ queryKey: liveDashboardKeys.items(businessId, filters) });
      queryClient.invalidateQueries({ queryKey: ['business', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['business', 'queue'] });
    },
  });

  const updateItemStage = useCallback(async (item: WorkItem, newStageId: string) => {
    await updateStageMutation.mutateAsync({ item, newStageId });
  }, [updateStageMutation]);

  // View mode
  const setViewMode = useCallback((mode: ViewMode) => {
    setFilters({ viewMode: mode });
  }, [setFilters]);

  // Sync filters to URL
  const syncToUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (filters.tab !== 'active') params.set('tab', filters.tab);
    if (filters.type !== 'all') params.set('type', filters.type);
    if (filters.stageIds.length) params.set('stages', filters.stageIds.join(','));
    if (filters.viewMode !== 'table') params.set('view', filters.viewMode);
    if (filters.page !== 1) params.set('page', String(filters.page));
    if (filters.search) params.set('search', filters.search);
    if (filters.timeRange !== 'all') params.set('time', filters.timeRange);

    const queryString = params.toString();
    router.replace(`/live${queryString ? `?${queryString}` : ''}`, { scroll: false });
  }, [filters, router]);

  // Refresh data
  const refreshData = useCallback(() => {
    refetch();
  }, [refetch]);

  return {
    // Data
    items: data?.items || [],
    total: data?.total || 0,
    countsByStage: data?.countsByStage || [],
    stages,
    isLoading,
    isRefetching,
    error: error as Error | null,

    // Filters
    filters,
    setFilters,
    resetFilters,

    // Pagination
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages,
    setPage,
    setPageSize,
    nextPage,
    prevPage,

    // Actions
    updateItemStage,
    refreshData,

    // View
    viewMode: filters.viewMode,
    setViewMode,

    // URL sync
    syncToUrl,
  };
}

