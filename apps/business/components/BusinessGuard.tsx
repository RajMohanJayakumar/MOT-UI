'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { useAuthStore } from '@mot/auth';

interface BusinessGuardProps {
  children: React.ReactNode;
}

/**
 * BusinessGuard - Authentication guard for business routes
 *
 * Features:
 * - Waits for auth store hydration (prevents flash of unauthenticated content)
 * - Checks if user is authenticated
 * - Verifies user has business access via ownership model:
 *   - businessContexts (user owns businesses)
 *   - branchContexts (user owns/manages/works at branches)
 *   - Legacy role fallback for backward compatibility
 * - Allows business owners to access dashboard even without a business (for setup)
 * - Shows loading state during checks
 * - Redirects to login if not authenticated
 * - Redirects to no-access if user has no business access
 * - Skips auth check for public routes (login, register, etc.)
 *
 * Note: Access is determined by ownership contexts, not hardcoded role names.
 * The "manager" role is just a job title - actual access is via branchContexts.
 *
 * Mobile-friendly: Shows centered loading spinner
 */
export function BusinessGuard({ children }: BusinessGuardProps) {
  const { user, isAuthenticated, isLoading, hasHydrated, activeRole, businessId, availableRoles, hasRole, businessContexts, branchContexts } = useAuth();
  const { validateUser, switchRole } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [isValidating, setIsValidating] = useState(false);
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const [hasValidated, setHasValidated] = useState(false);
  const hasSwitchedRole = useRef(false);

  // Public routes that don't require authentication
  const publicRoutes = ['/auth/login', '/auth/register', '/auth/forgot-password'];
  const isPublicRoute = publicRoutes.some(route => pathname?.startsWith(route));

  // Routes that don't require a business (but require authentication and business access)
  // Business owners can access dashboard without a business (to create one via setup wizard)
  const noBusinessRequiredRoutes = ['/setup', '/no-access', '/dashboard'];
  const isNoBusinessRequiredRoute = noBusinessRequiredRoutes.some(route => pathname?.startsWith(route));

  // Helper: Check if user has any business access via ownership model
  const hasBusinessOwnership = (businessContexts?.length ?? 0) > 0;
  const hasBranchAccess = (branchContexts?.length ?? 0) > 0;

  // Legacy role check (for backward compatibility)
  const hasLegacyBusinessRole =
    hasRole('business_owner') ||
    hasRole('staff');

  // Combined access check: ownership model OR legacy role
  const hasAnyBusinessAccess = hasBusinessOwnership || hasBranchAccess || hasLegacyBusinessRole;

  // Check if user is a business owner (via ownership OR legacy role)
  const isBusinessOwner = hasBusinessOwnership || hasRole('business_owner');

  useEffect(() => {
    // Skip auth check for public routes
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
    if (!isAuthenticated) {
      router.push('/auth/login?redirect=/dashboard');
      return;
    }

    // Check if user has any business access (ownership model or legacy role)
    if (!hasAnyBusinessAccess) {
      router.push('/no-access');
      return;
    }

    // Auto-switch to business role if user has ownership but wrong active role
    const isBusinessUser =
      activeRole?.role_name === 'business_owner' ||
      activeRole?.role_name === 'staff';

    if (!isBusinessUser && hasLegacyBusinessRole && pathname !== '/no-access') {
      const autoSwitchToBusinessRole = async () => {
        if (hasSwitchedRole.current) return;

        hasSwitchedRole.current = true;
        setIsSwitchingRole(true);

        // Find the first business role to switch to (prefer business_owner)
        const businessRole = availableRoles.find(
          r => r.role_name === 'business_owner' || r.role_name === 'staff'
        );

        if (businessRole) {
          try {
            switchRole(businessRole);
          } catch {
            // Failed to switch role - continue with current role
          }
        }

        setIsSwitchingRole(false);
      };

      autoSwitchToBusinessRole();
      return;
    }

    // IMPORTANT: Business owners can access the dashboard even without a business
    // They can create their business, add services, add staff, etc.
    // The business will be in "pending" status until admin approves it
    // Staff need a business to access the dashboard (determined via branchContexts)
    if (!businessId && !isNoBusinessRequiredRoute) {
      if (!isBusinessOwner) {
        // Staff need a business to access the dashboard
        router.push('/no-access');
        return;
      }

      // Business owners without a business can proceed to dashboard
      // They will see a setup wizard or empty state to create their business
    }

    // CRITICAL SECURITY: Validate user still exists in database (once per page load)
    const validateUserInDB = async () => {
      if (hasValidated) return; // Already validated on this page load

      setHasValidated(true);
      setIsValidating(true);
      const isValid = await validateUser();
      setIsValidating(false);

      if (!isValid) {
        // validateUser already handles logout and redirect
      }
    };

    validateUserInDB();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, isLoading, hasHydrated, activeRole, businessId, router, isPublicRoute, pathname, validateUser, hasRole, availableRoles, businessContexts, branchContexts, switchRole, hasAnyBusinessAccess, hasLegacyBusinessRole, isBusinessOwner]);

  // Allow public routes to render without auth check
  if (isPublicRoute) {
    return <>{children}</>;
  }

  // Show loading state while auth is loading OR while store is hydrating OR while validating OR while switching role
  if (isLoading || !hasHydrated || isValidating || isSwitchingRole) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 text-sm md:text-base">
            {isSwitchingRole ? 'Switching to business mode...' : isValidating ? 'Verifying...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  // Don't render children if not authenticated (will redirect)
  // Allow if user has business access via ownership model
  const isBusinessUser =
    activeRole?.role_name === 'business_owner' ||
    activeRole?.role_name === 'staff' ||
    hasAnyBusinessAccess;

  // Allow rendering if on setup/no-access pages without business
  // IMPORTANT: Allow /no-access page to render even if active role is not a business role
  if (!isAuthenticated || (!isBusinessUser && pathname !== '/no-access')) {
    return null;
  }

  // For other pages, business owners can access without businessId
  // Staff need a businessId (via branchContexts)
  if (!businessId && !isNoBusinessRequiredRoute) {
    if (!isBusinessOwner) {
      return null;
    }
  }

  // Render children if authenticated and has business access
  return <>{children}</>;
}

