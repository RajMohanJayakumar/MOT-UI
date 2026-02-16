/**
 * Customer Favorites Service
 * Handles all favorite-related API calls for businesses, items, services, and products
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export type FavoriteEntityType = 'business' | 'item' | 'service' | 'product';

export interface CustomerFavorite {
  id: number;
  user_id: number;
  entity_type: FavoriteEntityType;
  entity_id: number;
  notes?: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
  // Populated fields from joins
  entity_name?: string;
  entity_image?: string;
  business_name?: string;
  branch_name?: string;
}

export interface FavoriteStats {
  total_favorites: number;
  by_type: {
    business: number;
    item: number;
    service: number;
    product: number;
  };
}

export interface AddFavoriteRequest {
  entity_type: FavoriteEntityType;
  entity_id: number;
  notes?: string;
  tags?: string[];
}

export interface UpdateFavoriteRequest {
  notes?: string;
  tags?: string[];
}

export interface ToggleFavoriteRequest {
  entity_type: FavoriteEntityType;
  entity_id: number;
}

export interface ToggleFavoriteResponse {
  is_favorite: boolean;
  message: string;
}

// ============================================
// API Functions
// ============================================

/**
 * Get all favorites for the current user
 */
export const getFavorites = async (): Promise<CustomerFavorite[]> => {
  return apiClient.get<CustomerFavorite[]>('/api/favorites');
};

/**
 * Get favorites by type
 */
export const getFavoritesByType = async (
  type: FavoriteEntityType
): Promise<CustomerFavorite[]> => {
  return apiClient.get<CustomerFavorite[]>(`/api/favorites/${type}`);
};

/**
 * Add a favorite
 */
export const addFavorite = async (
  request: AddFavoriteRequest
): Promise<CustomerFavorite> => {
  return apiClient.post<CustomerFavorite>('/api/favorites', request);
};

/**
 * Remove a favorite
 */
export const removeFavorite = async (
  type: FavoriteEntityType,
  entityId: number
): Promise<void> => {
  await apiClient.delete(`/api/favorites/${type}/${entityId}`);
};

/**
 * Update favorite notes/tags
 */
export const updateFavorite = async (
  id: number,
  request: UpdateFavoriteRequest
): Promise<CustomerFavorite> => {
  return apiClient.put<CustomerFavorite>(`/api/favorites/${id}`, request);
};

/**
 * Check if an entity is favorited
 */
export const isFavorite = async (
  type: FavoriteEntityType,
  entityId: number
): Promise<boolean> => {
  const response = await apiClient.get<{ is_favorite: boolean }>(
    `/api/favorites/check/${type}/${entityId}`
  );
  return response.data.is_favorite;
};

/**
 * Toggle favorite (add if not exists, remove if exists)
 */
export const toggleFavorite = async (
  request: ToggleFavoriteRequest
): Promise<ToggleFavoriteResponse> => {
  return apiClient.post<ToggleFavoriteResponse>(
    '/api/favorites/toggle',
    request
  );
};

/**
 * Get favorite statistics
 */
export const getFavoriteStats = async (): Promise<FavoriteStats> => {
  return apiClient.get<FavoriteStats>('/api/favorites/stats');
};

// ============================================
// Export all functions as default object
// ============================================

const favoritesService = {
  getFavorites,
  getFavoritesByType,
  addFavorite,
  removeFavorite,
  updateFavorite,
  isFavorite,
  toggleFavorite,
  getFavoriteStats,
};

export default favoritesService;

