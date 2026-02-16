/**
 * SINGLE AUTH HOOK - USE THIS EVERYWHERE
 * 
 * This is the ONLY auth hook in the application.
 * Import this instead of AuthContext or any other auth hook.
 */

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore, getPrimaryRole, hasRole, getBusinessId, getBranchId } from '../store/auth.store';
import type { AuthUser, AuthRole, ImpersonationInfo } from '../store/auth.store';

// ============================================
// BACKEND RESPONSE TYPES
// ============================================

interface BackendAuthResponse {
  access_token: string;
  refresh_token: string;
  expires_at: string;
  user: {
    id: number;
    name: string;
    email: string;
    phone_number?: string;
    user_type: 'customer' | 'business' | 'admin';
    created_at: string;
    updated_at?: string;
  };
  available_roles: Array<{
    role_id: number;
    role_name: string;
    description: string;
    business_id?: number | null;
    business_name?: string | null;
    branch_id?: number | null;
    branch_name?: string | null;
    is_active: boolean;
  }>;
  active_role?: {
    role_id: number;
    role_name: string;
    business_id?: number | null;
    branch_id?: number | null;
    permissions: string[];
  } | null;
}

// ============================================
// MAIN HOOK
// ============================================

export function useAuth() {
  const router = useRouter();
  const store = useAuthStore();
  // const roleStore = useRoleStore(); // Removed for package independence

  // Zustand persist middleware handles hydration automatically via onRehydrateStorage callback
  // No manual hydration needed here

  /**
   * Login - Call this after successful API login
   * NOTE: Tokens are in httpOnly cookies set by backend, not stored in localStorage
   */
  const login = useCallback(
    async (backendResponse: BackendAuthResponse) => {
      try {
        store.setLoading(true);

        // Validate backend response
        if (!backendResponse || !backendResponse.user) {
          throw new Error('Invalid login response from server');
        }

        // Extract data from backend response
        const user: AuthUser = {
          id: backendResponse.user.id,
          name: backendResponse.user.name,
          email: backendResponse.user.email,
          phone_number: backendResponse.user.phone_number,
          user_type: backendResponse.user.user_type,
          created_at: backendResponse.user.created_at,
          updated_at: backendResponse.user.updated_at,
        };

        const roles: AuthRole[] = backendResponse.available_roles || [];

        // Use backend's active_role if provided, otherwise determine based on priority
        // Priority: admin > super_admin > business_owner > manager > staff > customer
        let activeRole: AuthRole | null = null;

        if (backendResponse.active_role) {
          // Backend provided an active role - use it
          activeRole = roles.find(r => r.role_id === backendResponse.active_role?.role_id) || null;
        }

        // Fallback: If no active role from backend, determine based on priority
        if (!activeRole && roles.length > 0) {
          const primaryRoleName = getPrimaryRole(roles);
          activeRole = primaryRoleName
            ? roles.find(r => r.role_name === primaryRoleName) || roles[0] || null
            : roles[0] || null;
        }

        // Update auth store (this will also persist to localStorage via Zustand)
        // NOTE: Tokens are NOT stored - they're in httpOnly cookies
        store.setAuth(user, roles, activeRole);

        // Role store integration removed for package independence
        // Apps can implement their own role management if needed

        // Wait for Zustand persistence to complete (critical for E2E tests)
        // This ensures localStorage is synced before navigation
        await new Promise(resolve => setTimeout(resolve, 500));

        // Redirect based on active role (prioritize role over user_type)
        const activeRoleName = activeRole?.role_name;
        const userType = user.user_type;

        // Determine redirect path based on active role first, then user type
        let redirectPath = '/customer/discover';
        if (activeRoleName === 'admin' || activeRoleName === 'super_admin' || userType === 'admin') {
          redirectPath = '/admin/dashboard';
        } else if (activeRoleName === 'business_owner' || activeRoleName === 'manager' || activeRoleName === 'staff' || userType === 'business') {
          redirectPath = '/business/dashboard';
        }

        store.setLoading(false);

        // Use hard redirect to ensure navigation happens
        // router.push() was not working reliably in tests
        window.location.href = redirectPath;
      } catch (error) {
        store.setLoading(false);
        throw error;
      }
    },
    [store, router]
  );

  /**
   * Register - Call backend API and handle response
   * NOTE: Tokens are in httpOnly cookies set by backend, not stored in localStorage
   */
  const register = useCallback(
    async (data: {
      name: string;
      email: string;
      phone_number: string;
      password: string;
      roles: string[];
    }) => {
      try {
        store.setLoading(true);

        // Call backend API
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include', // Important: allows cookies to be set
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Registration failed' }));
          throw new Error(errorData.message || 'Registration failed');
        }

        // Backend wraps response in { is_error, message, data }
        const wrappedResponse = await response.json();

        if (wrappedResponse.is_error) {
          throw new Error(wrappedResponse.message || 'Registration failed');
        }

        // Extract the actual auth response from the data field
        const backendResponse: BackendAuthResponse = wrappedResponse.data;

        // Extract data from backend response
        const user: AuthUser = {
          id: backendResponse.user.id,
          name: backendResponse.user.name,
          email: backendResponse.user.email,
          phone_number: backendResponse.user.phone_number,
          user_type: backendResponse.user.user_type,
          created_at: backendResponse.user.created_at,
          updated_at: backendResponse.user.updated_at,
        };

        const roles: AuthRole[] = backendResponse.available_roles || [];

        // Use backend's active_role if provided, otherwise determine based on priority
        // Priority: admin > super_admin > business_owner > manager > staff > customer
        let activeRole: AuthRole | null = null;

        if (backendResponse.active_role) {
          // Backend provided an active role - use it
          activeRole = roles.find(r => r.role_id === backendResponse.active_role?.role_id) || null;
        }

        // Fallback: If no active role from backend, determine based on priority
        if (!activeRole && roles.length > 0) {
          const primaryRoleName = getPrimaryRole(roles);
          activeRole = primaryRoleName
            ? roles.find(r => r.role_name === primaryRoleName) || roles[0] || null
            : roles[0] || null;
        }

        // Update store (this will also persist to localStorage via Zustand)
        // NOTE: Tokens are NOT stored - they're in httpOnly cookies
        store.setAuth(user, roles, activeRole);

        // Role store integration removed for package independence
        // Apps can implement their own role management if needed

        // Wait for Zustand persistence to complete (critical for E2E tests)
        // This ensures localStorage is synced before navigation
        await new Promise(resolve => setTimeout(resolve, 500));

        store.setLoading(false);

        // Don't redirect here - let the calling component handle it
        // This allows for different redirect paths based on user type
      } catch (error) {
        console.error('[useAuth] Register error:', error);
        store.setLoading(false);
        throw error;
      }
    },
    [store]
  );

  /**
   * Logout - Clear all auth state and cookies
   */
  const logout = useCallback(async () => {
    try {
      // Call logout API to clear httpOnly cookies
      try {
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8080/motapp/v1';
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          credentials: 'include', // Send cookies
        });
      } catch (e) {
        // Ignore API errors on logout
      }

      // Clear store (localStorage will be cleared automatically by Zustand persist)
      store.clearAuth();

      // Redirect to login using Next.js router
      router.push('/auth/login');
    } catch (error) {
      console.error('[useAuth] Logout error:', error);
      throw error;
    }
  }, [store, router]);

  /**
   * Refresh tokens (handled by API client automatically)
   * NOTE: This is now handled by the API client interceptor
   * Tokens are in httpOnly cookies, so no manual refresh needed
   */
  const refreshTokens = useCallback(
    async () => {
      try {
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8080/motapp/v1';
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include', // Send cookies (refresh_token is in cookie)
        });

        if (!response.ok) {
          throw new Error('Token refresh failed');
        }

        // New tokens are set as cookies by backend
        // No need to update localStorage or store
        return;
      } catch (error) {
        console.error('[useAuth] Token refresh error:', error);
        // On refresh failure, logout
        await logout();
        throw error;
      }
    },
    [logout]
  );

  /**
   * Switch active role
   */
  const switchRole = useCallback(
    (role: AuthRole) => {
      store.switchRole(role);
    },
    [store]
  );

  /**
   * Impersonate a user (admin only)
   * Calls the backend API and updates the store with impersonation state
   */
  const impersonateUser = useCallback(
    async (userId: number, options?: { roleId?: number; businessId?: number; branchId?: number }) => {
      try {
        store.setLoading(true);

        // Store original user before impersonation
        const originalUser = store.user;
        if (!originalUser) {
          throw new Error('No authenticated user to impersonate from');
        }

        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';
        const response = await fetch(`${API_BASE_URL}/admin/impersonate/${userId}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            user_id: userId,
            role_id: options?.roleId,
            business_id: options?.businessId,
            branch_id: options?.branchId,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Impersonation failed' }));
          throw new Error(errorData.message || 'Impersonation failed');
        }

        const result = await response.json();
        if (result.is_error) {
          throw new Error(result.message || 'Impersonation failed');
        }

        const data = result.data;

        // Create target user from response
        const targetUser: AuthUser = {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          phone_number: data.user.phone_number,
          created_at: new Date().toISOString(),
        };

        // Create impersonation info
        const impersonationInfo: ImpersonationInfo = {
          admin_id: data.impersonation_info.admin_id,
          admin_email: data.impersonation_info.admin_email,
          admin_name: data.impersonation_info.admin_name,
          started_at: data.impersonation_info.started_at,
          target_user_id: data.impersonation_info.target_user_id,
          target_context: data.impersonation_info.target_context,
        };

        // Update store with impersonation state
        store.setImpersonation(impersonationInfo, targetUser, originalUser);

        store.setLoading(false);

        // Redirect based on target context
        let redirectPath = '/customer/discover';
        if (impersonationInfo.target_context === 'admin') {
          redirectPath = '/admin/dashboard';
        } else if (impersonationInfo.target_context === 'business') {
          redirectPath = '/business/dashboard';
        }

        window.location.href = redirectPath;
      } catch (error) {
        store.setLoading(false);
        throw error;
      }
    },
    [store]
  );

  /**
   * Stop impersonation and return to admin session
   */
  const stopImpersonation = useCallback(
    async () => {
      try {
        store.setLoading(true);

        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';
        const response = await fetch(`${API_BASE_URL}/admin/stop-impersonation`, {
          method: 'POST',
          credentials: 'include',
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Failed to stop impersonation' }));
          throw new Error(errorData.message || 'Failed to stop impersonation');
        }

        // Clear impersonation state and restore original user
        store.clearImpersonation();

        store.setLoading(false);

        // Redirect back to admin dashboard
        window.location.href = '/admin/dashboard';
      } catch (error) {
        store.setLoading(false);
        throw error;
      }
    },
    [store]
  );

  // Return everything the app needs
  return {
    // State
    user: store.user,
    // NOTE: tokens are NOT exposed - they're in httpOnly cookies
    availableRoles: store.availableRoles,
    activeRole: store.activeRole,
    isAuthenticated: store.isAuthenticated,
    isLoading: store.isLoading,
    hasHydrated: store.hasHydrated,
    // Ownership contexts
    businessContexts: store.businessContexts,
    branchContexts: store.branchContexts,
    communityContexts: store.communityContexts,
    // Active business/branch selection (persisted)
    activeBusinessId: store.activeBusinessId,
    activeBranchId: store.activeBranchId,
    // Impersonation state
    isImpersonating: store.isImpersonating,
    impersonationInfo: store.impersonationInfo,
    originalUser: store.originalUser,

    // Computed values
    primaryRole: getPrimaryRole(store.availableRoles),
    // businessId uses activeBusinessId (set via context switcher) with fallback to role-based ID
    businessId: store.activeBusinessId ?? getBusinessId(store.activeRole, store.availableRoles),
    // branchId uses activeBranchId (set via context switcher) with fallback to role-based ID
    branchId: store.activeBranchId ?? getBranchId(store.activeRole, store.availableRoles),
    // User type from backend response (customer, business, admin)
    userType: store.user?.user_type,

    // Actions
    login,
    register,
    logout,
    refreshTokens,
    switchRole,
    updateUser: store.updateUser,
    updateContexts: store.updateContexts,
    setActiveBusinessId: store.setActiveBusinessId,
    setActiveBranchId: store.setActiveBranchId,
    // Impersonation actions
    impersonateUser,
    stopImpersonation,

    // Helpers
    hasRole: (roleName: string) => hasRole(store.availableRoles, roleName),
  };
}

export default useAuth;

