/**
 * Native Auth Hook - React Native version of useAuth
 *
 * Uses React Navigation for navigation and nativeAuthStorage for token storage.
 * Maintains the same API as the web useAuth hook for consistency.
 */

import { useCallback } from 'react';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { useAuthStore, getPrimaryRole, hasRole, getBusinessId, getBranchId } from '../store/auth.store';
import { nativeAuthStorage } from './storage';
import type { AuthUser, AuthRole, ImpersonationInfo } from '../store/auth.store';

// Backend response types (same as web)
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

export function useNativeAuth() {
  const navigation = useNavigation();
  const store = useAuthStore();

  /**
   * Login - Call this after successful API login
   * Stores tokens securely and updates auth state
   */
  const login = useCallback(
    async (backendResponse: BackendAuthResponse) => {
      try {
        store.setLoading(true);

        if (!backendResponse || !backendResponse.user) {
          throw new Error('Invalid login response from server');
        }

        // Store tokens securely (native uses secure storage, not cookies)
        await nativeAuthStorage.setTokens({
          access_token: backendResponse.access_token,
          refresh_token: backendResponse.refresh_token,
        });

        // Extract user data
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

        // Determine active role
        let activeRole: AuthRole | null = null;
        if (backendResponse.active_role) {
          activeRole = roles.find(r => r.role_id === backendResponse.active_role?.role_id) || null;
        }
        if (!activeRole && roles.length > 0) {
          const primaryRoleName = getPrimaryRole(roles);
          activeRole = primaryRoleName
            ? roles.find(r => r.role_name === primaryRoleName) || roles[0] || null
            : roles[0] || null;
        }

        // Update auth store
        store.setAuth(user, roles, activeRole);
        store.setLoading(false);

        // Navigate to main screen (reset navigation stack)
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          })
        );
      } catch (error) {
        store.setLoading(false);
        throw error;
      }
    },
    [store, navigation]
  );

  /**
   * Register - Call backend API and handle response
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

        const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Registration failed' }));
          throw new Error(errorData.message || 'Registration failed');
        }

        const wrappedResponse = await response.json();
        if (wrappedResponse.is_error) {
          throw new Error(wrappedResponse.message || 'Registration failed');
        }

        const backendResponse: BackendAuthResponse = wrappedResponse.data;

        // Store tokens securely
        await nativeAuthStorage.setTokens({
          access_token: backendResponse.access_token,
          refresh_token: backendResponse.refresh_token,
        });

        // Extract user and roles
        const user: AuthUser = {
          id: backendResponse.user.id,
          name: backendResponse.user.name,
          email: backendResponse.user.email,
          phone_number: backendResponse.user.phone_number,
          user_type: backendResponse.user.user_type,
          created_at: backendResponse.user.created_at,
        };

        const roles: AuthRole[] = backendResponse.available_roles || [];
        let activeRole: AuthRole | null = null;
        if (backendResponse.active_role) {
          activeRole = roles.find(r => r.role_id === backendResponse.active_role?.role_id) || null;
        }
        if (!activeRole && roles.length > 0) {
          activeRole = roles.find(r => r.role_name === getPrimaryRole(roles)) || roles[0];
        }

        store.setAuth(user, roles, activeRole);
        store.setLoading(false);
      } catch (error) {
        store.setLoading(false);
        throw error;
      }
    },
    [store]
  );

  /**
   * Logout - Clear all auth state and tokens
   */
  const logout = useCallback(async () => {
    try {
      // Try to call logout API
      try {
        const tokens = await nativeAuthStorage.getTokens();
        if (tokens?.access_token) {
          const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';
          await fetch(`${API_BASE_URL}/auth/logout`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${tokens.access_token}`,
            },
          });
        }
      } catch (e) {
        // Ignore API errors on logout
      }

      // Clear all stored data
      await nativeAuthStorage.clearAll();
      store.clearAuth();

      // Navigate to login (reset navigation stack)
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Auth' }],
        })
      );
    } catch (error) {
      console.error('[useNativeAuth] Logout error:', error);
      throw error;
    }
  }, [store, navigation]);

  /**
   * Refresh tokens
   */
  const refreshTokens = useCallback(async () => {
    try {
      const tokens = await nativeAuthStorage.getTokens();
      if (!tokens?.refresh_token) {
        throw new Error('No refresh token available');
      }

      const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokens.refresh_token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Token refresh failed');
      }

      const data = await response.json();
      await nativeAuthStorage.setTokens({
        access_token: data.data.access_token,
        refresh_token: data.data.refresh_token,
      });
    } catch (error) {
      console.error('[useNativeAuth] Token refresh error:', error);
      await logout();
      throw error;
    }
  }, [logout]);

  /**
   * Get access token for API calls
   */
  const getAccessToken = useCallback(async (): Promise<string | null> => {
    const tokens = await nativeAuthStorage.getTokens();
    return tokens?.access_token || null;
  }, []);

  /**
   * Switch active role
   */
  const switchRole = useCallback((role: AuthRole) => {
    store.switchRole(role);
  }, [store]);

  return {
    // State
    user: store.user,
    availableRoles: store.availableRoles,
    activeRole: store.activeRole,
    isAuthenticated: store.isAuthenticated,
    isLoading: store.isLoading,
    hasHydrated: store.hasHydrated,
    businessContexts: store.businessContexts,
    branchContexts: store.branchContexts,
    communityContexts: store.communityContexts,
    activeBusinessId: store.activeBusinessId,
    activeBranchId: store.activeBranchId,
    isImpersonating: store.isImpersonating,
    impersonationInfo: store.impersonationInfo,

    // Computed values
    primaryRole: getPrimaryRole(store.availableRoles),
    businessId: store.activeBusinessId ?? getBusinessId(store.activeRole, store.availableRoles),
    branchId: store.activeBranchId ?? getBranchId(store.activeRole, store.availableRoles),
    userType: store.user?.user_type,

    // Actions
    login,
    register,
    logout,
    refreshTokens,
    getAccessToken,
    switchRole,
    updateUser: store.updateUser,
    setActiveBusinessId: store.setActiveBusinessId,
    setActiveBranchId: store.setActiveBranchId,

    // Helpers
    hasRole: (roleName: string) => hasRole(store.availableRoles, roleName),
  };
}

export default useNativeAuth;

