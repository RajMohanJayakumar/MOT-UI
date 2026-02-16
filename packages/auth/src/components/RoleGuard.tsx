/**
 * Role Guard Component
 * Protects routes based on user roles
 * Phase 6: Frontend Role Switching & UI
 */

'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/auth.store';
import { useAuth } from '../hooks/useAuth';

interface RoleGuardProps {
  children: React.ReactNode;
  requiredRoles: string[];
  fallbackPath?: string;
  showUnauthorized?: boolean;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({
  children,
  requiredRoles,
  fallbackPath = '/customer',
  showUnauthorized = false,
}) => {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { isLoading, hasRole } = useAuth();

  // Helper function to check if user has any of the required roles
  const hasAnyRoleName = (roleNames: string[]): boolean => {
    return roleNames.some(roleName => hasRole(roleName));
  };

  useEffect(() => {
    // Wait for auth and role loading
    if (isLoading) return;

    // Redirect to login if not authenticated
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    // Check if user has required role
    if (!hasAnyRoleName(requiredRoles)) {
      console.warn(
        `[RoleGuard] User does not have required roles: ${requiredRoles.join(', ')}`
      );
      router.push(fallbackPath);
    }
  }, [isAuthenticated, isLoading, hasAnyRoleName, requiredRoles, fallbackPath, router]);

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
          <p className="mt-4 text-sm text-text-muted">Checking permissions...</p>
        </div>
      </div>
    );
  }

  // Show unauthorized if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-sm text-text-muted">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  // Show unauthorized if user doesn't have required role
  if (!hasAnyRoleName(requiredRoles)) {
    if (showUnauthorized) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="max-w-md rounded-lg border border-red-200 bg-red-50 p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <svg
                className="h-6 w-6 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h2 className="mb-2 text-lg font-semibold text-red-900">Access Denied</h2>
	            <p className="mb-4 text-sm text-red-700">
	              You do not have permission to access this page.
	            </p>
            <p className="text-xs text-red-600">
              Required roles: {requiredRoles.join(', ')}
            </p>
            <button
              onClick={() => router.push(fallbackPath)}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-text hover:bg-red-700"
            >
              Go Back
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-sm text-text-muted">Redirecting...</p>
        </div>
      </div>
    );
  }

  // User has required role, render children
  return <>{children}</>;
};

/**
 * Higher-order component for role-based protection
 */
export function withRoleGuard<P extends object>(
  Component: React.ComponentType<P>,
  requiredRoles: string[],
  options?: {
    fallbackPath?: string;
    showUnauthorized?: boolean;
  }
) {
  return function RoleGuardedComponent(props: P) {
    return (
      <RoleGuard
        requiredRoles={requiredRoles}
        fallbackPath={options?.fallbackPath}
        showUnauthorized={options?.showUnauthorized}
      >
        <Component {...props} />
      </RoleGuard>
    );
  };
}

/**
 * Hook for checking role access in components
 */
export const useRoleAccess = (requiredRoles: string[]) => {
  const { activeRole, isLoading, hasRole, isAuthenticated } = useAuth();

  // Check if user has any of the required roles
  const hasAnyRequiredRole = requiredRoles.some(roleName => hasRole(roleName));
  const hasAccess = isAuthenticated && hasAnyRequiredRole;

  return {
    hasAccess,
    isLoading,
    activeRole,
    isAuthenticated,
  };
};

