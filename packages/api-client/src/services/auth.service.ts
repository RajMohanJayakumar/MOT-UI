/**
 * Enhanced Authentication Service for MOT Phase 4
 * Handles all authentication-related API calls
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  phone_number?: string;
  roles?: string[]; // Array of role names (e.g., ['customer'], ['customer', 'business_owner'])
}

export interface User {
  id: number;
  email: string;
  name: string;
  phone_number?: string;
  created_at: string;
  updated_at?: string;
}

export interface RoleResponse {
  role_id: number;
  role_name: string;
  description: string;
  business_id?: number | null;
  business_name?: string | null;
  branch_id?: number | null;
  branch_name?: string | null;
  is_active: boolean;
}

export interface ActiveRoleContext {
  role_id: number;
  role_name: string;
  business_id?: number | null;
  branch_id?: number | null;
  permissions: string[];
}

export interface AuthResponse {
  user: User;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  available_roles: RoleResponse[];
  active_role?: ActiveRoleContext | null;
}

export interface RoleSwitchRequest {
  role: 'customer' | 'business' | 'admin';
}

export interface TokenRefreshResponse {
  access_token: string;
  refresh_token: string;
}

// ============================================
// Service
// ============================================

export const authService = {
  /**
   * Login with email and password
   */
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/auth/login', credentials);
  },

  /**
   * Register new user
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/auth/register', data);
  },

  /**
   * Logout current user
   */
  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  /**
   * Get current user info
   */
  async getCurrentUser(): Promise<User> {
    return apiClient.get<User>('/auth/me');
  },

  /**
   * Switch user role (customer/business/admin)
   */
  async switchRole(role: RoleSwitchRequest): Promise<TokenRefreshResponse> {
    return apiClient.post<TokenRefreshResponse>('/auth/switch-role', role);
  },

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<TokenRefreshResponse> {
    return apiClient.post<TokenRefreshResponse>('/auth/refresh', {
      refresh_token: refreshToken,
    });
  },

  /**
   * Create guest user
   */
  async createGuestUser(): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/auth/guest');
  },

  /**
   * Convert guest user to registered user
   */
  async convertGuestToRegistered(data: RegisterRequest): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/auth/guest/convert', data);
  },

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string): Promise<void> {
    await apiClient.post('/auth/password-reset/request', { email });
  },

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/password-reset/confirm', {
      token,
      new_password: newPassword,
    });
  },

  /**
   * Change password (authenticated user)
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/password/change', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },

  /**
   * Verify email with token
   */
  async verifyEmail(token: string): Promise<void> {
    await apiClient.post('/auth/email/verify', { token });
  },

  /**
   * Resend verification email
   */
  async resendVerificationEmail(): Promise<void> {
    await apiClient.post('/auth/email/resend-verification');
  },
};

// Alias for backward compatibility
export const enhancedAuthService = authService;

export default authService;

