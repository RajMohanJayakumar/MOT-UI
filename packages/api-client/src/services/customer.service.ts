/**
 * Customer Service
 * Handles customer profile and preferences API calls
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export interface CustomerProfile {
  id: number;
  name: string;
  email: string;
  phone_number: string;
  avatar?: string;
  user_type: string;
  total_orders: number;
  favorites_count: number;
  created_at: string;
  updated_at: string;
}

export interface UpdateProfileRequest {
  name?: string;
  phone?: string;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

export interface UserPreferences {
  email_notifications: boolean;
  sms_notifications: boolean;
  push_notifications: boolean;
  order_updates: boolean;
  promotions: boolean;
}

// ============================================
// Customer Service
// ============================================

class CustomerService {
  /**
   * Get customer profile
   */
  async getProfile(): Promise<CustomerProfile> {
    return apiClient.get<CustomerProfile>('/customer/profile');
  }

  /**
   * Update customer profile
   */
  async updateProfile(data: UpdateProfileRequest): Promise<CustomerProfile> {
    return apiClient.put<CustomerProfile>('/customer/profile', data);
  }

  /**
   * Change password
   */
  async changePassword(data: ChangePasswordRequest): Promise<void> {
    await apiClient.post<void>('/auth/password/change', data);
  }

  /**
   * Get user preferences
   */
  async getPreferences(): Promise<UserPreferences> {
    return apiClient.get<UserPreferences>('/user/preferences');
  }

  /**
   * Update user preferences
   */
  async updatePreferences(data: Partial<UserPreferences>): Promise<UserPreferences> {
    return apiClient.put<UserPreferences>('/user/preferences', data);
  }
}

export const customerService = new CustomerService();

