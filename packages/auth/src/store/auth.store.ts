/**
 * SINGLE SOURCE OF TRUTH FOR AUTHENTICATION
 * 
 * This is the ONLY auth store in the application.
 * All auth state, tokens, user data, and roles are managed here.
 */

import { create, StateCreator } from 'zustand';
import { persist, createJSONStorage, StateStorage, PersistOptions } from 'zustand/middleware';

// ============================================
// STORAGE CONFIGURATION - Platform agnostic
// ============================================

// Flag to track if we're in React Native (no localStorage)
let isReactNativeEnvironment = false;

// Check if we're in React Native environment
const checkReactNativeEnvironment = (): boolean => {
  // Check for common React Native globals
  if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
    return true;
  }
  // Check for Expo runtime
  if (typeof global !== 'undefined' && (global as any).__expo) {
    return true;
  }
  // Check for lack of window/localStorage (typical in React Native)
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return true;
  }
  return false;
};

// Set this flag at module load time
isReactNativeEnvironment = checkReactNativeEnvironment();

// Default to a no-op storage for environments where localStorage is not available
const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

// Safely check for localStorage availability
const getDefaultStorage = (): StateStorage => {
  // If React Native environment, always use noopStorage
  if (isReactNativeEnvironment) {
    return noopStorage;
  }

  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      // Test localStorage availability
      const testKey = '__storage_test__';
      window.localStorage.setItem(testKey, testKey);
      window.localStorage.removeItem(testKey);
      return window.localStorage;
    } catch (e) {
      // localStorage not available (e.g., private browsing mode)
      return noopStorage;
    }
  }
  return noopStorage;
};

/**
 * Get the current storage adapter
 */
export const getAuthStorage = (): StateStorage => {
  return getDefaultStorage();
};

/**
 * Mark this as a React Native environment (skip persistence)
 * Call this at app startup before any auth imports
 */
export const setReactNativeEnvironment = (value: boolean = true): void => {
  isReactNativeEnvironment = value;
};

/**
 * Check if currently in React Native environment
 */
export const isNativeEnvironment = (): boolean => {
  return isReactNativeEnvironment;
};

// ============================================
// TYPES - Match backend exactly
// ============================================

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone_number?: string;
  is_active?: boolean;
  user_type?: 'customer' | 'business' | 'admin'; // From backend auth response
  created_at: string;
  updated_at?: string;
}

export interface BusinessContext {
  business_id: number;
  business_name: string;
  is_primary: boolean;
  role: 'owner';
}

export interface BranchContext {
  branch_id: number;
  branch_name: string;
  is_primary?: boolean;
  role: 'owner' | 'manager' | 'staff';
}

export interface CommunityContext {
  community_id: number;
  community_name: string;
  is_primary?: boolean;
  role: 'owner';
}

export interface AuthRole {
  role_id: number;
  role_name: string;
  description: string;
  business_id?: number | null;
  business_name?: string | null;
  branch_id?: number | null;
  branch_name?: string | null;
  is_active: boolean;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_at?: string;
}

// Impersonation types
export interface ImpersonationInfo {
  admin_id: number;
  admin_email: string;
  admin_name: string;
  started_at: number;
  target_user_id: number;
  target_context: 'customer' | 'business' | 'admin';
}

export interface AuthState {
  // Core state
  user: AuthUser | null;
  // NOTE: tokens are NOT stored here - they're in httpOnly cookies
  availableRoles: AuthRole[];
  activeRole: AuthRole | null;
  // New ownership contexts
  businessContexts: BusinessContext[];
  branchContexts: BranchContext[];
  communityContexts: CommunityContext[];
  // Active business/branch selection (persisted)
  activeBusinessId: number | null;
  activeBranchId: number | null;

  // Impersonation state
  isImpersonating: boolean;
  impersonationInfo: ImpersonationInfo | null;
  originalUser: AuthUser | null; // Store original admin user for UI display

