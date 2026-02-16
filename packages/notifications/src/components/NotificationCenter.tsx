/**
 * Notification Center Component
 * Modal displaying all notifications with filtering and actions
 * Responsive: Mobile-first design with touch-friendly interactions
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  X, 
  Bell, 
  CheckCheck, 
  Trash2, 
  Briefcase, 
  ShoppingBag, 
  Calendar,
  CreditCard,
  Building,
  AlertCircle,
  Info
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNotificationStore } from '../store';
import type { Notification, NotificationType } from '../types';
import { cn } from '@mot/ui/lib/utils';

interface NotificationCenterProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const notificationIcons: Record<NotificationType, any> = {
  staff_invitation: Briefcase,
  order_update: ShoppingBag,
  booking_confirmation: Calendar,
  payment_received: CreditCard,
  business_approved: Building,
  business_rejected: Building,
  system_announcement: AlertCircle,
  general: Info,
};

const notificationColors: Record<NotificationType, string> = {
  staff_invitation: 'bg-blue-100 text-blue-600',
  order_update: 'bg-green-100 text-green-600',
  booking_confirmation: 'bg-purple-100 text-purple-600',
  payment_received: 'bg-emerald-100 text-emerald-600',
  business_approved: 'bg-green-100 text-green-600',
  business_rejected: 'bg-red-100 text-red-600',
  system_announcement: 'bg-amber-100 text-amber-600',
  general: 'bg-gray-100 text-gray-600',
};

export function NotificationCenter({ isOpen: controlledIsOpen, onClose: controlledOnClose }: NotificationCenterProps) {
  const router = useRouter();
  const { 
    notifications, 
    unreadCount, 
    isOpen: storeIsOpen, 
    setOpen, 
    markAsRead, 
    markAllAsRead, 
    removeNotification,
    clearAll 
  } = useNotificationStore();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : storeIsOpen;
  const handleClose = controlledOnClose || (() => setOpen(false));

  const filteredNotifications = filter === 'unread' 
    ? notifications.filter(n => !n.read)
    : notifications;

  const handleNotificationClick = (notification: Notification) => {
    // Mark as read
    if (!notification.read) {
      markAsRead(notification.id);
    }

    // Navigate if action URL exists
    if (notification.action_url) {
      router.push(notification.action_url);
      handleClose();
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    removeNotification(id);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-50 transition-opacity"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 pointer-events-none">
        <div 
          className={cn(
            'bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col pointer-events-auto',
            'mt-0 sm:mt-16'
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <Bell className="h-6 w-6 text-primary" />
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Notifications</h2>
                {unreadCount > 0 && (
                  <p className="text-sm text-gray-500">{unreadCount} unread</p>
                )}
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Actions Bar */}
          <div className="flex items-center justify-between gap-2 p-4 sm:px-6 sm:py-4 border-b border-gray-200 bg-gray-50">
            {/* Filter Tabs */}
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={cn(
                  'px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors min-h-[44px]',
                  filter === 'all'
                    ? 'bg-primary text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100'
                )}
              >
                All ({notifications.length})
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={cn(
                  'px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors min-h-[44px]',
                  filter === 'unread'
                    ? 'bg-primary text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100'
                )}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="p-2 hover:bg-white rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                  aria-label="Mark all as read"
                  title="Mark all as read"
                >
                  <CheckCheck className="h-5 w-5 text-gray-600" />
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={clearAll}
                  className="p-2 hover:bg-white rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                  aria-label="Clear all"
                  title="Clear all"
                >
                  <Trash2 className="h-5 w-5 text-gray-600" />
                </button>
              )}
            </div>
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto">
            {filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4">
                <Bell className="h-16 w-16 text-gray-300 mb-4" />
                <p className="text-gray-500 text-center">
                  {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredNotifications.map((notification) => {
                  const Icon = notificationIcons[notification.type];
                  const colorClass = notificationColors[notification.type];

                  return (
                    <div
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification)}
                      className={cn(
                        'p-4 sm:p-6 hover:bg-gray-50 transition-colors cursor-pointer',
                        !notification.read && 'bg-blue-50/50'
                      )}
                    >
                      <div className="flex gap-3 sm:gap-4">
                        {/* Icon */}
                        <div className={cn('p-2 rounded-full flex-shrink-0', colorClass)}>
                          <Icon className="h-5 w-5" />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h3 className={cn(
                              'text-sm sm:text-base font-semibold',
                              !notification.read && 'text-primary'
                            )}>
                              {notification.title}
                            </h3>
                            {!notification.read && (
                              <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />
                            )}
                          </div>

                          <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                            {notification.message}
                          </p>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-gray-500">
                              {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                            </span>

                            {notification.action_label && (
                              <span className="text-xs font-medium text-primary">
                                {notification.action_label} →
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Delete Button */}
                        <button
                          onClick={(e) => handleDelete(e, notification.id)}
                          className="p-2 hover:bg-gray-200 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center flex-shrink-0"
                          aria-label="Delete notification"
                        >
                          <Trash2 className="h-4 w-4 text-gray-400 hover:text-red-500" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

