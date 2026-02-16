/**
 * Notification Bell Component
 * Bell icon with unread count badge
 * Responsive: Mobile-first design with touch-friendly targets
 */

'use client';

import { Bell } from 'lucide-react';
import { useNotifications } from '../hooks';
import { cn } from '@mot/ui/lib/utils';

interface NotificationBellProps {
  className?: string;
  iconClassName?: string;
  badgeClassName?: string;
  onClick?: () => void;
}

export function NotificationBell({
  className,
  iconClassName,
  badgeClassName,
  onClick,
}: NotificationBellProps) {
  const { unreadCount, toggleOpen } = useNotifications();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      toggleOpen();
    }
  };

  return (
    <button
      onClick={handleClick}
      className={cn(
        'relative p-2 hover:bg-muted rounded-full transition-colors touch-manipulation',
        'min-w-[44px] min-h-[44px] flex items-center justify-center',
        className
      )}
      aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
    >
      <Bell className={cn('h-5 w-5 lg:h-6 lg:w-6', iconClassName)} />
      
      {unreadCount > 0 && (
        <span
          className={cn(
            'absolute top-1 right-1 bg-red-500 text-white text-xs font-bold rounded-full',
            'min-w-[18px] h-[18px] flex items-center justify-center px-1',
            'animate-pulse',
            badgeClassName
          )}
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
}

