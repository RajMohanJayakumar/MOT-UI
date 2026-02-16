'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@mot/api-client';
import { useAuthStore } from '@mot/auth';
import { toast } from 'sonner';

/**
 * AdminApiErrorHandler Component
 * 
 * Handles 401 and 403 API errors globally for the admin app:
 * - 401 Unauthorized: Logout and redirect to login
 * - 403 Forbidden on admin routes: Show toast with clear error message
 *   - If user has admin role but gets 403, it's likely a JWT/role sync issue
 *   - Suggest refreshing or re-logging in
 * 
 * This component should be mounted once at the app level.
 */
export function AdminApiErrorHandler() {
  const router = useRouter();
  const { clearAuth, availableRoles } = useAuthStore();
  const hasSetupInterceptor = useRef(false);

  useEffect(() => {
    // Only set up once
    if (hasSetupInterceptor.current) return;
    hasSetupInterceptor.current = true;

    // Add error interceptor for admin API error handling
    apiClient.addErrorInterceptor(async (error) => {
      const status = error.response?.status;
      const url = error.config?.url || '';
      const isAdminRoute = url.includes('/admin/');

      // Handle 401 - Unauthorized (token invalid/expired)
      if (status === 401) {
        console.warn('[AdminApiErrorHandler] 401 Unauthorized - logging out');
        clearAuth();
        
        // Only redirect if in browser
        if (typeof window !== 'undefined') {
          toast.error('Session expired. Please log in again.');
          router.push('/auth/login?redirect=/dashboard');
        }
        throw error;
      }

      // Handle 403 - Forbidden on admin routes
      if (status === 403 && isAdminRoute) {
        const hasAdminRole = availableRoles?.some(
          role => role.role_name === 'admin' || role.role_name === 'super_admin'
        );

        const errorMessage = (error.response?.data as any)?.message || 'Admin access required';
        
        console.warn('[AdminApiErrorHandler] 403 Forbidden on admin route:', {
          url,
          hasAdminRole,
          message: errorMessage,
        });

        if (hasAdminRole) {
          // User has admin role but JWT doesn't have the right claims
          // This can happen if backend was restarted or role switch failed
          toast.error('Admin access required. Please refresh the page or log in again.', {
            description: 'Your session may need to be refreshed.',
            action: {
              label: 'Refresh',
              onClick: () => window.location.reload(),
            },
            duration: 10000,
          });
        } else {
          // User doesn't have admin role - redirect to customer app
          toast.error('You do not have admin permissions.', {
            description: 'Redirecting to customer app...',
          });
          
          setTimeout(() => {
            window.location.href = 'http://localhost:3001';
          }, 2000);
        }
      }

      // Re-throw the error so the calling code can handle it too
      throw error;
    });
  }, [router, clearAuth, availableRoles]);

  // This component doesn't render anything
  return null;
}

