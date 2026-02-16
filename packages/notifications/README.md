# @mot/notifications

Centralized notification system for all MOT applications (Customer, Business, Admin, Web).

## Features

- ✅ **Centralized Store**: Single source of truth for all notifications using Zustand
- ✅ **Persistent**: Notifications persist across page reloads
- ✅ **Real-time Updates**: Unread count badge with animations
- ✅ **Mobile-First**: Touch-friendly UI with 44px minimum touch targets
- ✅ **Responsive**: Works seamlessly on mobile, tablet, and desktop
- ✅ **Type-Safe**: Full TypeScript support
- ✅ **Flexible**: Support for multiple notification types and priorities
- ✅ **Action URLs**: Navigate to specific pages when clicking notifications
- ✅ **Filtering**: Filter by all/unread notifications
- ✅ **Batch Actions**: Mark all as read, clear all

## Installation

The package is already installed as a workspace dependency. To use it in your app:

```json
// apps/your-app/package.json
{
  "dependencies": {
    "@mot/notifications": "workspace:*"
  }
}
```

## Usage

### 1. Add NotificationBell to your navigation

```tsx
// apps/customer/components/CustomerNavigation.tsx
import { NotificationBell, NotificationCenter } from '@mot/notifications';

export function CustomerNavigation() {
  return (
    <nav>
      {/* Other nav items */}
      <NotificationBell />
      <NotificationCenter />
    </nav>
  );
}
```

### 2. Add notifications programmatically

```tsx
import { useNotifications } from '@mot/notifications';

function MyComponent() {
  const { addNotification } = useNotifications();

  const handleInvitation = (invitation) => {
    addNotification({
      type: 'staff_invitation',
      priority: 'high',
      title: 'New Staff Invitation',
      message: `You've been invited to join ${invitation.business.name}`,
      data: { invitation_id: invitation.id },
      action_url: '/invitations',
      action_label: 'View Invitation',
    });
  };

  return <button onClick={handleInvitation}>Send Invitation</button>;
}
```

### 3. Sync with API data

```tsx
// In your app's layout or a provider
import { useEffect } from 'react';
import { useNotifications, createStaffInvitationNotification } from '@mot/notifications';
import { usePendingInvitations } from '@/hooks/useStaff';

export function NotificationSync() {
  const { data: invitations } = usePendingInvitations();
  const { addNotification, notifications } = useNotifications();

  useEffect(() => {
    if (!invitations) return;

    const existingIds = notifications
      .filter(n => n.type === 'staff_invitation')
      .map(n => n.data?.invitation_id);

    invitations.forEach((invitation) => {
      if (!existingIds.includes(invitation.id)) {
        const notification = createStaffInvitationNotification(invitation);
        addNotification({
          ...notification,
          action_url: '/profile?tab=invitations', // Customize per app
        });
      }
    });
  }, [invitations, notifications, addNotification]);

  return null;
}
```

## Notification Types

- `staff_invitation` - Staff invitation notifications
- `order_update` - Order status updates
- `booking_confirmation` - Booking confirmations
- `payment_received` - Payment notifications
- `business_approved` - Business approval notifications
- `business_rejected` - Business rejection notifications
- `system_announcement` - System-wide announcements
- `general` - General notifications

## Priority Levels

- `low` - Low priority (gray)
- `medium` - Medium priority (blue)
- `high` - High priority (amber)
- `urgent` - Urgent priority (red)

## API

### useNotifications()

Returns the notification store with the following properties and methods:

```tsx
const {
  notifications,      // Notification[]
  unreadCount,        // number
  isOpen,             // boolean
  addNotification,    // (notification) => void
  markAsRead,         // (id) => void
  markAllAsRead,      // () => void
  removeNotification, // (id) => void
  clearAll,           // () => void
  toggleOpen,         // () => void
  setOpen,            // (open: boolean) => void
} = useNotifications();
```

### Components

- `<NotificationBell />` - Bell icon with unread count badge
- `<NotificationCenter />` - Modal with all notifications
- `<StaffInvitationModal />` - Modal for viewing/responding to staff invitations

## Styling

The package uses Tailwind CSS and follows the MOT design system. All components are mobile-first and responsive.

## License

Private - MOT Project

