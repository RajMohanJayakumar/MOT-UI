/**
 * Notifications API Service
 * Handles all notification operations, preferences, and device management
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

// Types
export interface Notification {
  id: number;
  user_id: number;
  user_type: 'customer' | 'business';
  type: 'order' | 'booking' | 'queue' | 'review' | 'system';
  title: string;
  message: string;
  data: Record<string, string>; // JSON object
  priority: 'low' | 'normal' | 'high' | 'urgent';
  is_read: boolean;
  read_at?: string;
  action_url?: string;
  action_label?: string;
  image_url?: string;
  icon?: string;
  expires_at?: string;
  created_at: string;
}

export interface NotificationPreference {
  id: number;
  user_id: number;
  user_type: 'customer' | 'business';
  email_enabled: boolean;
  push_enabled: boolean;
  sms_enabled: boolean;
  order_notifications: boolean;
  booking_notifications: boolean;
  queue_notifications: boolean;
  review_notifications: boolean;
  marketing_notifications: boolean;
  system_notifications: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeviceToken {
  id: number;
  user_id: number;
  token: string;
  platform: 'ios' | 'android' | 'web';
  device_name?: string;
  is_active: boolean;
  last_used_at?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationStats {
  total_notifications: number;
  unread_notifications: number;
  read_notifications: number;
  by_type: {
    order: number;
    booking: number;
    queue: number;
    review: number;
    system: number;
  };
  by_priority: {
    low: number;
    normal: number;
    high: number;
    urgent: number;
  };
}

// API Functions

export const notificationsApi = {
  // Notifications
  getNotifications: async (filters?: {
    type?: string;
    is_read?: boolean;
    priority?: string;
  }): Promise<Notification[]> => {
    let url = `${API_BASE_URL}/user-notifications`;
    const params = new URLSearchParams();
    if (filters?.type) params.append('type', filters.type);
    if (filters?.is_read !== undefined) params.append('is_read', filters.is_read.toString());
    if (filters?.priority) params.append('priority', filters.priority);
    if (params.toString()) url += `?${params.toString()}`;
    
    const response = await fetch(url, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch notifications');
    const data = await response.json();
    return data.data;
  },

  getNotification: async (notificationId: number): Promise<Notification> => {
    const response = await fetch(`${API_BASE_URL}/user-notifications/${notificationId}`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch notification');
    const data = await response.json();
    return data.data;
  },

  createNotification: async (notification: {
    user_id: number;
    user_type: 'customer' | 'business';
    type: string;
    title: string;
    message: string;
    data?: Record<string, string>;
    priority?: string;
    action_url?: string;
    action_label?: string;
    image_url?: string;
    icon?: string;
    expires_at?: string;
  }): Promise<Notification> => {
    const response = await fetch(`${API_BASE_URL}/user-notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(notification),
    });
    if (!response.ok) throw new Error('Failed to create notification');
    const data = await response.json();
    return data.data;
  },

  sendBulkNotifications: async (notifications: {
    user_ids: number[];
    user_type: 'customer' | 'business';
    type: string;
    title: string;
    message: string;
    data?: Record<string, string>;
    priority?: string;
  }): Promise<{ sent: number; failed: number }> => {
    const response = await fetch(`${API_BASE_URL}/user-notifications/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(notifications),
    });
    if (!response.ok) throw new Error('Failed to send bulk notifications');
    const data = await response.json();
    return data.data;
  },

  markAsRead: async (notificationId: number): Promise<Notification> => {
    const response = await fetch(`${API_BASE_URL}/user-notifications/${notificationId}/read`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to mark notification as read');
    const data = await response.json();
    return data.data;
  },

  markAllAsRead: async (): Promise<{ updated: number }> => {
    const response = await fetch(`${API_BASE_URL}/user-notifications/read-all`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to mark all notifications as read');
    const data = await response.json();
    return data.data;
  },

  deleteNotification: async (notificationId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/user-notifications/${notificationId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete notification');
  },

  clearAllNotifications: async (): Promise<{ deleted: number }> => {
    const response = await fetch(`${API_BASE_URL}/user-notifications/clear-all`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to clear all notifications');
    const data = await response.json();
    return data.data;
  },

  // Preferences
  getPreferences: async (): Promise<NotificationPreference> => {
    const response = await fetch(`${API_BASE_URL}/notification-preferences`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch notification preferences');
    const data = await response.json();
    return data.data;
  },

  updatePreferences: async (preferences: Partial<NotificationPreference>): Promise<NotificationPreference> => {
    const response = await fetch(`${API_BASE_URL}/notification-preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(preferences),
    });
    if (!response.ok) throw new Error('Failed to update notification preferences');
    const data = await response.json();
    return data.data;
  },

  // Device Management
  registerDevice: async (device: {
    token: string;
    platform: 'ios' | 'android' | 'web';
    device_name?: string;
  }): Promise<DeviceToken> => {
    const response = await fetch(`${API_BASE_URL}/devices/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(device),
    });
    if (!response.ok) throw new Error('Failed to register device');
    const data = await response.json();
    return data.data;
  },

  unregisterDevice: async (token: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/devices/${token}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to unregister device');
  },

  // Statistics
  getNotificationStats: async (): Promise<NotificationStats> => {
    const response = await fetch(`${API_BASE_URL}/user-notifications/stats`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch notification stats');
    const data = await response.json();
    return data.data;
  },

  // Template Notifications
  sendTemplateNotification: async (template: {
    template_name: string;
    user_id: number;
    user_type: 'customer' | 'business';
    variables: Record<string, string>;
  }): Promise<Notification> => {
    const response = await fetch(`${API_BASE_URL}/user-notifications/template`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(template),
    });
    if (!response.ok) throw new Error('Failed to send template notification');
    const data = await response.json();
    return data.data;
  },
};

