/**
 * Business Dashboard Hooks
 * Hooks for business dashboard data (overview, realtime metrics, active orders, queue status)
 */

'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@mot/api-client';

// ============================================
// Types
// ============================================

export interface DashboardOverview {
  total_revenue: number;
  total_orders: number;
  total_customers: number;
  average_order_value: number;
  revenue_growth: number;
  orders_growth: number;
  customers_growth: number;
}

export interface RealtimeMetrics {
  active_orders: number;
  people_in_queue: number;
  today_revenue: number;
  pending_orders: number;
  last_updated: string;
}

export interface ActiveOrder {
  id: number;
  order_number: string;
  customer_id: number;
  customer_name: string;
  total_amount: number;
  status: string;
  created_at: string;
  estimated_time: number;
}

export interface QueueStatus {
  total_waiting: number;
  total_serving: number;
  average_wait_time: number;
  current_wait_time: number;
  entries: QueueEntry[];
}

export interface QueueEntry {
  id: number;
  token_number: string;
  queue_type: string;
  customer_name: string;
  party_size: number;
  status: string;
  estimated_wait_time?: number;
  joined_at: string;
}

export interface StaffPerformance {
  staff_id: number;
  staff_name: string;
  orders_completed: number;
  total_revenue: number;
  average_rating: number;
}

export interface RevenueChartData {
  labels: string[];
  data: number[];
  total: number;
}

export interface TopProduct {
  id: number;
  name: string;
  quantity_sold: number;
  revenue: number;
  image_url?: string;
}

export interface StationMetrics {
  total_stations: number;
  occupied_stations: number;
  available_stations: number;
  occupancy_rate: number;
  stations_by_kind: Array<{
    kind: string;
    count: number;
    occupied: number;
  }>;
}

export interface BookingMetrics {
  total_bookings: number;
  confirmed_bookings: number;
  cancelled_bookings: number;
  no_shows: number;
  completion_rate: number;
  bookings_by_type: Array<{
    type: string;
    count: number;
  }>;
  revenue_from_bookings: number;
}

export interface ShowMetrics {
  total_shows: number;
  upcoming_shows: number;
  total_seats_sold: number;
  total_seats_available: number;
  occupancy_rate: number;
  revenue_from_shows: number;
  shows_by_date: Array<{
    date: string;
    shows: number;
    seats_sold: number;
  }>;
}

// ============================================
// API Functions
// ============================================

const dashboardApi = {
  getOverview: async (businessId?: number): Promise<DashboardOverview> => {
    const response = await apiClient.get<DashboardOverview>('/dashboard/overview', {
      params: { business_id: businessId },
    });
    return response || {
      total_revenue: 0,
      total_orders: 0,
      total_customers: 0,
      average_order_value: 0,
      revenue_growth: 0,
      orders_growth: 0,
      customers_growth: 0,
    };
  },

  getRealtimeMetrics: async (businessId?: number): Promise<RealtimeMetrics> => {
    const response = await apiClient.get<RealtimeMetrics>('/dashboard/realtime', {
      params: { business_id: businessId },
    });
    return response || {
      active_orders: 0,
      people_in_queue: 0,
      today_revenue: 0,
      pending_orders: 0,
      last_updated: new Date().toISOString(),
    };
  },

  getActiveOrders: async (businessId?: number): Promise<ActiveOrder[]> => {
    const response = await apiClient.get<ActiveOrder[]>('/dashboard/orders/active', {
      params: { business_id: businessId },
    });
    return response || [];
  },

  getQueueStatus: async (businessId?: number): Promise<QueueStatus> => {
    const response = await apiClient.get<QueueStatus>('/dashboard/queue/status', {
      params: { business_id: businessId },
    });
    return response || {
      total_waiting: 0,
      total_serving: 0,
      average_wait_time: 0,
      current_wait_time: 0,
      entries: [],
    };
  },

  getStaffPerformance: async (businessId?: number, timeRange: string = '7d'): Promise<StaffPerformance[]> => {
    const response = await apiClient.get<StaffPerformance[]>('/dashboard/staff/performance', {
      params: { business_id: businessId, time_range: timeRange },
    });
    return response || [];
  },

  getRevenueChart: async (businessId?: number, timeRange: string = '7d', groupBy: string = 'day'): Promise<RevenueChartData> => {
    const response = await apiClient.get<RevenueChartData>('/dashboard/revenue/chart', {
      params: { business_id: businessId, time_range: timeRange, group_by: groupBy },
    });
    return response || { labels: [], data: [], total: 0 };
  },

  getTopProducts: async (businessId?: number, timeRange: string = '7d', limit: number = 5): Promise<TopProduct[]> => {
    const response = await apiClient.get<TopProduct[]>('/dashboard/products/top', {
      params: { business_id: businessId, time_range: timeRange, limit },
    });
    return response || [];
  },

  getStationMetrics: async (businessId: number, branchId?: number): Promise<StationMetrics> => {
    const response = await apiClient.get<StationMetrics>('/dashboard/stations/metrics', {
      params: { business_id: businessId, branch_id: branchId },
    });
    return response || {
      total_stations: 0,
      occupied_stations: 0,
      available_stations: 0,
      occupancy_rate: 0,
      stations_by_kind: [],
    };
  },

  getBookingMetrics: async (businessId: number, branchId?: number, timeRange: string = '7d'): Promise<BookingMetrics> => {
    const response = await apiClient.get<BookingMetrics>('/dashboard/bookings/metrics', {
      params: { business_id: businessId, branch_id: branchId, time_range: timeRange },
    });
    return response || {
      total_bookings: 0,
      confirmed_bookings: 0,
      cancelled_bookings: 0,
      no_shows: 0,
      completion_rate: 0,
      bookings_by_type: [],
      revenue_from_bookings: 0,
    };
  },

  getShowMetrics: async (businessId: number, branchId?: number, timeRange: string = '7d'): Promise<ShowMetrics> => {
    const response = await apiClient.get<ShowMetrics>('/dashboard/shows/metrics', {
      params: { business_id: businessId, branch_id: branchId, time_range: timeRange },
    });
    return response || {
      total_shows: 0,
      upcoming_shows: 0,
      total_seats_sold: 0,
      total_seats_available: 0,
      occupancy_rate: 0,
      revenue_from_shows: 0,
      shows_by_date: [],
    };
  },
};

