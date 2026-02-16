/**
 * Notification Store
 * Centralized state management for notifications using Zustand
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { enhancedNotificationService } from '@mot/api-client';
import type { Notification, NotificationStore } from '../types';

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set, _get) => ({
      notifications: [],
      unreadCount: 0,
      isOpen: false,

      addNotification: (notification) => {
        const newNotification: Notification = {
          ...notification,
          id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          created_at: new Date().toISOString(),
          read: false,
        };

        set((state) => ({
          notifications: [newNotification, ...state.notifications],
          unreadCount: state.unreadCount + 1,
        }));
      },

      markAsRead: (id) => {
        set((state) => {
          const notification = state.notifications.find((n) => n.id === id);
          if (!notification || notification.read) return state;

          return {
            notifications: state.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n
            ),
            unreadCount: Math.max(0, state.unreadCount - 1),
          };
        });
      },

      markAllAsRead: () => {
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
          unreadCount: 0,
        }));
      },

      removeNotification: (id) => {
        set((state) => {
          const notification = state.notifications.find((n) => n.id === id);
          const wasUnread = notification && !notification.read;

          return {
            notifications: state.notifications.filter((n) => n.id !== id),
            unreadCount: wasUnread
              ? Math.max(0, state.unreadCount - 1)
              : state.unreadCount,
          };
        });
      },

      clearAll: () => {
        set({
          notifications: [],
          unreadCount: 0,
        });
      },

      toggleOpen: () => {
        set((state) => ({ isOpen: !state.isOpen }));
      },

      setOpen: (open) => {
        set({ isOpen: open });
      },

      fetchNotifications: async () => {
        try {
          const response = await enhancedNotificationService.getNotifications({
            page_size: 50,
            sort_order: 'desc',
          });
          const items = response.data || [];
          const mapped: Notification[] = items.map((n: any) => ({
            id: String(n.id),
            type: n.type || 'general',
            priority: n.priority || 'medium',
            title: n.title || 'Notification',
            message: n.message || '',
            read: n.is_read || false,
            created_at: n.created_at || new Date().toISOString(),
            action_url: n.data?.action_url,
            action_label: n.data?.action_label,
          }));
          set({
            notifications: mapped,
            unreadCount: mapped.filter((n) => !n.read).length,
          });
        } catch (error) {
          console.error('Failed to fetch notifications:', error);
        }
      },
    }),
    {
      name: 'mot-notifications',
      partialize: (state) => ({
        notifications: state.notifications,
        unreadCount: state.unreadCount,
      }),
    }
  )
);

