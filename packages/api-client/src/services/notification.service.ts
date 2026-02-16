/**
 * Enhanced Notification Service for MOT Phase 4
 * Handles all notification-related API calls
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

// ============================================
// Types
// ============================================

export interface Notification {
  id: number;
  user_id: number;
  type: 'order' | 'queue' | 'appointment' | 'system' | 'promotion' | 'review';
  title: string;
  message: string;
  data?: any;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

export interface NotificationPreferences {
  id: number;
  user_id: number;
  email_enabled: boolean;
  push_enabled: boolean;
  sms_enabled: boolean;
  order_notifications: boolean;
  queue_notifications: boolean;
  appointment_notifications: boolean;
  promotion_notifications: boolean;
  system_notifications: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationListParams {
  page?: number;
  page_size?: number;
  type?: Notification['type'];
  is_read?: boolean;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at';
  sort_order?: 'asc' | 'desc';
}

export interface UpdatePreferencesRequest {
  email_enabled?: boolean;
  push_enabled?: boolean;
  sms_enabled?: boolean;
  order_notifications?: boolean;
  queue_notifications?: boolean;
  appointment_notifications?: boolean;
  promotion_notifications?: boolean;
  system_notifications?: boolean;
}

// ============================================
// Service
// ============================================

export const enhancedNotificationService = {
  // ============================================
  // Notification Management
  // ============================================

  /**
   * Get notifications
   */
  async getNotifications(
    params?: NotificationListParams
  ): Promise<PaginatedResponse<Notification>> {
    return apiClient.get<PaginatedResponse<Notification>>(
      '/notifications',
      { params }
    );
  },

  /**
   * Get notification by ID
   */
  async getNotificationById(notificationId: number): Promise<Notification> {
    return apiClient.get<Notification>(
      `/notifications/${notificationId}`
    );
  },

  /**
   * Get unread count
   */
  async getUnreadCount(): Promise<{ count: number }> {
    return apiClient.get('/notifications/unread/count');
  },

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: number): Promise<Notification> {
    return apiClient.put<Notification>(
      `/notifications/${notificationId}/read`
    );
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<{ count: number }> {
    return apiClient.put('/notifications/read-all');
  },

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: number): Promise<void> {
    await apiClient.delete(`/notifications/${notificationId}`)
  },

  /**
   * Delete all read notifications
   */
  async deleteAllRead(): Promise<{ count: number }> {
    return apiClient.delete('/notifications/read');
  },

  // ============================================
  // Notification Preferences
  // ============================================

  /**
   * Get notification preferences
   */
  async getPreferences(): Promise<NotificationPreferences> {
    return apiClient.get<NotificationPreferences>(
      '/notifications/preferences'
    );
  },

  /**
   * Update notification preferences
   */
  async updatePreferences(data: UpdatePreferencesRequest): Promise<NotificationPreferences> {
    return apiClient.put<NotificationPreferences>(
      '/notifications/preferences',
      data
    );
  },

  // ============================================
  // Push Notifications
  // ============================================

  /**
   * Register device for push notifications
   */
  async registerDevice(deviceToken: string, platform: 'ios' | 'android' | 'web'): Promise<void> {
    await apiClient.post('/notifications/devices', {
      device_token: deviceToken,
      platform,
    })
  },

  /**
   * Unregister device
   */
  async unregisterDevice(deviceToken: string): Promise<void> {
    await apiClient.delete('/notifications/devices', {
      data: { device_token: deviceToken },
    })
  },

  // ============================================
  // Test Notifications (Development)
  // ============================================

  /**
   * Send test notification (development only)
   */
  async sendTestNotification(type: Notification['type'], message: string): Promise<void> {
    await apiClient.post('/notifications/test', {
      type,
      message,
    })
  },
};

export default enhancedNotificationService;

