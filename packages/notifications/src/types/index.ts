/**
 * Notification Types
 * Centralized notification system for all apps
 */

export type NotificationType = 
  | 'staff_invitation'
  | 'order_update'
  | 'booking_confirmation'
  | 'payment_received'
  | 'business_approved'
  | 'business_rejected'
  | 'system_announcement'
  | 'general';

export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Notification {
  id: string;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
  data?: Record<string, any>; // Additional data specific to notification type
  action_url?: string; // URL to navigate to when clicked
  action_label?: string; // Label for action button
}

export interface NotificationStore {
  notifications: Notification[];
  unreadCount: number;
  isOpen: boolean;

  // Actions
  addNotification: (_notification: Omit<Notification, 'id' | 'created_at' | 'read'>) => void;
  markAsRead: (_id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (_id: string) => void;
  clearAll: () => void;
  toggleOpen: () => void;
  setOpen: (_open: boolean) => void;

  // Fetch from API
  fetchNotifications: () => Promise<void>;
}

