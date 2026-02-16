'use client';

import { useQuery } from '@tanstack/react-query';
import {
  enhancedDiscoveryService,
  enhancedBusinessService,
  enhancedReviewService,
  type DiscoveryFilters,
} from '@mot/api-client';

/**
 * Hook for discovering businesses with filters
 * Mobile-first: Handles pagination, infinite scroll, and location-based search
 *
 * When latitude/longitude are provided, uses the nearby endpoint for distance-based
 * filtering and sorting. Otherwise, uses the standard discover endpoint.
 */
export function useDiscovery(filters: DiscoveryFilters) {
  const hasLocation = filters.latitude !== undefined && filters.longitude !== undefined;

  return useQuery({
    queryKey: ['discovery', 'businesses', filters],
    queryFn: async () => {
      // Use nearby endpoint when location is available for distance-based results
      if (hasLocation) {
        const { latitude, longitude, radius_km, ...otherFilters } = filters;
        const response = await enhancedDiscoveryService.getNearbyBusinesses(
          latitude!,
          longitude!,
          radius_km || 10,
          otherFilters
        );

        // If nearby returns no results, fallback to standard discover
        // This handles the case when user's location is far from businesses
        if (!response.data || response.data.length === 0) {
          const fallbackResponse = await enhancedDiscoveryService.discoverBusinesses(otherFilters);
          return fallbackResponse;
        }

        // Map distance_km to distance for BusinessCard compatibility
        return {
          ...response,
          data: response.data?.map((business) => ({
            ...business,
            distance: business.distance_km,
          })),
        };
      }

      // Standard discover endpoint without location
      const response = await enhancedDiscoveryService.discoverBusinesses(filters);
      return response;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes (formerly cacheTime)
    enabled: true,
    refetchOnMount: 'always', // Always refetch on mount to ensure fresh data
  });
}

/**
 * Hook for getting business categories
 */
export function useCategories() {
  return useQuery({
    queryKey: ['discovery', 'categories'],
    queryFn: async () => {
      const response = await enhancedDiscoveryService.getCategories();
      return response;
    },
    staleTime: 1000 * 60 * 30, // 30 minutes (categories don't change often)
    gcTime: 1000 * 60 * 60, // 1 hour
  });
}

/**
 * Hook for getting featured businesses
 */
export function useFeaturedBusinesses(city?: string, categoryId?: number) {
  return useQuery({
    queryKey: ['discovery', 'featured', city, categoryId],
    queryFn: async () => {
      const response = await enhancedDiscoveryService.getFeaturedBusinesses(city, categoryId);
      return response;
    },
    staleTime: 1000 * 60 * 10, // 10 minutes
    gcTime: 1000 * 60 * 20, // 20 minutes
  });
}

/**
 * Hook for getting nearby businesses based on location
 */
export function useNearbyBusinesses(
  latitude: number,
  longitude: number,
  radiusKm: number = 10,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: ['discovery', 'nearby', latitude, longitude, radiusKm],
    queryFn: async () => {
      const response = await enhancedDiscoveryService.getNearbyBusinesses(
        latitude,
        longitude,
        radiusKm
      );
      return response;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    enabled: enabled && !!latitude && !!longitude,
  });
}

/**
 * Hook for searching businesses by query
 */
export function useSearchBusinesses(
  searchQuery: string,
  filters?: Omit<DiscoveryFilters, 'search'>
) {
  return useQuery({
    queryKey: ['discovery', 'search', searchQuery, filters],
    queryFn: async () => {
      const response = await enhancedDiscoveryService.searchBusinesses(searchQuery, filters);
      return response;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5, // 5 minutes
    enabled: searchQuery.length >= 2, // Only search if query is at least 2 characters
  });
}

/**
 * Hook for getting trending businesses
 */
export function useTrendingBusinesses(city?: string, categoryId?: number, limit: number = 10) {
  return useQuery({
    queryKey: ['discovery', 'trending', city, categoryId, limit],
    queryFn: async () => {
      const response = await enhancedDiscoveryService.getTrendingBusinesses(city, categoryId, limit);
      return response;
    },
    staleTime: 1000 * 60 * 15, // 15 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
  });
}

/**
 * Hook for getting business by ID
 */
export function useBusinessById(businessId: number, enabled: boolean = true) {
  return useQuery({
    queryKey: ['business', businessId],
    queryFn: async () => {
      const response = await enhancedBusinessService.getBusinessById(businessId);
      return response;
    },
    staleTime: 1000 * 60 * 10, // 10 minutes
    gcTime: 1000 * 60 * 20, // 20 minutes
    enabled: enabled && !!businessId,
  });
}

/**
 * Hook for getting business reviews
 */
export function useBusinessReviews(businessId: number, page: number = 1, pageSize: number = 10) {
  return useQuery({
    queryKey: ['business', businessId, 'reviews', page, pageSize],
    queryFn: async () => {
      return await enhancedReviewService.getBusinessReviews(businessId, undefined, {
        page,
        page_size: pageSize,
      });
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    enabled: !!businessId,
  });
}

/**
 * Hook for getting personalized recommendations
 * Only shows for authenticated users
 */
export function useRecommendations(limit: number = 6, enabled: boolean = true) {
  return useQuery({
    queryKey: ['discovery', 'recommendations', limit],
    queryFn: async () => {
      try {
        const response = await enhancedDiscoveryService.getRecommendations(limit);
        return response;
      } catch {
        // Return empty array if recommendations fail (e.g., user not authenticated)
        return [];
      }
    },
    staleTime: 1000 * 60 * 15, // 15 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
    enabled,
  });
}

/**
 * Hook for getting popular businesses
 */
export function usePopularBusinesses(city?: string, categoryId?: number, limit: number = 6) {
  return useQuery({
    queryKey: ['discovery', 'popular', city, categoryId, limit],
    queryFn: async () => {
      const response = await enhancedDiscoveryService.getPopularBusinesses(city, categoryId, limit);
      return response;
    },
    staleTime: 1000 * 60 * 10, // 10 minutes
    gcTime: 1000 * 60 * 20, // 20 minutes
  });
}

