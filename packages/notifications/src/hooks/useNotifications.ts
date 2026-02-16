/**
 * useNotifications Hook
 * Convenience hook for accessing notification store
 */

'use client';

import { useEffect } from 'react';
import { useNotificationStore } from '../store';

/**
 * Main hook for notifications
 * Fetches notifications on mount
 */
export function useNotifications() {
  const store = useNotificationStore();

  useEffect(() => {
    // Fetch notifications on mount
    store.fetchNotifications();

    // Poll for new notifications every 30 seconds
    const interval = setInterval(() => {
      store.fetchNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return store;
}

/**
 * Helper function to create a staff invitation notification
 * Call this from your app when you detect a new invitation
 */
export function createStaffInvitationNotification(invitation: any) {
  return {
    type: 'staff_invitation' as const,
    priority: 'high' as const,
    title: 'New Staff Invitation',
    message: `You've been invited to join ${invitation.business?.name || 'a business'} as ${invitation.role?.role_name || 'staff'}`,
    data: {
      invitation_id: invitation.id,
      business_id: invitation.business_id,
      role_id: invitation.role_id,
    },
    action_url: '#', // Apps can override this
    action_label: 'View Invitation',
  };
}

