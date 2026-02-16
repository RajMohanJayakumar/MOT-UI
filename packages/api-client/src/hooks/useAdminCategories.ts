/**
 * Admin Category Management Hooks
 * 
 * React Query hooks for admin category operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../services/admin.service';

/**
 * Hook to fetch all categories with filters
 */
export function useAdminCategories(params?: {
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: ['admin-categories', params],
    queryFn: () => adminService.getAllCategories(params),
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to fetch a single category by ID
 */
export function useAdminCategory(categoryId: number | null) {
  return useQuery({
    queryKey: ['admin-category', categoryId],
    queryFn: () => adminService.getCategoryById(categoryId!),
    enabled: !!categoryId,
  });
}

/**
 * Hook to create a category
 */
export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      name: string;
      description: string;
      icon?: string;
      sort_order?: number;
    }) => adminService.createCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });
}

/**
 * Hook to update a category
 */
export function useUpdateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, data }: {
      categoryId: number;
      data: {
        name?: string;
        description?: string;
        icon?: string;
        sort_order?: number;
        is_active?: boolean;
      };
    }) => adminService.updateCategory(categoryId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['admin-category'] });
    },
  });
}

/**
 * Hook to delete a category
 */
export function useDeleteCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (categoryId: number) => adminService.deleteCategory(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });
}

/**
 * Hook to activate a category
 */
export function useActivateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (categoryId: number) => adminService.activateCategory(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['admin-category'] });
    },
  });
}

/**
 * Hook to deactivate a category
 */
export function useDeactivateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (categoryId: number) => adminService.deactivateCategory(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['admin-category'] });
    },
  });
}

