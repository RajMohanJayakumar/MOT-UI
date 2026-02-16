/**
 * Business Menu Hooks
 * Hooks for managing menu items and categories
 */

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@mot/api-client';

// ============================================
// Types
// ============================================

export interface ItemLabel {
  id: number;
  code: string;
  name: string;
  short_name?: string;
  icon?: string;
  color?: string;
  group_code: string;
  group_name: string;
}

export interface MenuItem {
  id: number;
  business_id: number;
  category_id: number;
  name: string;
  description: string;
  price: number;
  image_url?: string;
  is_available: boolean;
  is_featured: boolean;
  preparation_time?: number;
  calories?: number;
  allergens?: string[];
  tags?: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
  labels?: ItemLabel[];
}

export interface MenuCategory {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  sort_order: number;
  is_active: boolean;
  items?: MenuItem[];
}

export interface LabelGroup {
  id: number;
  business_id?: number;
  code: string;
  name: string;
  description?: string;
  icon?: string;
  color: string;
  applies_to: string;
  selection_mode: 'single' | 'multiple';
  is_required: boolean;
  is_visible_to_customer: boolean;
  sort_order: number;
  is_active: boolean;
  labels?: Label[];
}

export interface Label {
  id: number;
  group_id: number;
  code: string;
  name: string;
  short_name?: string;
  description?: string;
  icon?: string;
  image_url?: string;
  color?: string;
  sort_order: number;
  is_default: boolean;
  is_active: boolean;
}

// ============================================
// API Functions
// ============================================

const menuApi = {
  getItems: async (businessId: number): Promise<MenuItem[]> => {
    const response = await apiClient.get<MenuItem[]>(`/biz/${businessId}/items`);
    return response || [];
  },

  getItemsWithLabels: async (businessId: number): Promise<MenuItem[]> => {
    const response = await apiClient.get<MenuItem[]>(`/biz/${businessId}/items-with-labels`);
    return response || [];
  },

  getCategories: async (businessId: number): Promise<MenuCategory[]> => {
    const response = await apiClient.get<MenuCategory[]>(`/business/${businessId}/categories`);
    return response || [];
  },

  updateAvailability: async (businessId: number, itemId: number, isAvailable: boolean): Promise<void> => {
    await apiClient.patch(`/biz/${businessId}/items/${itemId}/availability`, {
      is_available: isAvailable,
    });
  },

  updateItem: async (businessId: number, itemId: number, data: Partial<MenuItem>): Promise<MenuItem> => {
    const response = await apiClient.put<MenuItem>(`/biz/${businessId}/items/${itemId}`, data);
    return response;
  },

  createItem: async (businessId: number, data: Partial<MenuItem>): Promise<MenuItem> => {
    const response = await apiClient.post<MenuItem>(`/biz/${businessId}/items`, data);
    return response;
  },

  deleteItem: async (businessId: number, itemId: number): Promise<void> => {
    await apiClient.delete(`/biz/${businessId}/items/${itemId}`);
  },

  // Label API functions
  getLabelGroups: async (businessId: number): Promise<LabelGroup[]> => {
    const response = await apiClient.get<LabelGroup[]>(`/biz/${businessId}/label-groups`);
    return response || [];
  },

  createLabelGroup: async (businessId: number, data: Partial<LabelGroup>): Promise<LabelGroup> => {
    const response = await apiClient.post<LabelGroup>(`/biz/${businessId}/label-groups`, data);
    return response;
  },

  updateLabelGroup: async (businessId: number, groupId: number, data: Partial<LabelGroup>): Promise<LabelGroup> => {
    const response = await apiClient.put<LabelGroup>(`/biz/${businessId}/label-groups/${groupId}`, data);
    return response;
  },

  deleteLabelGroup: async (businessId: number, groupId: number): Promise<void> => {
    await apiClient.delete(`/biz/${businessId}/label-groups/${groupId}`);
  },

  getLabels: async (businessId: number, groupId: number): Promise<Label[]> => {
    const response = await apiClient.get<Label[]>(`/biz/${businessId}/label-groups/${groupId}/labels`);
    return response || [];
  },

  createLabel: async (businessId: number, groupId: number, data: Partial<Label>): Promise<Label> => {
    const response = await apiClient.post<Label>(`/biz/${businessId}/label-groups/${groupId}/labels`, data);
    return response;
  },

  updateLabel: async (businessId: number, labelId: number, data: Partial<Label>): Promise<Label> => {
    const response = await apiClient.put<Label>(`/biz/${businessId}/labels/${labelId}`, data);
    return response;
  },

  deleteLabel: async (businessId: number, labelId: number): Promise<void> => {
    await apiClient.delete(`/biz/${businessId}/labels/${labelId}`);
  },

  getItemLabels: async (businessId: number, itemId: number): Promise<ItemLabel[]> => {
    const response = await apiClient.get<ItemLabel[]>(`/biz/${businessId}/items/${itemId}/labels`);
    return response || [];
  },

  setItemLabels: async (businessId: number, itemId: number, labelIds: number[]): Promise<void> => {
    await apiClient.put(`/biz/${businessId}/items/${itemId}/labels`, { label_ids: labelIds });
  },
};

