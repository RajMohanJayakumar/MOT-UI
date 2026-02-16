"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

/**
 * Optimized React Query Configuration
 *
 * Performance improvements:
 * - Increased staleTime to reduce unnecessary refetches
 * - Increased cacheTime to keep data in memory longer
 * - Disabled aggressive refetching behaviors
 * - Configured retry logic for better UX
 */
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Cache Configuration
            staleTime: 5 * 60 * 1000, // 5 minutes - data is considered fresh for 5 min
            gcTime: 10 * 60 * 1000, // 10 minutes - keep unused data in cache for 10 min (renamed from cacheTime in v5)

            // Refetch Configuration - Disable aggressive refetching
            refetchOnMount: false, // Don't refetch on component mount if data is fresh
            refetchOnWindowFocus: false, // Don't refetch when window regains focus
            refetchOnReconnect: false, // Don't refetch when network reconnects
            refetchInterval: false, // Disable automatic polling by default

            // Retry Configuration
            retry: 1, // Only retry failed requests once
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff

            // Error Handling (throwOnError replaces useErrorBoundary in v5)
            throwOnError: false, // Don't throw errors to error boundary by default
          },
          mutations: {
            // Retry Configuration for mutations
            retry: 0, // Don't retry mutations by default
            throwOnError: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}

