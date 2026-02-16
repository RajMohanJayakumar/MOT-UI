import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enhancedAdminService } from '@mot/api-client';

/**
 * Business Management Hooks
 * 
 * React Query hooks for admin business operations:
 * - Get all businesses
 * - Get pending businesses
 * - Approve/reject businesses
 * - Suspend/activate businesses
 */

// ============================================
// Query Keys
// ============================================

export const businessKeys = {
  all: ['admin', 'businesses'] as const,
  list: (params?: any) => [...businessKeys.all, 'list', params] as const,
  pending: (params?: any) => [...businessKeys.all, 'pending', params] as const,
  detail: (id: number) => [...businessKeys.all, 'detail', id] as const,
};

// ============================================
// Queries
// ============================================

export function useBusinesses(
  params?: {
    status?: string;
    category_id?: number;
    search?: string;
    page?: number;
    page_size?: number;
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: businessKeys.list(params),
    queryFn: () => enhancedAdminService.getAllBusinesses(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    ...options,
  });
}

export function usePendingBusinesses(
  params?: {
    page?: number;
    page_size?: number;
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: businessKeys.pending(params),
    queryFn: () => enhancedAdminService.getPendingBusinesses(params),
    staleTime: 1000 * 60 * 1, // 1 minute
    gcTime: 1000 * 60 * 5, // 5 minutes
    ...options,
  });
}

export function useBusinessDetail(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: businessKeys.detail(businessId),
    queryFn: () => enhancedAdminService.getBusinessById(businessId),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 15, // 15 minutes
    enabled: !!businessId && (options?.enabled !== false),
  });
}

// ============================================
// Mutations
// ============================================

export function useApproveBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, notes }: { businessId: number; notes?: string }) =>
      enhancedAdminService.approveBusiness(businessId, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: businessKeys.all });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

export function useRejectBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, reason }: { businessId: number; reason: string }) =>
      enhancedAdminService.rejectBusiness(businessId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: businessKeys.all });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

export function useSuspendBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, reason }: { businessId: number; reason: string }) =>
      enhancedAdminService.suspendBusiness(businessId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: businessKeys.all });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

export function useActivateBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (businessId: number) =>
      enhancedAdminService.activateBusiness(businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: businessKeys.all });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

export function useToggleFeaturedBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, featured }: { businessId: number; featured: boolean }) =>
      enhancedAdminService.toggleFeaturedBusiness(businessId, featured),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: businessKeys.all });
    },
  });
}

