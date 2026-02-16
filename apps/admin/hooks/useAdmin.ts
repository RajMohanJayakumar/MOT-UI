import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enhancedAdminService } from '@mot/api-client';

/**
 * Admin Hooks
 * 
 * React Query hooks for admin operations:
 * - Platform stats
 * - System health
 * - Activity logs
 * - Platform metrics
 */

// ============================================
// Query Keys
// ============================================

export const adminKeys = {
  all: ['admin'] as const,
  stats: () => [...adminKeys.all, 'stats'] as const,
  platformStats: () => [...adminKeys.all, 'platformStats'] as const,
  systemHealth: () => [...adminKeys.all, 'systemHealth'] as const,
  activityLogs: (params?: any) => [...adminKeys.all, 'activityLogs', params] as const,
  platformMetrics: (params: any) => [...adminKeys.all, 'platformMetrics', params] as const,
};

// ============================================
// Dashboard Stats
// ============================================

export function useDashboardStats(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: adminKeys.stats(),
    queryFn: () => enhancedAdminService.getDashboardStats(),
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    ...options,
  });
}

export function usePlatformStats(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: adminKeys.platformStats(),
    queryFn: () => enhancedAdminService.getPlatformStats(),
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    ...options,
  });
}

// ============================================
// System Health
// ============================================

export function useSystemHealth(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: adminKeys.systemHealth(),
    queryFn: () => enhancedAdminService.getSystemHealth(),
    staleTime: 1000 * 60 * 1, // 1 minute
    gcTime: 1000 * 60 * 5, // 5 minutes
    refetchInterval: 1000 * 60 * 1, // Refetch every 1 minute
    ...options,
  });
}

// ============================================
// Activity Logs
// ============================================

export function useActivityLogs(
  params?: {
    type?: string;
    user_id?: number;
    business_id?: number;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: adminKeys.activityLogs(params),
    queryFn: () => enhancedAdminService.getActivityLogs(params),
    staleTime: 1000 * 60 * 1, // 1 minute
    gcTime: 1000 * 60 * 5, // 5 minutes
    ...options,
  });
}

// ============================================
// Platform Metrics
// ============================================

export function usePlatformMetrics(
  params: {
    start_date: string;
    end_date: string;
    granularity?: 'day' | 'week' | 'month';
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: adminKeys.platformMetrics(params),
    queryFn: () => enhancedAdminService.getPlatformMetrics(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 15, // 15 minutes
    ...options,
  });
}

// ============================================
// Mutations
// ============================================

export function useRunMaintenance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (maintenanceType: string) =>
      enhancedAdminService.runMaintenance(maintenanceType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.systemHealth() });
    },
  });
}

export function useExportData() {
  return useMutation({
    mutationFn: (params: {
      data_type: 'users' | 'businesses' | 'orders' | 'reviews';
      format: 'csv' | 'json' | 'excel';
      filters?: any;
    }) => enhancedAdminService.exportData(params),
  });
}

export function useSendBroadcast() {
  return useMutation({
    mutationFn: (data: {
      target: 'all' | 'customers' | 'businesses';
      channel: 'email' | 'sms' | 'push';
      subject?: string;
      message: string;
      filters?: any;
    }) => enhancedAdminService.sendBroadcast(data),
  });
}

