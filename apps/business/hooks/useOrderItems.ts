'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  orderItemsApi,
  orderCategoryApi,
  orderTagApi,
  type OrderInventoryItem,
  type OrderCategory,
  type OrderTag,
  type StockSummaryResponse,
} from '@mot/api-client';

// ============================================
// Query Keys
// ============================================

export const orderItemKeys = {
  all: ['orderItems'] as const,
  list: (businessId: number) => [...orderItemKeys.all, 'list', businessId] as const,
  listBranch: (businessId: number, branchId: number) => [...orderItemKeys.all, 'list', businessId, 'branch', branchId] as const,
  detail: (itemId: number) => [...orderItemKeys.all, 'detail', itemId] as const,
  lowStock: (businessId: number) => [...orderItemKeys.all, 'lowStock', businessId] as const,
  outOfStock: (businessId: number) => [...orderItemKeys.all, 'outOfStock', businessId] as const,
  stockSummary: (businessId: number, branchId?: number) => [...orderItemKeys.all, 'stockSummary', businessId, branchId] as const,
  categories: (businessId: number) => [...orderItemKeys.all, 'categories', businessId] as const,
  categoriesBranch: (businessId: number, branchId: number) => [...orderItemKeys.all, 'categories', businessId, 'branch', branchId] as const,
  tags: (businessId: number) => [...orderItemKeys.all, 'tags', businessId] as const,
  tagsBranch: (businessId: number, branchId: number) => [...orderItemKeys.all, 'tags', businessId, 'branch', branchId] as const,
};

// ============================================
// Order Items Hooks
// ============================================

/**
 * Get all order items for a business (optionally filtered by branch)
 */
export function useOrderItems(businessId: number, options?: { enabled?: boolean; branchId?: number }) {
  return useQuery({
    queryKey: options?.branchId
      ? orderItemKeys.listBranch(businessId, options.branchId)
      : orderItemKeys.list(businessId),
    queryFn: () => orderItemsApi.getOrderItems(businessId, options?.branchId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get single order item
 */
export function useOrderItem(itemId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: orderItemKeys.detail(itemId),
    queryFn: () => orderItemsApi.getOrderItem(itemId),
    enabled: options?.enabled !== false && !!itemId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get low stock items
 */
export function useLowStockItems(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: orderItemKeys.lowStock(businessId),
    queryFn: () => orderItemsApi.getLowStockItems(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Get out of stock items
 */
export function useOutOfStockItems(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: orderItemKeys.outOfStock(businessId),
    queryFn: () => orderItemsApi.getOutOfStockItems(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Get stock summary with all items, their stock levels, and sales data
 */
export function useStockSummary(businessId: number, options?: { enabled?: boolean; branchId?: number }) {
  return useQuery({
    queryKey: orderItemKeys.stockSummary(businessId, options?.branchId),
    queryFn: () => orderItemsApi.getStockSummary(options?.branchId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Create order item
 */
export function useCreateOrderItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<OrderInventoryItem> & { tag_ids?: number[] }) => orderItemsApi.createOrderItem(data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: orderItemKeys.list(data.business_id) });
      }
    },
  });
}

/**
 * Update order item
 */
export function useUpdateOrderItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, data }: { itemId: number; data: Partial<OrderInventoryItem> & { tag_ids?: number[] } }) =>
      orderItemsApi.updateOrderItem(itemId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: orderItemKeys.detail(data.id) });
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: orderItemKeys.list(data.business_id) });
        queryClient.invalidateQueries({ queryKey: orderItemKeys.lowStock(data.business_id) });
        queryClient.invalidateQueries({ queryKey: orderItemKeys.outOfStock(data.business_id) });
      }
    },
  });
}

/**
 * Delete order item
 */
export function useDeleteOrderItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, businessId }: { itemId: number; businessId: number }) =>
      orderItemsApi.deleteOrderItem(itemId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: orderItemKeys.detail(variables.itemId) });
      queryClient.invalidateQueries({ queryKey: orderItemKeys.list(variables.businessId) });
    },
  });
}

