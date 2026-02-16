'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { useAuthStore } from '@mot/auth';

interface CustomerGuardProps {
  children: React.ReactNode;
}

// Public routes that don't require authentication
const PUBLIC_ROUTES = [
  '/',
  '/discover',
  '/business',
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
];

/**
 * CustomerGuard - Clean authentication guard for customer routes
 *
 * Features:
 * - Allows public routes (discover, business details) without authentication
 * - Waits for auth store hydration (prevents flash of unauthenticated content)
 * - Checks if user is authenticated for protected routes
 * - Customer role is IMPLICIT: Any authenticated user can act as a customer
 * - Shows loading state during checks
 * - Redirects to login if not authenticated (for protected routes)
 *
 * Mobile-friendly: Shows centered loading spinner
 */
export function CustomerGuard({ children }: CustomerGuardProps) {
  const { user, isAuthenticated, isLoading, hasHydrated } = useAuth();
  const { validateUser } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [isValidating, setIsValidating] = useState(false);
  const [hasValidated, setHasValidated] = useState(false);

  // Check if current route is public
	  const isPublicRoute = PUBLIC_ROUTES.some(route => {
    if (!pathname) return false;
    if (route === '/') return pathname === '/';
    if (route === '/business') return pathname.startsWith('/business/') || pathname === '/business';
    return pathname.startsWith(route);
  });

  useEffect(() => {
	    // Skip auth checks for public routes
	    if (isPublicRoute) {
	      return;
	    }

    // Wait for auth to load
    if (isLoading) {
      return;
    }

	    // CRITICAL: Wait for Zustand store to hydrate from localStorage
	    // Without this, isAuthenticated will be false on page reload until hydration completes
	    if (!hasHydrated) {
	      return;
	    }

	    // Check if user is authenticated
	    // NOTE: Customer role is IMPLICIT - any authenticated user can act as a customer
	    if (!isAuthenticated) {
	      router.push('/auth/login');
	      return;
	    }

    // CRITICAL SECURITY: Validate user still exists in database (once per page load)
    const validateUserInDB = async () => {
	      if (hasValidated) return; // Already validated on this page load

      setHasValidated(true);
      setIsValidating(true);
      const isValid = await validateUser();
      setIsValidating(false);

      if (!isValid) {
        console.warn('[CustomerGuard] User validation failed - user deleted/deactivated');
	        // validateUser already handles logout and redirect
	      }
    };

    validateUserInDB();
  }, [isAuthenticated, user, isLoading, hasHydrated, router, isPublicRoute, pathname, validateUser, hasValidated]);

  // For public routes, render immediately
  if (isPublicRoute) {
    return <>{children}</>;
  }

  // Show loading state while auth is loading OR while store is hydrating OR while validating
  if (isLoading || !hasHydrated || isValidating) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 text-sm md:text-base">
            {isValidating ? 'Verifying...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  // Don't render children if not authenticated (will redirect)
  // NOTE: Customer role is IMPLICIT - any authenticated user can act as a customer
  if (!isAuthenticated) {
    return null;
  }

  // Render children if authenticated (any user can be a customer)
  return <>{children}</>;
}

