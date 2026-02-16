/**
 * Business Route Guard
 * Protects business routes - only accessible by business owners, managers, and staff
 * Allows business users without roles to access setup page
 */

'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '../store/auth.store';

interface BusinessRouteGuardProps {
  children: React.ReactNode;
}

export const BusinessRouteGuard: React.FC<BusinessRouteGuardProps> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, user, isLoading: authLoading, hasHydrated } = useAuthStore();

  useEffect(() => {
    // Wait for store to hydrate from localStorage
    if (!hasHydrated) {
	      console.warn('[BusinessRouteGuard] Waiting for hydration...');
      return;
    }

    // Wait for auth to load - CRITICAL: Don't redirect while loading
    if (authLoading) {
	      console.warn('[BusinessRouteGuard] Auth is loading, waiting...');
      return;
    }

	    console.warn('[BusinessRouteGuard] Auth loaded:', {
      isAuthenticated,
      hasUser: !!user,
      userType: user?.user_type,
      email: user?.email
    });

    // Not authenticated - redirect to login
    if (!isAuthenticated || !user) {
	      console.warn('[BusinessRouteGuard] Not authenticated, redirecting to login');
      router.push('/auth/login?redirect=/business');
      return;
    }

	    console.warn('[BusinessRouteGuard] User:', user.email, 'Type:', user.user_type, 'Path:', pathname);

    // Admin users should not access business routes - redirect to admin dashboard
    if (user.user_type === 'admin') {
	      console.warn('[BusinessRouteGuard] Admin user trying to access business route, redirecting to admin dashboard');
      router.replace('/admin/dashboard');
      return;
    }

    // Allow setup page for business users even without business roles
    // This is needed for new business users who haven't created their first business yet
    if (pathname === '/business/setup') {
      // Only check if user_type is business
      if (user.user_type !== 'business') {
	        console.warn('[BusinessRouteGuard] Not a business user on setup page, redirecting');
        router.push('/customer/discover');
      } else {
	        console.warn('[BusinessRouteGuard] Business user on setup page, allowing access');
      }
      return;
    }

    // For business users, allow access to all business routes
    // This prevents redirect loops after business creation
    if (user.user_type === 'business') {
	      console.warn('[BusinessRouteGuard] Business user accessing business route, allowing access');
      return;
    }

    // For non-business users, redirect to customer area
	    console.warn('[BusinessRouteGuard] Not a business user, redirecting to customer area');
    router.push('/customer/discover');
  }, [isAuthenticated, user, authLoading, hasHydrated, router, pathname]);

  // Show loading while hydrating or checking auth
  if (!hasHydrated || authLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-sm text-text-muted">
            {!hasHydrated ? 'Loading...' : 'Verifying access...'}
          </p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!isAuthenticated || !user) {
    return null;
  }

  // Admin users should not see business content
  if (user.user_type === 'admin') {
    return null;
  }

  // Allow setup page for business users
  if (pathname === '/business/setup' && user.user_type === 'business') {
    return <>{children}</>;
  }

  // Allow all business routes for business users
  // This prevents redirect loops after business creation
  if (user.user_type === 'business') {
    return <>{children}</>;
  }

  // For non-business users, don't render
  return null;
};