// ============================================
// Hooks
// ============================================

/**
 * Get dashboard overview
 */
export function useDashboardOverview(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'dashboard', 'overview', businessId],
    queryFn: () => dashboardApi.getOverview(businessId),
    enabled: !!businessId,
  });
}

/**
 * Get realtime metrics (auto-refresh every 30 seconds)
 */
export function useRealtimeMetrics(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'dashboard', 'realtime', businessId],
    queryFn: () => dashboardApi.getRealtimeMetrics(businessId),
    enabled: !!businessId,
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}

/**
 * Get active orders (auto-refresh every 10 seconds)
 */
export function useActiveOrders(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'dashboard', 'active-orders', businessId],
    queryFn: () => dashboardApi.getActiveOrders(businessId),
    enabled: !!businessId,
    refetchInterval: 10000, // Refresh every 10 seconds
  });
}

/**
 * Get queue status (auto-refresh every 15 seconds)
 */
export function useQueueStatus(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'dashboard', 'queue-status', businessId],
    queryFn: () => dashboardApi.getQueueStatus(businessId),
    enabled: !!businessId,
    refetchInterval: 15000, // Refresh every 15 seconds
  });
}

/**
 * Get staff performance
 */
export function useStaffPerformance(businessId?: number, timeRange: string = '7d') {
  return useQuery({
    queryKey: ['business', 'dashboard', 'staff-performance', businessId, timeRange],
    queryFn: () => dashboardApi.getStaffPerformance(businessId, timeRange),
    enabled: !!businessId,
  });
}

/**
 * Get revenue chart
 */
export function useRevenueChart(businessId?: number, timeRange: string = '7d', groupBy: string = 'day') {
  return useQuery({
    queryKey: ['business', 'dashboard', 'revenue-chart', businessId, timeRange, groupBy],
    queryFn: () => dashboardApi.getRevenueChart(businessId, timeRange, groupBy),
    enabled: !!businessId,
  });
}

/**
 * Get top products
 */
export function useTopProducts(businessId?: number, timeRange: string = '7d', limit: number = 5) {
  return useQuery({
    queryKey: ['business', 'dashboard', 'top-products', businessId, timeRange, limit],
    queryFn: () => dashboardApi.getTopProducts(businessId, timeRange, limit),
    enabled: !!businessId,
  });
}

// ============================================
// Station & Booking Analytics Hooks
// ============================================

/**
 * Get station metrics (realtime occupancy)
 */
export function useStationMetrics(businessId: number, branchId?: number) {
  return useQuery({
    queryKey: ['business', 'dashboard', 'station-metrics', businessId, branchId],
    queryFn: () => dashboardApi.getStationMetrics(businessId, branchId),
    enabled: !!businessId,
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}

/**
 * Get booking metrics
 */
export function useBookingMetrics(businessId: number, branchId?: number, timeRange: string = '7d') {
  return useQuery({
    queryKey: ['business', 'dashboard', 'booking-metrics', businessId, branchId, timeRange],
    queryFn: () => dashboardApi.getBookingMetrics(businessId, branchId, timeRange),
    enabled: !!businessId,
  });
}

/**
 * Get show/theatre metrics
 */
export function useShowMetrics(businessId: number, branchId?: number, timeRange: string = '7d') {
  return useQuery({
    queryKey: ['business', 'dashboard', 'show-metrics', businessId, branchId, timeRange],
    queryFn: () => dashboardApi.getShowMetrics(businessId, branchId, timeRange),
    enabled: !!businessId,
  });
}