// ============================================
// Hooks
// ============================================

/**
 * Get all menu items
 */
export function useMenuItems(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'menu', 'items', businessId],
    queryFn: () => menuApi.getItems(businessId!),
    enabled: !!businessId,
  });
}

/**
 * Get menu categories
 */
export function useMenuCategories(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'menu', 'categories', businessId],
    queryFn: () => menuApi.getCategories(businessId!),
    enabled: !!businessId,
  });
}

/**
 * Update item availability
 */
export function useUpdateItemAvailability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, itemId, isAvailable }: { businessId: number; itemId: number; isAvailable: boolean }) =>
      menuApi.updateAvailability(businessId, itemId, isAvailable),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'menu'] });
    },
  });
}

/**
 * Update menu item
 */
export function useUpdateMenuItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, itemId, data }: { businessId: number; itemId: number; data: Partial<MenuItem> }) =>
      menuApi.updateItem(businessId, itemId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'menu'] });
    },
  });
}

/**
 * Create menu item
 */
export function useCreateMenuItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: Partial<MenuItem> }) =>
      menuApi.createItem(businessId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'menu'] });
    },
  });
}

/**
 * Delete menu item
 */
export function useDeleteMenuItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, itemId }: { businessId: number; itemId: number }) =>
      menuApi.deleteItem(businessId, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'menu'] });
    },
  });
}

// ============================================
// LABEL HOOKS
// ============================================

/**
 * Get menu items with labels
 */
export function useMenuItemsWithLabels(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'menu', 'items-with-labels', businessId],
    queryFn: () => menuApi.getItemsWithLabels(businessId!),
    enabled: !!businessId,
  });
}

/**
 * Get label groups for a business
 */
export function useLabelGroups(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'labels', 'groups', businessId],
    queryFn: () => menuApi.getLabelGroups(businessId!),
    enabled: !!businessId,
  });
}

/**
 * Create label group
 */
export function useCreateLabelGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: Partial<LabelGroup> }) =>
      menuApi.createLabelGroup(businessId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'labels'] });
    },
  });
}

/**
 * Update label group
 */
export function useUpdateLabelGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, groupId, data }: { businessId: number; groupId: number; data: Partial<LabelGroup> }) =>
      menuApi.updateLabelGroup(businessId, groupId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'labels'] });
    },
  });
}

/**
 * Delete label group
 */
export function useDeleteLabelGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, groupId }: { businessId: number; groupId: number }) =>
      menuApi.deleteLabelGroup(businessId, groupId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'labels'] });
    },
  });
}

/**
 * Get labels for a group
 */
export function useLabels(businessId?: number, groupId?: number) {
  return useQuery({
    queryKey: ['business', 'labels', 'list', businessId, groupId],
    queryFn: () => menuApi.getLabels(businessId!, groupId!),
    enabled: !!businessId && !!groupId,
  });
}

/**
 * Create label
 */
export function useCreateLabel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, groupId, data }: { businessId: number; groupId: number; data: Partial<Label> }) =>
      menuApi.createLabel(businessId, groupId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'labels'] });
    },
  });
}

/**
 * Update label
 */
export function useUpdateLabel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, labelId, data }: { businessId: number; labelId: number; data: Partial<Label> }) =>
      menuApi.updateLabel(businessId, labelId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'labels'] });
    },
  });
}

/**
 * Delete label
 */
export function useDeleteLabel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, labelId }: { businessId: number; labelId: number }) =>
      menuApi.deleteLabel(businessId, labelId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'labels'] });
    },
  });
}

/**
 * Get labels for an item
 */
export function useItemLabels(businessId?: number, itemId?: number) {
  return useQuery({
    queryKey: ['business', 'items', 'labels', businessId, itemId],
    queryFn: () => menuApi.getItemLabels(businessId!, itemId!),
    enabled: !!businessId && !!itemId,
  });
}

/**
 * Set labels for an item
 */
export function useSetItemLabels() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, itemId, labelIds }: { businessId: number; itemId: number; labelIds: number[] }) =>
      menuApi.setItemLabels(businessId, itemId, labelIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'items', 'labels'] });
      queryClient.invalidateQueries({ queryKey: ['business', 'menu', 'items-with-labels'] });
    },
  });
}
