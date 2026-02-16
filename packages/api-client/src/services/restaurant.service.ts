/**
 * Restaurant Service
 * API service for restaurant-related operations
 */

import { apiClient } from '../core/http-client';
import {
  Restaurant,
  RestaurantFilters,
  RestaurantListResponse,
  MenuCategory,
} from '@/types/restaurant';
import { ApiResponse, PaginatedResponse } from '@/types/api';

export const restaurantService = {
  /**
   * Get list of restaurants with filters
   */
  async getRestaurants(
    filters?: RestaurantFilters,
    page: number = 1,
    pageSize: number = 20
  ): Promise<RestaurantListResponse> {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('pageSize', pageSize.toString());

    if (filters) {
      if (filters.search) params.append('search', filters.search);
      if (filters.category) params.append('category', filters.category);
      if (filters.cuisine) params.append('cuisine', filters.cuisine.join(','));
      if (filters.priceRange) params.append('priceRange', filters.priceRange.join(','));
      if (filters.rating) params.append('rating', filters.rating.toString());
      if (filters.isOpen !== undefined) params.append('isOpen', filters.isOpen.toString());
      if (filters.deliveryFee) params.append('deliveryFee', filters.deliveryFee.toString());
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
    }

    const response = await apiClient.get<PaginatedResponse<Restaurant>>(
      `/restaurants?${params.toString()}`
    );

    return {
      restaurants: response.data.data,
      total: response.data.total,
      page: response.data.page,
      pageSize: response.data.pageSize,
      hasMore: response.data.hasMore,
    };
  },

  /**
   * Get restaurant by ID
   */
  async getRestaurantById(id: string): Promise<Restaurant> {
    const response = await apiClient.get<ApiResponse<Restaurant>>(
      `/restaurants/${id}`
    );
    return response.data.data!;
  },

  /**
   * Get restaurant menu
   */
  async getRestaurantMenu(restaurantId: string): Promise<MenuCategory[]> {
    const response = await apiClient.get<ApiResponse<MenuCategory[]>>(
      `/restaurants/${restaurantId}/menu`
    );
    return response.data.data!;
  },

  /**
   * Get featured restaurants
   */
  async getFeaturedRestaurants(): Promise<Restaurant[]> {
    const response = await apiClient.get<ApiResponse<Restaurant[]>>(
      '/restaurants/featured'
    );
    return response.data.data!;
  },

  /**
   * Search restaurants
   */
  async searchRestaurants(query: string): Promise<Restaurant[]> {
    const response = await apiClient.get<ApiResponse<Restaurant[]>>(
      `/restaurants/search?q=${encodeURIComponent(query)}`
    );
    return response.data.data!;
  },

  /**
   * Get business categories (for filtering restaurants by type)
   */
  async getCategories(): Promise<string[]> {
    const response = await apiClient.get<ApiResponse<any[]>>(
      '/business/categories'
    );
    // Extract category names from the business category objects
    return response.data.data?.map((cat: any) => cat.name) || [];
  },

  /**
   * Get cuisines
   */
  async getCuisines(): Promise<string[]> {
    const response = await apiClient.get<ApiResponse<string[]>>(
      '/restaurants/cuisines'
    );
    return response.data.data!;
  },
};

