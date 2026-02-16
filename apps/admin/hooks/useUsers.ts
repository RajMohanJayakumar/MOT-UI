import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enhancedAdminService } from '@mot/api-client';

/**
 * User Management Hooks
 *
 * React Query hooks for admin user operations:
 * - Get all users
 * - Get user by ID
 * - Activate/deactivate users
 * - Change user roles
 */

// ============================================
// Query Keys
// ============================================

export const userKeys = {
  all: ['admin', 'users'] as const,
  list: (params?: any) => [...userKeys.all, 'list', params] as const,
  detail: (id: number) => [...userKeys.all, 'detail', id] as const,
};

// ============================================
// Queries
// ============================================

export function useUsers(
  params?: {
    user_type?: string;
    is_active?: boolean;
    search?: string;
    page?: number;
    page_size?: number;
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: userKeys.list(params),
    queryFn: () => enhancedAdminService.getAllUsers(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    ...options,
  });
}

export function useUserDetail(userId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: userKeys.detail(userId),
    queryFn: () => enhancedAdminService.getUserById(userId),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 15, // 15 minutes
    enabled: !!userId && (options?.enabled !== false),
  });
}

// ============================================
// Mutations
// ============================================

export function useActivateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: number) => enhancedAdminService.activateUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

export function useDeactivateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: number) => enhancedAdminService.deactivateUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

export function useChangeUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, newRole }: { userId: number; newRole: string }) =>
      enhancedAdminService.changeUserRole(userId, newRole),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}
