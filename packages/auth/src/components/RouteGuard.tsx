/**
 * Route Guard Component
 * Protects routes based on authentication and role requirements
 */

'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '../store/auth.store';

interface RouteGuardProps {
  children: React.ReactNode;
  requiredRoles?: string[];
  requireAuth?: boolean;
  redirectTo?: string;
}

export const RouteGuard: React.FC<RouteGuardProps> = ({
  children,
  requiredRoles = [],
  requireAuth = true,
  redirectTo,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, user, activeRole } = useAuthStore();
  // const { activeRole, canAccessRoute } = useRoleStore(); // Removed for package independence

  useEffect(() => {
    // Check authentication
    if (requireAuth && !isAuthenticated) {
      const returnUrl = encodeURIComponent(pathname);
      router.push(`/login?returnUrl=${returnUrl}`);
      return;
    }

    // Check role-based access (simplified without role store)
    if (requiredRoles.length > 0 && activeRole) {
      const hasRequiredRole = requiredRoles.includes(activeRole.role_name);
      if (!hasRequiredRole) {
        // Redirect based on active role
        if (redirectTo) {
          router.push(redirectTo);
        } else if (activeRole.role_name === 'super_admin') {
          router.push('/admin/dashboard');
        } else if (
          activeRole.role_name === 'business_owner' ||
          activeRole.role_name === 'business_manager' ||
          activeRole.role_name === 'business_staff'
        ) {
          router.push('/business/dashboard');
        } else {
          router.push('/home');
        }
      }
    }
  }, [
    isAuthenticated,
    user,
    activeRole,
    requiredRoles,
    requireAuth,
    redirectTo,
    pathname,
    router,
  ]);

  // Show nothing while checking auth
  if (requireAuth && !isAuthenticated) {
    return null;
  }

  // Show nothing while checking role access
  if (requiredRoles.length > 0 && activeRole) {
    const hasRequiredRole = requiredRoles.includes(activeRole.role_name);
    if (!hasRequiredRole) {
      return null;
    }
  }

  return <>{children}</>;
};

