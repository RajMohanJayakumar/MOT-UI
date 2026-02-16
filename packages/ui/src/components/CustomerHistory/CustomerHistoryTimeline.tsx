/**
 * CustomerHistoryTimeline Component - MOT UI Foundation
 * Displays a timeline of customer history events
 */

import React from 'react';
import { clsx } from 'clsx';
import type { CustomerHistoryEvent, CustomerHistoryEventType } from '@mot/types';

export interface CustomerHistoryTimelineProps {
  events: CustomerHistoryEvent[];
	  onEventClick?: (_event: CustomerHistoryEvent) => void;
  className?: string;
  maxItems?: number;
  showLoadMore?: boolean;
  onLoadMore?: () => void;
  loading?: boolean;
}

const eventTypeConfig: Record<CustomerHistoryEventType, { icon: string; color: string; label: string }> = {
  order_placed: { icon: '🛒', color: 'bg-blue-100 text-blue-800', label: 'Order Placed' },
  order_completed: { icon: '✅', color: 'bg-green-100 text-green-800', label: 'Order Completed' },
  order_cancelled: { icon: '❌', color: 'bg-red-100 text-red-800', label: 'Order Cancelled' },
  service_booked: { icon: '📅', color: 'bg-purple-100 text-purple-800', label: 'Service Booked' },
  service_completed: { icon: '✨', color: 'bg-green-100 text-green-800', label: 'Service Completed' },
  service_cancelled: { icon: '🚫', color: 'bg-red-100 text-red-800', label: 'Service Cancelled' },
  queue_joined: { icon: '🎫', color: 'bg-yellow-100 text-yellow-800', label: 'Joined Queue' },
  queue_served: { icon: '🎉', color: 'bg-green-100 text-green-800', label: 'Served' },
  queue_left: { icon: '👋', color: 'bg-gray-100 text-gray-800', label: 'Left Queue' },
  note_added: { icon: '📝', color: 'bg-indigo-100 text-indigo-800', label: 'Note Added' },
  call_made: { icon: '📞', color: 'bg-teal-100 text-teal-800', label: 'Call Made' },
  call_received: { icon: '📲', color: 'bg-teal-100 text-teal-800', label: 'Call Received' },
  custom_field_updated: { icon: '📋', color: 'bg-orange-100 text-orange-800', label: 'Details Updated' },
  feedback_given: { icon: '⭐', color: 'bg-amber-100 text-amber-800', label: 'Feedback Given' },
  loyalty_earned: { icon: '🏆', color: 'bg-yellow-100 text-yellow-800', label: 'Points Earned' },
  loyalty_redeemed: { icon: '🎁', color: 'bg-pink-100 text-pink-800', label: 'Points Redeemed' },
  other: { icon: '📌', color: 'bg-gray-100 text-gray-800', label: 'Event' },
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
};

export const CustomerHistoryTimeline: React.FC<CustomerHistoryTimelineProps> = ({
  events,
  onEventClick,
  className,
  maxItems,
  showLoadMore,
  onLoadMore,
  loading,
}) => {
  const displayEvents = maxItems ? events.slice(0, maxItems) : events;

  if (events.length === 0 && !loading) {
    return (
      <div className={clsx('text-center py-8 text-text-muted', className)}>
        <p className="text-sm">No history events found</p>
      </div>
    );
  }

  return (
    <div className={clsx('relative', className)}>
      {/* Timeline line */}
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-card-border" />

      {/* Events */}
      <div className="space-y-4">
        {displayEvents.map((event) => {
          const config = eventTypeConfig[event.eventType] || eventTypeConfig.other;
          
          return (
            <div
              key={event.id}
              className={clsx(
                'relative pl-10 pr-4',
                onEventClick && 'cursor-pointer hover:bg-surface-muted/50 rounded-lg py-2 -my-2'
              )}
              onClick={() => onEventClick?.(event)}
            >
              {/* Timeline dot */}
              <div className={clsx(
                'absolute left-2 w-5 h-5 rounded-full flex items-center justify-center text-xs',
                config.color
              )}>
                {config.icon}
              </div>

              {/* Event content */}
              <div className="bg-card-bg border border-card-border rounded-lg p-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text">{event.summary}</p>
                    {event.details && (
                      <p className="text-xs text-text-muted mt-1 line-clamp-2">{event.details}</p>
                    )}
                  </div>
                  <span className="text-xs text-text-muted whitespace-nowrap">
                    {formatDate(event.createdAt)}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className={clsx('text-xs px-2 py-0.5 rounded-full', config.color)}>
                    {config.label}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Load more button */}
      {showLoadMore && onLoadMore && (
        <div className="mt-4 text-center">
          <button
            onClick={onLoadMore}
            disabled={loading}
            className="text-sm text-primary hover:text-primary/80 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && events.length === 0 && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="pl-10 pr-4 animate-pulse">
              <div className="bg-surface-muted rounded-lg p-3 h-20" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

CustomerHistoryTimeline.displayName = 'CustomerHistoryTimeline';

