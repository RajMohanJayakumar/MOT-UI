'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../hooks/useAuth';

// ============================================
// LOADING SPINNER
// ============================================

function LoadingSpinner({ message }: { message?: string }) {
  return (
    <div className="flex h-screen w-full items-center justify-center">
      <div className="text-center">
        <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
        <p className="text-sm text-text-muted">{message || 'Loading...'}</p>
      </div>
    </div>
  );
}

// ============================================
// ADMIN ROUTE GUARD
// ============================================

export function AdminRouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, user, activeRole, isLoading, logout } = useAuth();
  const [isReady, setIsReady] = useState(false);

  // Check if we're ready to render (either hydrated or timeout)
  useEffect(() => {
    // Give the store 100ms to hydrate from localStorage
    const timer = setTimeout(() => {
      setIsReady(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Wait until ready
    if (!isReady) return;

    // Wait for loading to complete
    if (isLoading) return;

    // Not authenticated - redirect to login
    if (!isAuthenticated || !user) {
      router.push('/auth/login?redirect=/admin');
      return;
    }

    // Check if user has admin or super_admin role
    const isAdmin = activeRole?.role_name === 'admin' || activeRole?.role_name === 'super_admin';

    // Not admin - redirect based on active role
    if (!isAdmin) {
      const roleName = activeRole?.role_name;

      // If business user, redirect to business dashboard
      if (roleName === 'business_owner' || roleName === 'manager' || roleName === 'staff') {
	        console.warn('[AdminRouteGuard] Business user trying to access admin area, redirecting to /business/dashboard');
        router.push('/business/dashboard');
        return;
      }

      // If customer, redirect to customer page
      if (roleName === 'customer') {
	        console.warn('[AdminRouteGuard] Customer trying to access admin area, redirecting to /customer/discover');
        router.push('/customer/discover');
        return;
      }

      // Unknown role - log out for security
      console.warn('[AdminRouteGuard] User has unknown role, logging out:', roleName);
      logout();
      router.push('/auth/login');
    }
  }, [isAuthenticated, user, activeRole, isReady, isLoading, router, logout]);

  // Show loading while not ready or still loading
  if (!isReady || isLoading) {
    return <LoadingSpinner message="Verifying admin access..." />;
  }

  // Check if user has admin or super_admin role
  const isAdmin = activeRole?.role_name === 'admin' || activeRole?.role_name === 'super_admin';

  // Not authenticated or not admin
  if (!isAuthenticated || !user || !isAdmin) {
    return null;
  }

  return <>{children}</>;
}

// ============================================
// BUSINESS ROUTE GUARD
// ============================================

export function BusinessRouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, user, activeRole, hasHydrated, isLoading, logout } = useAuth();

  useEffect(() => {
    // Wait for hydration
    if (!hasHydrated) return;

    // Wait for loading to complete
    if (isLoading) return;

    // Not authenticated - redirect to login
    if (!isAuthenticated || !user) {
      router.push('/auth/login?redirect=/business');
      return;
    }

    // Check if user has business role
    const isBusiness = activeRole?.role_name === 'business_owner' ||
                       activeRole?.role_name === 'manager' ||
                       activeRole?.role_name === 'staff';

    // Not business - redirect based on active role
    if (!isBusiness) {
      const roleName = activeRole?.role_name;

      // If user is customer, redirect to customer page
      if (roleName === 'customer') {
	        console.warn('[BusinessRouteGuard] Customer trying to access business area, redirecting to /customer/discover');
        router.push('/customer/discover');
        return;
      }

      // If admin, redirect to admin dashboard
      if (roleName === 'admin' || roleName === 'super_admin') {
        router.push('/admin/dashboard');
        return;
      }

      // Unknown role or no role - log out for security
      console.warn('[BusinessRouteGuard] User has unknown role, logging out:', roleName);
      logout();
      router.push('/auth/login');
    }
  }, [isAuthenticated, user, activeRole, hasHydrated, isLoading, router, logout]);

  // Show loading while hydrating or checking auth
  if (!hasHydrated || isLoading) {
    return <LoadingSpinner message="Verifying business access..." />;
  }

  // Check if user has business role
  const isBusiness = activeRole?.role_name === 'business_owner' ||
                     activeRole?.role_name === 'manager' ||
                     activeRole?.role_name === 'staff';

  // Not authenticated or not business
  if (!isAuthenticated || !user || !isBusiness) {
    return null;
  }

  return <>{children}</>;
}

// ============================================
// CUSTOMER ROUTE GUARD
// ============================================

export function CustomerRouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, user, hasHydrated, isLoading } = useAuth();

  useEffect(() => {
    // Wait for hydration
    if (!hasHydrated) return;

    // Wait for loading to complete
    if (isLoading) return;

    // Not authenticated - redirect to login
    if (!isAuthenticated || !user) {
      router.push('/auth/login?redirect=/customer');
      return;
    }
  }, [isAuthenticated, user, hasHydrated, isLoading, router]);

  // Show loading while hydrating or checking auth
  if (!hasHydrated || isLoading) {
    return <LoadingSpinner message="Loading..." />;
  }

  // Not authenticated
  if (!isAuthenticated || !user) {
    return null;
  }

  return <>{children}</>;
}

// ============================================
// AUTHENTICATED ROUTE GUARD (any logged in user)
// ============================================

export function AuthenticatedRouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, user, hasHydrated, isLoading } = useAuth();

  useEffect(() => {
    // Wait for hydration
    if (!hasHydrated) return;

    // Wait for loading to complete
    if (isLoading) return;

    // Not authenticated - redirect to login
    if (!isAuthenticated || !user) {
      router.push('/auth/login');
      return;
    }
  }, [isAuthenticated, user, hasHydrated, isLoading, router]);

  // Show loading while hydrating or checking auth
  if (!hasHydrated || isLoading) {
    return <LoadingSpinner />;
  }

  // Not authenticated
  if (!isAuthenticated || !user) {
    return null;
  }

  return <>{children}</>;
}

// ============================================
// GUEST ROUTE GUARD (only for non-authenticated users)
// ============================================

export function GuestRouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, userType, hasHydrated, isLoading } = useAuth();

  useEffect(() => {
    // Wait for hydration
    if (!hasHydrated) return;

    // Wait for loading to complete
    if (isLoading) return;

    // Already authenticated - redirect based on user type
    if (isAuthenticated) {
      if (userType === 'admin') {
        router.push('/admin/dashboard');
      } else if (userType === 'business') {
        router.push('/business/dashboard');
      } else {
        router.push('/customer/discover');
      }
    }
  }, [isAuthenticated, userType, hasHydrated, isLoading, router]);

  // Show loading while hydrating
  if (!hasHydrated || isLoading) {
    return <LoadingSpinner />;
  }

  // Already authenticated - don't show guest content
  if (isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

