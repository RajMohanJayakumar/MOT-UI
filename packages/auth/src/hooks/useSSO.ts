/**
 * SSO Hook
 * Handles SSO login/signup API calls
 */

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/auth.store';
import { apiPost, apiGet } from '../utils/api-client';
import type { SSOProvider } from '../components/SSOButtons';

export interface SSOLoginResponse {
  is_error: boolean;
  message: string;
  data: {
    user: any;
    available_roles: any[];
    active_role: any;
    is_new_user: boolean;
  };
}

export interface LinkedProvider {
  provider: SSOProvider;
  email: string;
  name?: string;
  avatar_url?: string;
  linked_at: string;
}

export interface LinkedProvidersResponse {
  is_error: boolean;
  message: string;
  data: {
    providers: LinkedProvider[];
    has_password: boolean;
  };
}

export function useSSO() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  /**
   * Login or signup with SSO provider
   */
  const ssoLogin = useCallback(
    async (
      provider: SSOProvider,
      idToken: string,
      redirectPath: string = '/discover'
    ): Promise<{ success: boolean; isNewUser: boolean; error?: string }> => {
      try {
        const response = await apiPost('/auth/sso/login', {
          provider,
          id_token: idToken,
        });

        const data: SSOLoginResponse = await response.json();

        if (!data.data || data.is_error) {
          throw new Error(data.message || 'SSO login failed');
        }

        // Set auth state
        setAuth(
          data.data.user,
          data.data.available_roles || [],
          data.data.active_role || null
        );

        // Wait for persistence
        await new Promise((resolve) => setTimeout(resolve, 500));

        // Redirect
        router.push(redirectPath);

        return {
          success: true,
          isNewUser: data.data.is_new_user,
        };
      } catch (err: any) {
        return {
          success: false,
          isNewUser: false,
          error: err.message || 'SSO login failed',
        };
      }
    },
    [router, setAuth]
  );

  /**
   * Link an SSO provider to the current account
   */
  const linkProvider = useCallback(
    async (
      provider: SSOProvider,
      idToken: string
    ): Promise<{ success: boolean; error?: string }> => {
      try {
        const response = await apiPost('/auth/sso/link', {
          provider,
          id_token: idToken,
        });

        const data = await response.json();

        if (data.is_error) {
          throw new Error(data.message || 'Failed to link provider');
        }

        return { success: true };
      } catch (err: any) {
        return {
          success: false,
          error: err.message || 'Failed to link provider',
        };
      }
    },
    []
  );

  /**
   * Unlink an SSO provider from the current account
   */
  const unlinkProvider = useCallback(
    async (provider: SSOProvider): Promise<{ success: boolean; error?: string }> => {
      try {
        const response = await apiPost('/auth/sso/unlink', { provider });

        const data = await response.json();

        if (data.is_error) {
          throw new Error(data.message || 'Failed to unlink provider');
        }

        return { success: true };
      } catch (err: any) {
        return {
          success: false,
          error: err.message || 'Failed to unlink provider',
        };
      }
    },
    []
  );

  /**
   * Get linked providers for the current user
   */
  const getLinkedProviders = useCallback(async (): Promise<{
    providers: LinkedProvider[];
    hasPassword: boolean;
    error?: string;
  }> => {
    try {
      const response = await apiGet('/auth/sso/providers');

      const data: LinkedProvidersResponse = await response.json();

      if (data.is_error) {
        throw new Error(data.message || 'Failed to get linked providers');
      }

      return {
        providers: data.data?.providers || [],
        hasPassword: data.data?.has_password || false,
      };
    } catch (err: any) {
      return {
        providers: [],
        hasPassword: false,
        error: err.message || 'Failed to get linked providers',
      };
    }
  }, []);

  return {
    ssoLogin,
    linkProvider,
    unlinkProvider,
    getLinkedProviders,
  };
}

