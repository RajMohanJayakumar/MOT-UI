/**
 * NotificationSync Component
 * Syncs pending business approvals to notification center
 */

'use client';

import { useEffect, useRef } from 'react';
import { usePendingBusinesses } from '@mot/api-client';
import { useNotificationStore } from '@mot/notifications';

export function NotificationSync() {
  const { data: pendingBusinesses } = usePendingBusinesses({ page: 1, page_size: 100 });
  const { notifications, addNotification } = useNotificationStore();

  // Track which business IDs we've already created notifications for
  const processedBusinessIds = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!pendingBusinesses?.data) return;

    // Get existing business approval notification IDs from store
    const existingBusinessIds = new Set(
      notifications
        .filter((n) => n.type === 'business_approved' || n.type === 'business_rejected' || n.type === 'general')
        .map((n) => n.data?.business_id)
        .filter(Boolean)
    );

    // Add notifications for new pending businesses
    pendingBusinesses.data.forEach((business) => {
      // Skip if already in store or already processed in this session
      if (existingBusinessIds.has(business.id) || processedBusinessIds.current.has(business.id)) {
        return;
      }

      // Mark as processed before adding to prevent re-processing
      processedBusinessIds.current.add(business.id);

      addNotification({
        type: 'general',
        priority: 'high',
        title: 'New Business Pending Approval',
        message: `${business.name} is waiting for approval`,
        data: { business_id: business.id, business_name: business.name },
        action_url: `/admin/businesses?id=${business.id}`,
        action_label: 'Review Business',
      });
    });
    // Only depend on pendingBusinesses.data - NOT on notifications or addNotification
    // to prevent infinite loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingBusinesses?.data]);

  return null; // This component doesn't render anything
}