/**
 * Update stock
 * @param itemId - The inventory item ID
 * @param stock - The quantity to set/add/subtract
 * @param businessId - The business ID for cache invalidation
 * @param action - The action: 'set', 'add', or 'subtract' (default: 'set')
 */
export function useUpdateStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, stock, businessId, action = 'set' }: { itemId: number; stock: number; businessId: number; action?: 'set' | 'add' | 'subtract' }) =>
      orderItemsApi.updateStock(itemId, stock, action),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: orderItemKeys.detail(data.id) });
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: orderItemKeys.list(data.business_id) });
        queryClient.invalidateQueries({ queryKey: orderItemKeys.lowStock(data.business_id) });
        queryClient.invalidateQueries({ queryKey: orderItemKeys.outOfStock(data.business_id) });
      }
    },
  });
}

// ============================================
// Order Category Hooks
// ============================================

/**
 * Get order categories for a business (optionally filtered by branch)
 */
export function useOrderCategories(businessId: number, options?: { enabled?: boolean; branchId?: number }) {
  return useQuery({
    queryKey: options?.branchId
      ? orderItemKeys.categoriesBranch(businessId, options.branchId)
      : orderItemKeys.categories(businessId),
    queryFn: () => orderCategoryApi.getCategories(businessId, options?.branchId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

/**
 * Create order category (supports branch-specific categories)
 */
export function useCreateOrderCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<OrderCategory> & { branch_id?: number; parent_category_id?: number }) =>
      orderCategoryApi.createCategory(data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: orderItemKeys.categories(data.business_id) });
        // Also invalidate branch-specific queries
        if ((data as any).branch_id) {
          queryClient.invalidateQueries({ queryKey: orderItemKeys.categoriesBranch(data.business_id, (data as any).branch_id) });
        }
      }
    },
  });
}

/**
 * Update order category
 */
export function useUpdateOrderCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, data }: { categoryId: number; data: Partial<OrderCategory> }) =>
      orderCategoryApi.updateCategory(categoryId, data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: orderItemKeys.categories(data.business_id) });
      }
    },
  });
}

/**
 * Delete order category
 */
export function useDeleteOrderCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, businessId }: { categoryId: number; businessId: number }) =>
      orderCategoryApi.deleteCategory(categoryId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: orderItemKeys.categories(variables.businessId) });
    },
  });
}

// ============================================
// Order Tag Hooks
// ============================================

/**
 * Get order tags for a business (optionally filtered by branch and applies_to)
 */
export function useOrderTags(businessId: number, options?: { enabled?: boolean; branchId?: number; appliesTo?: 'service' | 'order' }) {
  return useQuery({
    queryKey: options?.branchId
      ? orderItemKeys.tagsBranch(businessId, options.branchId)
      : orderItemKeys.tags(businessId),
    queryFn: () => orderTagApi.getTags(businessId, options?.branchId, options?.appliesTo),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

/**
 * Create order tag (supports branch-specific tags)
 */
export function useCreateOrderTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<OrderTag> & { branch_id?: number; parent_tag_id?: number; applies_to?: string }) =>
      orderTagApi.createTag(data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: orderItemKeys.tags(data.business_id) });
        // Also invalidate branch-specific queries
        if ((data as any).branch_id) {
          queryClient.invalidateQueries({ queryKey: orderItemKeys.tagsBranch(data.business_id, (data as any).branch_id) });
        }
      }
    },
  });
}

/**
 * Update order tag
 */
export function useUpdateOrderTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tagId, data }: { tagId: number; data: Partial<OrderTag> }) =>
      orderTagApi.updateTag(tagId, data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: orderItemKeys.tags(data.business_id) });
      }
    },
  });
}

/**
 * Delete order tag
 */
export function useDeleteOrderTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tagId, businessId }: { tagId: number; businessId: number }) =>
      orderTagApi.deleteTag(tagId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: orderItemKeys.tags(variables.businessId) });
    },
  });
}

