'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { useAuthStore } from '@mot/auth';
import { roleService } from '@mot/api-client';

/**
 * AdminGuard Component
 *
 * Protects admin routes by verifying:
 * 1. User is authenticated
 * 2. User has admin or super_admin role in their available roles
 * 3. Auth store has hydrated (prevents flash of unauthenticated content)
 * 4. Calls /roles/switch API to get a new JWT with admin claims
 *
 * Redirects to login if not authenticated
 * Redirects to customer app if user doesn't have admin permissions
 */

interface AdminGuardProps {
  children: React.ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const { user, isAuthenticated, isLoading, hasHydrated, availableRoles, activeRole } = useAuth();
  const { validateUser, switchRole } = useAuthStore();
  const router = useRouter();
  const [isValidating, setIsValidating] = useState(false);
  // IMPORTANT: Start with true to prevent children from rendering before role switch completes
  // This prevents the race condition where API calls are made before JWT has admin claims
  const [isSwitchingRole, setIsSwitchingRole] = useState(true);
  const [hasValidated, setHasValidated] = useState(false); // Changed from useRef to useState to reset on page refresh
  const hasSwitchedRole = useRef(false);

  useEffect(() => {
    // Wait for auth to finish loading
    if (isLoading) {
      return;
    }

    // Wait for Zustand store to hydrate (prevents flash of unauthenticated content)
    if (!hasHydrated) {
      return;
    }

    // Check authentication
    if (!isAuthenticated) {
      setIsSwitchingRole(false); // No role switch needed - not authenticated
      router.push('/auth/login?redirect=/dashboard');
      return;
    }

    // Check if user has admin role in their available roles
    const adminRole = availableRoles?.find(
      role => role.role_name === 'admin' || role.role_name === 'super_admin'
    );

    if (!adminRole) {
      setIsSwitchingRole(false); // No role switch needed - no admin role
      // Redirect to customer app (different domain/port in monorepo setup)
      window.location.href = 'http://localhost:3001';
      return;
    }

    // Auto-switch to admin role to ensure JWT has admin claims
    // IMPORTANT: We must call the API at least once per session to ensure the JWT cookie
    // has the correct role_id claim. Even if localStorage shows activeRole as admin,
    // the JWT cookie might be stale from a previous customer session.
    const autoSwitchToAdminRole = async () => {
      if (hasSwitchedRole.current) {
        // Already switched in this browser session - just clear loading state
        setIsSwitchingRole(false);
        return;
      }

      hasSwitchedRole.current = true;

      try {
        // CRITICAL: Call the backend API to switch roles and get a new JWT with admin claims
        // This sets new httpOnly cookies with role_id in the JWT claims
        // Without this, the RequireAdminRole middleware will return 403
        await roleService.switchRole({
          role_id: adminRole.role_id,
          // Admin roles don't have business/branch context
          business_id: undefined,
          branch_id: undefined,
        });

        // Update local state to reflect the switch
        switchRole(adminRole);
      } catch {
        // If the API call fails, we should still try to continue
        // The backend might reject admin API calls, but we'll let those fail individually
        switchRole(adminRole);
      } finally {
        setIsSwitchingRole(false);
      }
    };

    autoSwitchToAdminRole();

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
  }, [isAuthenticated, user, isLoading, hasHydrated, availableRoles, activeRole, router, validateUser, switchRole]);

  // Show loading state while auth is loading OR while store is hydrating OR while validating OR while switching role
  if (isLoading || !hasHydrated || isValidating || isSwitchingRole) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 text-sm md:text-base">
            {isSwitchingRole ? 'Switching to admin mode...' : isValidating ? 'Verifying...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  // Check if user has admin role in available roles
  const hasAdminRole = availableRoles?.some(
    role => role.role_name === 'admin' || role.role_name === 'super_admin'
  );

  // If not authenticated or doesn't have admin role, don't render children (redirect will happen in useEffect)
  if (!isAuthenticated || !hasAdminRole) {
    return null;
  }

  return <>{children}</>;
}

