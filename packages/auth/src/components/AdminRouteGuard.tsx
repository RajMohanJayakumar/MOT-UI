/**
 * Admin Route Guard
 * Protects admin routes - only accessible by admins and super admins
 * Refactored to use useAuth hook for consistency
 */

'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../hooks/useAuth';

interface AdminRouteGuardProps {
  children: React.ReactNode;
}

export const AdminRouteGuard: React.FC<AdminRouteGuardProps> = ({ children }) => {
  const router = useRouter();
  const { isAuthenticated, user, userType, isLoading, hasHydrated } = useAuth();

  useEffect(() => {
    // Wait for Zustand store hydration
    if (!hasHydrated) {
	      console.warn('[AdminRouteGuard] Waiting for Zustand hydration...');
      return;
    }

    // Wait for auth to load
    if (isLoading) {
	      console.warn('[AdminRouteGuard] Auth is loading...');
      return;
    }

	    console.warn('[AdminRouteGuard] Checking auth:', {
      isAuthenticated,
      user: user?.email,
      userType,
      hasAdminAccess: userType === 'admin'
    });

    // Not authenticated - redirect to login
    if (!isAuthenticated || !user) {
	      console.warn('[AdminRouteGuard] Not authenticated, redirecting to login');
      router.push('/auth/login?redirect=/admin');
      return;
    }

    // Check if user has admin access (user_type === 'admin')
    const hasAdminAccess = userType === 'admin';

    if (!hasAdminAccess) {
      // User doesn't have admin access - redirect based on their user type
	      console.warn('[AdminRouteGuard] No admin access, redirecting based on user type:', userType);
      if (userType === 'business') {
        router.push('/business');
      } else if (userType === 'customer') {
        router.push('/customer');
      } else {
        router.push('/');
      }
    }
  }, [isAuthenticated, user, userType, isLoading, hasHydrated, router]);

  // Show loading while hydrating or checking auth
  if (!hasHydrated || isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-sm text-text-muted">
            {!hasHydrated ? 'Loading...' : 'Verifying admin access...'}
          </p>
        </div>
      </div>
    );
  }

  // Check admin access
  const hasAdminAccess = userType === 'admin';

  if (!isAuthenticated || !user || !hasAdminAccess) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-sm text-text-muted">Redirecting...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

