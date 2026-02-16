/**
 * Admin Analytics Hooks
 * 
 * React Query hooks for admin analytics and metrics
 */

import { useQuery } from '@tanstack/react-query';
import { adminService } from '../services/admin.service';

/**
 * Hook to fetch dashboard stats
 */
export function useAdminDashboardStats() {
  return useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: () => adminService.getDashboardStats(),
    staleTime: 60000, // 1 minute
    refetchInterval: 60000, // Refetch every minute for real-time updates
  });
}

/**
 * Hook to fetch platform stats
 */
export function useAdminPlatformStats() {
  return useQuery({
    queryKey: ['admin-platform-stats'],
    queryFn: () => adminService.getPlatformStats(),
    staleTime: 60000, // 1 minute
  });
}

/**
 * Hook to fetch platform metrics with date range
 */
export function useAdminPlatformMetrics(params: {
  start_date: string;
  end_date: string;
  granularity?: 'day' | 'week' | 'month';
}) {
  return useQuery({
    queryKey: ['admin-platform-metrics', params],
    queryFn: () => adminService.getPlatformMetrics(params),
    staleTime: 300000, // 5 minutes
    enabled: !!params.start_date && !!params.end_date,
  });
}

/**
 * Hook to fetch system health
 */
export function useAdminSystemHealth() {
  return useQuery({
    queryKey: ['admin-system-health'],
    queryFn: () => adminService.getSystemHealth(),
    staleTime: 30000, // 30 seconds
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

/**
 * Hook to fetch activity logs
 */
export function useAdminActivityLogs(params?: {
  type?: string;
  user_id?: number;
  business_id?: number;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: ['admin-activity-logs', params],
    queryFn: () => adminService.getActivityLogs(params),
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to fetch payment analytics
 */
export function useAdminPaymentAnalytics(params?: {
  date_range?: 'today' | 'week' | 'month' | 'all';
  status?: 'all' | 'completed' | 'pending' | 'failed' | 'refunded';
  page?: number;
  page_size?: number;
  search?: string;
  sort_by?: string;
  sort_order?: string;
}) {
  return useQuery({
    queryKey: ['admin-payment-analytics', params],
    queryFn: () => adminService.getPaymentAnalytics(params),
    staleTime: 60000, // 1 minute
    refetchInterval: 60000, // Refetch every minute for real-time updates
  });
}