  // UI state
  isAuthenticated: boolean;
  isLoading: boolean;
  hasHydrated: boolean;

  // Actions
	setAuth: (_user: AuthUser, _roles: AuthRole[], _activeRole: AuthRole | null, _businessContexts?: BusinessContext[], _branchContexts?: BranchContext[], _communityContexts?: CommunityContext[]) => void;
	updateUser: (_user: Partial<AuthUser>) => void;
	updateContexts: (_businessContexts: BusinessContext[], _branchContexts: BranchContext[], _communityContexts?: CommunityContext[]) => void;
	clearAuth: () => void;
	setLoading: (_loading: boolean) => void;
	setHydrated: (_hydrated: boolean) => void;
	switchRole: (_role: AuthRole) => void;
	setActiveBusinessId: (_businessId: number | null) => void;
	setActiveBranchId: (_branchId: number | null) => void;
  validateUser: () => Promise<boolean>;
  // Impersonation actions
  setImpersonation: (_info: ImpersonationInfo, _targetUser: AuthUser, _originalUser: AuthUser) => void;
  clearImpersonation: () => void;
}

// ============================================
// STORE
// ============================================

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      availableRoles: [],
      activeRole: null,
      businessContexts: [],
      branchContexts: [],
      communityContexts: [],
      activeBusinessId: null,
      activeBranchId: null,
      isAuthenticated: false,
      isLoading: false,
      hasHydrated: false,
      // Impersonation state
      isImpersonating: false,
      impersonationInfo: null,
      originalUser: null,

      // Set complete auth state (called after login)
      // NOTE: tokens are NOT stored - they're in httpOnly cookies
      setAuth: (user, roles, activeRole, businessContexts = [], branchContexts = [], communityContexts = []) => {
	        console.warn('[AuthStore] setAuth called:', {
          user: user?.email,
          rolesCount: roles.length,
          activeRole,
          activeRoleBusinessId: activeRole?.business_id,
          businessContextsCount: businessContexts.length,
          branchContextsCount: branchContexts.length,
          communityContextsCount: communityContexts.length,
        });
        // Set activeBusinessId to primary business or first available
        const primaryBusiness = businessContexts.find(b => b.is_primary) || businessContexts[0];
        const primaryBranch = branchContexts.find(b => b.is_primary) || branchContexts[0];
        set({
          user,
          availableRoles: roles,
          activeRole,
          businessContexts,
          branchContexts,
          communityContexts,
          activeBusinessId: primaryBusiness?.business_id ?? activeRole?.business_id ?? null,
          activeBranchId: primaryBranch?.branch_id ?? activeRole?.branch_id ?? null,
          isAuthenticated: true,
          isLoading: false,
        });
      },

      // Update user data (called after profile update)
      updateUser: (updates) => {
        const state = get();
        if (!state.user) return;

	        set({
	          user: {
	            ...state.user,
	            ...updates,
	          },
	        });
	        console.warn('[AuthStore] User data updated:', updates);
      },

      // Update ownership contexts
      updateContexts: (businessContexts, branchContexts, communityContexts = []) => {
	        set({ businessContexts, branchContexts, communityContexts });
	        console.warn('[AuthStore] Contexts updated:', { businessContexts, branchContexts, communityContexts });
      },

      // Clear all auth state (called on logout)
      clearAuth: () => {
        set({
          user: null,
          availableRoles: [],
          activeRole: null,
          businessContexts: [],
          branchContexts: [],
          communityContexts: [],
          isAuthenticated: false,
          isLoading: false,
          // Also clear impersonation state
          isImpersonating: false,
          impersonationInfo: null,
          originalUser: null,
        });
      },

      // Set impersonation state (called when admin impersonates a user)
      setImpersonation: (info, targetUser, originalUser) => {
        console.warn('[AuthStore] setImpersonation called:', {
          adminId: info.admin_id,
          targetUserId: info.target_user_id,
          targetContext: info.target_context,
        });
        set({
          isImpersonating: true,
          impersonationInfo: info,
          originalUser: originalUser,
          user: targetUser,
          isAuthenticated: true,
        });
      },

      // Clear impersonation state (called when admin stops impersonating)
      clearImpersonation: () => {
        const state = get();
        console.warn('[AuthStore] clearImpersonation called');
        // Restore original admin user
        if (state.originalUser) {
          set({
            user: state.originalUser,
            isImpersonating: false,
            impersonationInfo: null,
            originalUser: null,
          });
        } else {
          // If no original user, just clear impersonation flags
          set({
            isImpersonating: false,
            impersonationInfo: null,
            originalUser: null,
          });
        }
      },

      // Update loading state
      setLoading: (loading) => {
        set({ isLoading: loading });
      },

      // Set hydration complete
      setHydrated: (hydrated) => {
        const state = get();
	        console.warn('[AuthStore] setHydrated called:', {
          hydrated,
          activeRole: state.activeRole,
          activeRoleBusinessId: state.activeRole?.business_id,
        });
        set({ hasHydrated: hydrated });
      },

      // Switch active role
      switchRole: (role) => {
        set({ activeRole: role });
      },

      // Set active business ID (persisted to localStorage)
      setActiveBusinessId: (businessId) => {
	        console.warn('[AuthStore] setActiveBusinessId:', businessId);
        set({ activeBusinessId: businessId });
      },

      // Set active branch ID (persisted to localStorage)
      setActiveBranchId: (branchId) => {
	        console.warn('[AuthStore] setActiveBranchId:', branchId);
        set({ activeBranchId: branchId });
      },

      // Validate user still exists in database and update user data
      validateUser: async () => {
        const state = get();

        // Skip if not authenticated
        if (!state.isAuthenticated || !state.user) {
          return false;
        }

        try {
          const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';
          const response = await fetch(`${API_BASE_URL}/auth/me`, {
            method: 'GET',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
            },
          });

          // If 401, user is deleted/deactivated - auto logout
          if (response.status === 401) {
            console.warn('[AuthStore] User validation failed - auto logout');
            get().clearAuth();
            if (typeof window !== 'undefined') {
              window.location.href = '/auth/login';
            }
            return false;
          }

          // If successful, update user data in store
          if (response.ok) {
            const result = await response.json();
            if (result.data) {
              // Update user data and contexts while preserving other auth state
              set({
                user: {
                  id: result.data.id,
                  name: result.data.name,
                  email: result.data.email,
                  phone_number: result.data.phone_number,
                  is_active: result.data.is_active,
                  created_at: result.data.created_at || state.user.created_at,
                  updated_at: result.data.updated_at,
                },
                businessContexts: result.data.business_contexts || [],
                branchContexts: result.data.branch_contexts || [],
                communityContexts: result.data.community_contexts || [],
	              });
	              console.warn('[AuthStore] User data and contexts updated from /auth/me');
            }
            return true;
          }

          // Other errors - don't auto-logout, just return false
          return false;
        } catch (error) {
          console.error('[AuthStore] User validation error:', error);
          // Network errors - don't auto-logout
          return false;
        }
      },
    }),
    {
      name: 'mot-auth',
      // Use custom storage adapter (allows React Native to use AsyncStorage)
      storage: createJSONStorage(() => getAuthStorage()),
      // Persist user data, roles, and contexts (NOT tokens - they're in httpOnly cookies)
      partialize: (state) => ({
        user: state.user,
        availableRoles: state.availableRoles,
        activeRole: state.activeRole,
        businessContexts: state.businessContexts,
        branchContexts: state.branchContexts,
        communityContexts: state.communityContexts,
        activeBusinessId: state.activeBusinessId,
        activeBranchId: state.activeBranchId,
        isAuthenticated: state.isAuthenticated,
        // Impersonation state
        isImpersonating: state.isImpersonating,
        impersonationInfo: state.impersonationInfo,
        originalUser: state.originalUser,
      }),
      // Custom merge to ensure all properties are restored properly
	      merge: (persistedState: any, currentState: AuthState) => {
	        console.warn('[AuthStore] Merging persisted state:', {
          persistedActiveRole: persistedState?.activeRole,
          persistedActiveRoleBusinessId: persistedState?.activeRole?.business_id,
        });

        // Migration: Clear old data if business_owner role exists but has no business_name
        // This ensures users get the updated business_name field after backend update
        const hasBusinessOwnerRole = persistedState?.availableRoles?.some(
          (r: any) => r.role_name === 'business_owner' && r.business_id && !r.business_name
        );

	        if (hasBusinessOwnerRole) {
	          console.warn('[AuthStore] Detected old data format - clearing auth state. Please log in again.');
          return {
            ...currentState,
            user: null,
            availableRoles: [],
            activeRole: null,
            businessContexts: [],
            branchContexts: [],
            communityContexts: [],
            isAuthenticated: false,
          };
        }

        return {
          ...currentState,
          ...persistedState,
          // Ensure activeRole is fully restored with all properties
          activeRole: persistedState?.activeRole ? {
            ...persistedState.activeRole,
            // Explicitly preserve business_id and branch_id
            business_id: persistedState.activeRole.business_id ?? null,
            branch_id: persistedState.activeRole.branch_id ?? null,
            business_name: persistedState.activeRole.business_name ?? null,
            branch_name: persistedState.activeRole.branch_name ?? null,
          } : null,
          // Ensure contexts are restored
          businessContexts: persistedState?.businessContexts || [],
          branchContexts: persistedState?.branchContexts || [],
          communityContexts: persistedState?.communityContexts || [],
          // Restore active business/branch selection
          activeBusinessId: persistedState?.activeBusinessId ?? null,
          activeBranchId: persistedState?.activeBranchId ?? null,
          // Restore impersonation state
          isImpersonating: persistedState?.isImpersonating ?? false,
          impersonationInfo: persistedState?.impersonationInfo ?? null,
          originalUser: persistedState?.originalUser ?? null,
        };
      },
      // Set hydrated flag when rehydration completes
      onRehydrateStorage: () => {
        return (state, error) => {
          // Skip auto-hydration callback in React Native
          // NativeAuthProvider handles its own hydration via SecureStore
          if (isReactNativeEnvironment) {
            return;
          }
          if (state && !error) {
            state.setHydrated(true);
          }
        };
      },
      // Skip rehydration entirely in React Native to prevent infinite loops
      skipHydration: isReactNativeEnvironment,
    }
  )
);

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get primary role name from available roles
 */
