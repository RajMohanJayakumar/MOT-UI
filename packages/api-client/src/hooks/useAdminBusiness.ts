/**
 * Admin Business Hooks
 * React Query hooks for admin business operations
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../services/admin.service';

// ============================================
// Query Keys
// ============================================

export const adminBusinessKeys = {
  all: ['admin', 'businesses'] as const,
  lists: () => [...adminBusinessKeys.all, 'list'] as const,
  list: (filters?: any) => [...adminBusinessKeys.lists(), filters] as const,
  pending: () => [...adminBusinessKeys.all, 'pending'] as const,
  details: () => [...adminBusinessKeys.all, 'detail'] as const,
  detail: (id: number) => [...adminBusinessKeys.details(), id] as const,
};

// ============================================
// Queries
// ============================================

/**
 * Get all businesses with optional filters
 */
export function useAdminBusinesses(params?: {
  status?: string;
  category_id?: number;
  search?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: adminBusinessKeys.list(params),
    queryFn: () => adminService.getAllBusinesses(params),
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Get pending businesses
 */
export function usePendingBusinesses(params?: {
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: [...adminBusinessKeys.pending(), params],
    queryFn: () => adminService.getPendingBusinesses(params),
    staleTime: 10000, // 10 seconds - more frequent updates for pending items
  });
}

/**
 * Get business details by ID
 */
export function useAdminBusinessDetails(businessId: number | null) {
  return useQuery({
    queryKey: adminBusinessKeys.detail(businessId!),
    queryFn: () => adminService.getBusinessById(businessId!),
    enabled: !!businessId,
    staleTime: 30000,
  });
}

// ============================================
// Mutations
// ============================================

/**
 * Approve business
 */
export function useApproveBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, notes }: { businessId: number; notes?: string }) =>
      adminService.approveBusiness(businessId, notes),
    onSuccess: () => {
      // Invalidate all business queries to refresh data
      queryClient.invalidateQueries({ queryKey: adminBusinessKeys.all });
    },
  });
}

/**
 * Reject business
 */
export function useRejectBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, reason }: { businessId: number; reason: string }) =>
      adminService.rejectBusiness(businessId, reason),
    onSuccess: () => {
      // Invalidate all business queries to refresh data
      queryClient.invalidateQueries({ queryKey: adminBusinessKeys.all });
    },
  });
}

/**
 * Suspend business
 */
export function useSuspendBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, reason }: { businessId: number; reason: string }) =>
      adminService.suspendBusiness(businessId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminBusinessKeys.all });
    },
  });
}

/**
 * Activate business
 */
export function useActivateBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (businessId: number) => adminService.activateBusiness(businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminBusinessKeys.all });
    },
  });
}

