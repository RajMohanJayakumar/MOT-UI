/**
 * Business Hooks
 * React Query hooks for business-related data fetching
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enhancedBusinessService, type Business } from '@mot/api-client';
import React from 'react';

// ============================================
// Query Keys
// ============================================

export const businessKeys = {
  all: ['businesses'] as const,
  detail: (id: number) => ['businesses', id] as const,
  reviews: (id: number) => ['businesses', id, 'reviews'] as const,
  hours: (id: number) => ['businesses', id, 'hours'] as const,
};

// ============================================
// NOTE: useBusinessById and useBusinessReviews are exported from useDiscovery.ts
// Import them from there or from the hooks/index.ts barrel file.
// ============================================

// ============================================
// Business Hours Hook
// ============================================

export function useBusinessHours(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: businessKeys.hours(businessId),
    queryFn: () => enhancedBusinessService.getBusinessHours(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

// ============================================
// Favorite Business Mutation
// ============================================

export function useFavoriteBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (businessId: number) => enhancedBusinessService.toggleFavorite(businessId),
    onSuccess: (_, businessId) => {
      // Invalidate business detail to refresh favorite status
      queryClient.invalidateQueries({ queryKey: businessKeys.detail(businessId) });
    },
  });
}

// ============================================
// Share Business
// ============================================

export function useShareBusiness() {
  return useMutation({
    mutationFn: async (business: Business) => {
      if (navigator.share) {
        await navigator.share({
          title: business.name,
          text: business.description,
          url: window.location.href,
        });
      } else {
        // Fallback: Copy to clipboard
        await navigator.clipboard.writeText(window.location.href);
        return { method: 'clipboard' };
      }
      return { method: 'native' };
    },
  });
}

// ============================================
// Check if Business is Open
// ============================================

export function useIsBusinessOpen(businessId: number) {
  const { data: hoursData } = useBusinessHours(businessId);

  const isOpen = React.useMemo(() => {
    // Handle various response formats - could be array directly or wrapped in { data: [...] }
    const hours = Array.isArray(hoursData)
      ? hoursData
      : (hoursData as unknown as { data?: unknown[] })?.data;

    if (!hours || !Array.isArray(hours) || hours.length === 0) return false;

    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const currentTime = now.getHours() * 60 + now.getMinutes(); // Minutes since midnight

    const todayHours = hours.find((h: { day_of_week: number; is_closed?: boolean; open_time: string; close_time: string }) => h.day_of_week === dayOfWeek);
    if (!todayHours || todayHours.is_closed) return false;

    // Parse open/close times (assuming format "HH:MM")
    const [openHour, openMin] = todayHours.open_time.split(':').map(Number);
    const [closeHour, closeMin] = todayHours.close_time.split(':').map(Number);

    const openTime = openHour * 60 + openMin;
    const closeTime = closeHour * 60 + closeMin;

    return currentTime >= openTime && currentTime <= closeTime;
  }, [hoursData]);

  return isOpen;
}