export function getPrimaryRole(roles: AuthRole[]): string | null {
  if (!roles || roles.length === 0) return null;
  
  // Priority: admin > super_admin > business_owner > manager > staff > customer
  const priority = ['admin', 'super_admin', 'business_owner', 'manager', 'staff', 'customer'];
  
  for (const roleName of priority) {
    const role = roles.find(r => r.role_name === roleName);
    if (role) return role.role_name;
  }
  
  return roles[0].role_name;
}

/**
 * Check if user has a specific role
 */
export function hasRole(roles: AuthRole[], roleName: string): boolean {
  return roles.some(r => r.role_name === roleName);
}

/**
 * Get business ID from active role or first business role
 */
export function getBusinessId(activeRole: AuthRole | null, availableRoles: AuthRole[]): number | null {
  if (activeRole?.business_id) return activeRole.business_id;
  
  const businessRole = availableRoles.find(r => r.business_id);
  return businessRole?.business_id || null;
}

/**
 * Get branch ID from active role or first branch role
 */
export function getBranchId(activeRole: AuthRole | null, availableRoles: AuthRole[]): number | null {
  if (activeRole?.branch_id) return activeRole.branch_id;
  
  const branchRole = availableRoles.find(r => r.branch_id);
  return branchRole?.branch_id || null;
}

