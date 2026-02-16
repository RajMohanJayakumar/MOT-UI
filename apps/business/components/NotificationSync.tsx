/**
 * NotificationSync Component
 * Syncs business approval/rejection status to notification center
 */

'use client';

import { useEffect, useRef } from 'react';
import { useAuth } from '@mot/auth';
import { useQuery } from '@tanstack/react-query';
import { enhancedBusinessService } from '@mot/api-client';
import { useNotificationStore } from '@mot/notifications';

export function NotificationSync() {
  const { businessId } = useAuth();
  const { addNotification } = useNotificationStore();
  const previousStatusRef = useRef<string | null>(null);

  // Fetch business data to check status
  const { data: businessesData } = useQuery({
    queryKey: ['my-businesses'],
    queryFn: () => enhancedBusinessService.getMyBusinesses(),
    enabled: !!businessId,
    refetchInterval: 30000, // Refetch every 30 seconds to check for status changes
  });

  // Extract businesses array from API response (handles { data: Business[] } structure)
  const businesses = Array.isArray(businessesData) ? businessesData : (businessesData as any)?.data || [];
  const currentBusiness = businesses.find((b: any) => b.id === businessId);

  useEffect(() => {
    if (!currentBusiness) return;

    const currentStatus = currentBusiness.approval_status;

    // Check if status changed from pending to approved/rejected
    if (previousStatusRef.current === 'pending' && currentStatus !== 'pending') {
      // Status changed! Add notification
      if (currentStatus === 'approved') {
        addNotification({
          type: 'business_approved',
          priority: 'high',
          title: 'Business Approved! 🎉',
          message: `Congratulations! ${currentBusiness.name} has been approved and is now visible to customers.`,
          data: { business_id: currentBusiness.id, business_name: currentBusiness.name },
          action_url: '/business/settings',
          action_label: 'View Settings',
        });
      } else if (currentStatus === 'rejected') {
        addNotification({
          type: 'business_rejected',
          priority: 'urgent',
          title: 'Business Application Rejected',
          message: `Your business application for ${currentBusiness.name} was not approved. Please review the feedback and request a re-review.`,
          data: { business_id: currentBusiness.id, business_name: currentBusiness.name },
          action_url: '/business/settings',
          action_label: 'View Details',
        });
      }
    }

    // Update previous status
    previousStatusRef.current = currentStatus;
  }, [currentBusiness, addNotification]);

  return null; // This component doesn't render anything
}

