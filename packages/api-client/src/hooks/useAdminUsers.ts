/**
 * Admin User Management Hooks
 * 
 * React Query hooks for admin user operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../services/admin.service';

/**
 * Hook to fetch all users with filters
 */
export function useAdminUsers(params?: {
  user_type?: string;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: ['admin-users', params],
    queryFn: () => adminService.getAllUsers(params),
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to fetch active users
 */
export function useActiveUsers(params?: {
  user_type?: string;
  search?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: ['admin-users', 'active', params],
    queryFn: () => adminService.getAllUsers({ ...params, is_active: true }),
    staleTime: 30000,
  });
}

/**
 * Hook to fetch inactive users
 */
export function useInactiveUsers(params?: {
  user_type?: string;
  search?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: ['admin-users', 'inactive', params],
    queryFn: () => adminService.getAllUsers({ ...params, is_active: false }),
    staleTime: 30000,
  });
}

/**
 * Hook to fetch a single user by ID
 */
export function useAdminUser(userId: number | null) {
  return useQuery({
    queryKey: ['admin-user', userId],
    queryFn: () => adminService.getUserById(userId!),
    enabled: !!userId,
  });
}

/**
 * Hook to activate a user
 */
export function useActivateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: number) => adminService.activateUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-user'] });
    },
  });
}

/**
 * Hook to deactivate a user
 */
export function useDeactivateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: number; reason: string }) =>
      adminService.suspendUser(userId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-user'] });
    },
  });
}

/**
 * Hook to change user role
 */
export function useChangeUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, newRole }: { userId: number; newRole: string }) =>
      adminService.changeUserRole(userId, newRole),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-user'] });
    },
  });
}

