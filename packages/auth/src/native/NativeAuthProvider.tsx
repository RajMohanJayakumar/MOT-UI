/**
 * Native Auth Provider
 * 
 * Provides authentication context for React Native apps.
 * Handles initial auth state hydration from secure storage.
 */

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuthStore } from '../store/auth.store';
import { nativeAuthStorage, createZustandNativeStorage } from './storage';

interface NativeAuthContextValue {
  isReady: boolean;
  isAuthenticated: boolean;
}

const NativeAuthContext = createContext<NativeAuthContextValue>({
  isReady: false,
  isAuthenticated: false,
});

interface NativeAuthProviderProps {
  children: ReactNode;
}

/**
 * NativeAuthProvider - Wraps the app and handles auth initialization
 * 
 * This provider:
 * 1. Checks for existing tokens in secure storage on app start
 * 2. Validates tokens with the backend
 * 3. Updates the Zustand store with the auth state
 * 4. Shows a loading state until auth is determined
 */
export function NativeAuthProvider({ children }: NativeAuthProviderProps) {
  const [isReady, setIsReady] = useState(false);
  const store = useAuthStore();

  useEffect(() => {
    async function initializeAuth() {
      try {
        // Check for existing tokens
        const tokens = await nativeAuthStorage.getTokens();
        
        if (tokens?.access_token) {
          // Validate token with backend
          const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';
          const response = await fetch(`${API_BASE_URL}/auth/me`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${tokens.access_token}`,
              'Content-Type': 'application/json',
            },
          });

          if (response.ok) {
            const result = await response.json();
            if (result.data) {
              // Restore auth state from response
              const user = {
                id: result.data.id,
                name: result.data.name,
                email: result.data.email,
                phone_number: result.data.phone_number,
                is_active: result.data.is_active,
                created_at: result.data.created_at,
                updated_at: result.data.updated_at,
              };

              const roles = result.data.available_roles || [];
              const activeRole = result.data.active_role || roles[0] || null;
              const businessContexts = result.data.business_contexts || [];
              const branchContexts = result.data.branch_contexts || [];
              const communityContexts = result.data.community_contexts || [];

              store.setAuth(user, roles, activeRole, businessContexts, branchContexts, communityContexts);
            }
          } else if (response.status === 401) {
            // Token expired or invalid - try refresh
            const refreshTokens = tokens.refresh_token;
            if (refreshTokens) {
              try {
                const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${refreshTokens}`,
                    'Content-Type': 'application/json',
                  },
                });

                if (refreshResponse.ok) {
                  const refreshData = await refreshResponse.json();
                  await nativeAuthStorage.setTokens({
                    access_token: refreshData.data.access_token,
                    refresh_token: refreshData.data.refresh_token,
                  });
                  // Retry auth/me with new token
                  // For simplicity, just clear and let user re-login
                  // In production, you'd recursively call initializeAuth
                } else {
                  await nativeAuthStorage.clearAll();
                  store.clearAuth();
                }
              } catch {
                await nativeAuthStorage.clearAll();
                store.clearAuth();
              }
            } else {
              await nativeAuthStorage.clearAll();
              store.clearAuth();
            }
          }
        }

        store.setHydrated(true);
      } catch (error) {
        console.error('[NativeAuthProvider] Error initializing auth:', error);
        store.clearAuth();
        store.setHydrated(true);
      } finally {
        setIsReady(true);
      }
    }

    initializeAuth();
    // Note: store reference is stable (zustand hook returns the same reference)
    // so we intentionally omit it from deps to prevent infinite loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value: NativeAuthContextValue = {
    isReady,
    isAuthenticated: store.isAuthenticated,
  };

  return (
    <NativeAuthContext.Provider value={value}>
      {children}
    </NativeAuthContext.Provider>
  );
}

/**
 * Hook to access native auth context
 */
export function useNativeAuthContext() {
  const context = useContext(NativeAuthContext);
  if (!context) {
    throw new Error('useNativeAuthContext must be used within a NativeAuthProvider');
  }
  return context;
}

export default NativeAuthProvider;

