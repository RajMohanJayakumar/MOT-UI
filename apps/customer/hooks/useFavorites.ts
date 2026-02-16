/**
 * Favorites Hooks
 * Hooks for managing customer favorites (businesses, items, services, products)
 */

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@mot/api-client';

// ============================================
// Types
// ============================================

export type FavoriteEntityType = 'business' | 'item' | 'service' | 'product';

export interface Favorite {
  id: number;
  user_id: number;
  entity_type: FavoriteEntityType;
  entity_id: number;
  entity_name?: string;
  entity_image?: string;
  business_id?: number;
  business_name?: string;
  category?: string;
  price?: number;
  rating?: number;
  notes?: string;
  tags?: string[];
  created_at: string;
}

export interface FavoriteStats {
  total_favorites: number;
  business_favorites: number;
  item_favorites: number;
  service_favorites: number;
  product_favorites: number;
}

// ============================================
// API Functions
// ============================================

const favoritesApi = {
  getFavorites: async (): Promise<Favorite[]> => {
    const response = await apiClient.get<Favorite[]>('/favorites');
    return response || [];
  },

  getFavoritesByType: async (type: FavoriteEntityType): Promise<Favorite[]> => {
    const response = await apiClient.get<Favorite[]>(`/favorites/${type}`);
    return response || [];
  },

  addFavorite: async (entityType: FavoriteEntityType, entityId: number): Promise<Favorite> => {
    const response = await apiClient.post<Favorite>('/favorites', {
      entity_type: entityType,
      entity_id: entityId,
    });
    return response;
  },

  removeFavorite: async (entityType: FavoriteEntityType, entityId: number): Promise<void> => {
    await apiClient.delete(`/favorites/${entityType}/${entityId}`);
  },

  toggleFavorite: async (entityType: FavoriteEntityType, entityId: number): Promise<{ is_favorite: boolean }> => {
    const response = await apiClient.post<{ is_favorite: boolean }>('/favorites/toggle', {
      entity_type: entityType,
      entity_id: entityId,
    });
    return response;
  },

  isFavorite: async (entityType: FavoriteEntityType, entityId: number): Promise<boolean> => {
    const response = await apiClient.get<{ is_favorite: boolean }>(`/favorites/check/${entityType}/${entityId}`);
    return response?.is_favorite || false;
  },

  getStats: async (): Promise<FavoriteStats> => {
    const response = await apiClient.get<FavoriteStats>('/favorites/stats');
    return response || {
      total_favorites: 0,
      business_favorites: 0,
      item_favorites: 0,
      service_favorites: 0,
      product_favorites: 0,
    };
  },
};

// ============================================
// Hooks
// ============================================

/**
 * Get all favorites
 */
export function useFavorites() {
  return useQuery({
    queryKey: ['customer', 'favorites'],
    queryFn: favoritesApi.getFavorites,
  });
}

/**
 * Get favorites by type
 */
export function useFavoritesByType(type: FavoriteEntityType) {
  return useQuery({
    queryKey: ['customer', 'favorites', type],
    queryFn: () => favoritesApi.getFavoritesByType(type),
  });
}

/**
 * Get favorite stats
 */
export function useFavoriteStats() {
  return useQuery({
    queryKey: ['customer', 'favorites', 'stats'],
    queryFn: favoritesApi.getStats,
  });
}

/**
 * Check if entity is favorited
 */
export function useIsFavorite(entityType: FavoriteEntityType, entityId: number) {
  return useQuery({
    queryKey: ['customer', 'favorites', 'check', entityType, entityId],
    queryFn: () => favoritesApi.isFavorite(entityType, entityId),
    enabled: !!entityId,
  });
}

/**
 * Add favorite
 */
export function useAddFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ entityType, entityId }: { entityType: FavoriteEntityType; entityId: number }) =>
      favoritesApi.addFavorite(entityType, entityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'favorites'] });
    },
  });
}

/**
 * Remove favorite
 */
export function useRemoveFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ entityType, entityId }: { entityType: FavoriteEntityType; entityId: number }) =>
      favoritesApi.removeFavorite(entityType, entityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'favorites'] });
    },
  });
}

/**
 * Toggle favorite
 */
export function useToggleFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ entityType, entityId }: { entityType: FavoriteEntityType; entityId: number }) =>
      favoritesApi.toggleFavorite(entityType, entityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'favorites'] });
    },
  });
}

