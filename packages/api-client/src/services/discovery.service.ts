/**
 * Enhanced Discovery Service for MOT Phase 4
 * Handles business discovery, search, and filtering for customers
 */

import { apiClient } from '../core/http-client';
import { Business, PaginatedResponse } from './business.service';

// ============================================
// Types
// ============================================

export interface BusinessCategory {
  id: number;
  name: string;
  description: string;
  icon: string;
  is_active: boolean;
  sort_order: number;
}

export interface BusinessSubcategory {
  id: number;
  category_id: number;
  subcategory_code: string;
  subcategory_name: string;
  description: string;
  icon_url: string;
  display_order: number;
  is_active: boolean;
}

export interface DiscoveryFilters {
  category_id?: number;
  subcategory_id?: number;
  city?: string;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  radius_km?: number;
  min_rating?: number;
  is_featured?: boolean;
  is_open_now?: boolean;
  has_queue?: boolean;
  has_appointments?: boolean;
  has_products?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'distance' | 'rating' | 'name' | 'popularity';
  sort_order?: 'asc' | 'desc';
  status?: 'pending' | 'approved' | 'rejected'; // Business approval status (defaults to 'approved' on backend)
}

export interface BusinessWithDistance extends Business {
  distance_km?: number;
  is_open?: boolean;
  current_wait_time?: number;
}

export interface FeaturedBusiness {
  business: Business;
  featured_until: string;
  priority: number;
}

export interface PopularBusiness {
  business: Business;
  popularity_score: number;
  total_orders: number;
  total_bookings: number;
}

export interface CityInfo {
  city: string;
  state: string;
  country: string;
  business_count: number;
}

// ============================================
// Service
// ============================================

export const enhancedDiscoveryService = {
  // ============================================
  // Categories
  // ============================================

  /**
   * Get all business categories
   */
  async getCategories(): Promise<BusinessCategory[]> {
    return apiClient.get<BusinessCategory[]>('/business/categories');
  },

  /**
   * Get subcategories for a category
   */
  async getSubcategories(categoryId: number): Promise<BusinessSubcategory[]> {
    return apiClient.get<BusinessSubcategory[]>(
      `/categories/${categoryId}/subcategories`
    );
  },

  /**
   * Get available cities with business counts
   */
  async getAvailableCities(): Promise<CityInfo[]> {
    return apiClient.get<CityInfo[]>('/discover/cities');
  },

  // ============================================
  // Discovery & Search
  // ============================================

  /**
   * Discover businesses with filters
   */
  async discoverBusinesses(
    filters?: DiscoveryFilters
  ): Promise<PaginatedResponse<BusinessWithDistance>> {
    return apiClient.get<PaginatedResponse<BusinessWithDistance>>('/discover', { params: filters });
  },

  /**
   * Search businesses by name or description
   */
  async searchBusinesses(
    query: string,
    filters?: Omit<DiscoveryFilters, 'search'>
  ): Promise<PaginatedResponse<BusinessWithDistance>> {
    return apiClient.get<PaginatedResponse<BusinessWithDistance>>('/discover/search', {
      params: { search: query, ...filters },
    });
  },

  /**
   * Get nearby businesses based on location
   */
  async getNearbyBusinesses(
    latitude: number,
    longitude: number,
    radiusKm: number = 10,
    filters?: Omit<DiscoveryFilters, 'latitude' | 'longitude' | 'radius_km'>
  ): Promise<PaginatedResponse<BusinessWithDistance>> {
    return apiClient.get<PaginatedResponse<BusinessWithDistance>>('/discover/nearby', {
      params: { latitude, longitude, radius_km: radiusKm, ...filters },
    });
  },

  // ============================================
  // Featured & Popular
  // ============================================

  /**
   * Get featured businesses
   */
  async getFeaturedBusinesses(
    city?: string,
    categoryId?: number
  ): Promise<FeaturedBusiness[]> {
    return apiClient.get<FeaturedBusiness[]>('/discover/featured', {
      params: { city, category_id: categoryId },
    });
  },

  /**
   * Get popular businesses
   */
  async getPopularBusinesses(
    city?: string,
    categoryId?: number,
    limit: number = 10
  ): Promise<PopularBusiness[]> {
    return apiClient.get<PopularBusiness[]>('/discover/popular', {
      params: { city, category_id: categoryId, limit },
    });
  },

  /**
   * Get trending businesses
   */
  async getTrendingBusinesses(
    city?: string,
    categoryId?: number,
    limit: number = 10
  ): Promise<Business[]> {
    return apiClient.get<Business[]>('/discover/trending', {
      params: { city, category_id: categoryId, limit },
    });
  },

  // ============================================
  // Recommendations
  // ============================================

  /**
   * Get personalized recommendations for user
   */
  async getRecommendations(limit: number = 10): Promise<Business[]> {
    return apiClient.get<Business[]>('/discover/recommendations', {
      params: { limit },
    });
  },

  /**
   * Get similar businesses
   */
  async getSimilarBusinesses(businessId: number, limit: number = 5): Promise<Business[]> {
    return apiClient.get<Business[]>(
      `/discover/similar/${businessId}`,
      { params: { limit } }
    );
  },

  // ============================================
  // Autocomplete
  // ============================================

  /**
   * Autocomplete search suggestions
   */
  async getSearchSuggestions(query: string, limit: number = 10): Promise<string[]> {
    return apiClient.get<string[]>('/discover/autocomplete', {
      params: { query, limit },
    });
  },

  // ============================================
  // Filters
  // ============================================

  /**
   * Get available filter options for current search
   */
  async getFilterOptions(filters?: DiscoveryFilters): Promise<{
    categories: BusinessCategory[];
    cities: string[];
    states: string[];
    min_rating: number;
    max_rating: number;
  }> {
    return apiClient.get('/discover/filter-options', {
      params: filters,
    });
  },
};

export default enhancedDiscoveryService;

