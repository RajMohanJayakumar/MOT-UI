'use client';

import { useQuery } from '@tanstack/react-query';
import { enhancedDiscoveryService } from '@mot/api-client';

/**
 * Hook for fetching available cities with business counts
 */
export function useCities() {
  return useQuery({
    queryKey: ['cities'],
    queryFn: async () => {
      const cities = await enhancedDiscoveryService.getAvailableCities();
      return cities;
    },
    staleTime: 1000 * 60 * 30, // 30 minutes - cities don't change often
    gcTime: 1000 * 60 * 60, // 1 hour
  });
}

