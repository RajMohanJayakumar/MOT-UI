/**
 * CustomerHistorySummary Component - MOT UI Foundation
 * Displays a summary of customer activity
 */

import React from 'react';
import { clsx } from 'clsx';
import type { CustomerTimeline } from '@mot/types';

export interface CustomerHistorySummaryProps {
  timeline: CustomerTimeline;
  className?: string;
}

const formatDate = (dateString?: string): string => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const CustomerHistorySummary: React.FC<CustomerHistorySummaryProps> = ({
  timeline,
  className,
}) => {
  const { summary, customer } = timeline;

  return (
    <div className={clsx('bg-card-bg border border-card-border rounded-lg p-4', className)}>
      {/* Customer Info */}
      {customer && (
        <div className="mb-4 pb-4 border-b border-card-border">
          <h3 className="text-lg font-semibold text-text">
            {customer.name || customer.identifier || 'Customer'}
          </h3>
          {customer.email && (
            <p className="text-sm text-text-muted">{customer.email}</p>
          )}
          {customer.phone && (
            <p className="text-sm text-text-muted">{customer.phone}</p>
          )}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <p className="text-2xl font-bold text-primary">{summary.totalOrders}</p>
          <p className="text-xs text-text-muted">Orders</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-primary">{summary.totalServices}</p>
          <p className="text-xs text-text-muted">Services</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-primary">{summary.totalQueueVisits}</p>
          <p className="text-xs text-text-muted">Queue Visits</p>
        </div>
      </div>

      {/* Visit Dates */}
      <div className="mt-4 pt-4 border-t border-card-border grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-text-muted">First Visit</p>
          <p className="text-sm font-medium text-text">{formatDate(summary.firstVisit)}</p>
        </div>
        <div>
          <p className="text-xs text-text-muted">Last Visit</p>
          <p className="text-sm font-medium text-text">{formatDate(summary.lastVisit)}</p>
        </div>
      </div>
    </div>
  );
};

CustomerHistorySummary.displayName = 'CustomerHistorySummary';

