# @mot/audit-log

Generic audit log system for tracking user actions, changes, and system events across all MOT applications.

## Features

- ✅ **Generic & Reusable** - Can be used in any app or component
- ✅ **Type-Safe** - Full TypeScript support
- ✅ **React Query Integration** - Automatic caching and refetching
- ✅ **Advanced Filtering** - Multi-level AND/OR filter logic with complex queries
- ✅ **Multi-Column Sorting** - Sort by multiple columns simultaneously
- ✅ **Full-Text Search** - Search across all audit log fields
- ✅ **Role-Based Views** - Automatic scoping based on user role (customer, business owner, admin)
- ✅ **Multiple Display Modes** - Modal, Popover, Full-Page, and Table views
- ✅ **Export Support** - Export logs to CSV, JSON, or Excel
- ✅ **Column Visibility Toggle** - Show/hide columns as needed
- ✅ **TanStack Table** - Built on React Table v8 for maximum performance
- ✅ **UI Components** - Pre-built components for all use cases
- ✅ **Helper Functions** - Utilities for formatting and creating logs

## Installation

This package is part of the MOT monorepo and uses workspace protocol:

```json
{
  "dependencies": {
    "@mot/audit-log": "workspace:*"
  }
}
```

## Usage

### 1. Basic Usage - Fetching Logs

```tsx
import { useAuditLogs, AuditLogTable } from '@mot/audit-log';

function AuditLogsPage() {
  const { data, isLoading } = useAuditLogs({
    page: 1,
    page_size: 20,
  });

  return (
    <AuditLogTable
      logs={data?.data || []}
      isLoading={isLoading}
    />
  );
}
```

### 2. Creating Audit Logs

```tsx
import { useLogAction, auditActions } from '@mot/audit-log';

function BusinessApprovalButton({ business }) {
  const logAction = useLogAction();

  const handleApprove = async () => {
    // Approve business logic...
    
    // Log the action
    logAction(auditActions.approveBusiness(business.id, business.name));
  };

  return <button onClick={handleApprove}>Approve</button>;
}
```

### 3. Filtering Logs

```tsx
import { useAuditLogs } from '@mot/audit-log';

function UserAuditLogs({ userId }) {
  const { data } = useAuditLogs({
    actor_id: userId,
    event_type: ['user.update', 'user.role_assign'],
    severity: 'warning',
    start_date: '2024-01-01',
    end_date: '2024-12-31',
  });

  return <AuditLogTable logs={data?.data || []} />;
}
```

### 4. Exporting Logs

```tsx
import { useExportAuditLogs } from '@mot/audit-log';

function ExportButton() {
  const { mutate: exportLogs, isPending } = useExportAuditLogs();

  const handleExport = () => {
    exportLogs({
      filters: { severity: 'error' },
      format: 'csv',
    });
  };

  return (
    <button onClick={handleExport} disabled={isPending}>
      {isPending ? 'Exporting...' : 'Export Logs'}
    </button>
  );
}
```

### 5. Custom Audit Actions

```tsx
import { useLogAction } from '@mot/audit-log';

function CustomAction() {
  const logAction = useLogAction();

  const handleCustomAction = () => {
    logAction({
      event_type: 'generic.update',
      severity: 'info',
      action: 'Updated custom setting',
      description: 'Changed theme from light to dark',
      target_type: 'settings',
      target_id: 1,
      changes: [
        { field: 'theme', old_value: 'light', new_value: 'dark' },
      ],
    });
  };

  return <button onClick={handleCustomAction}>Update Setting</button>;
}
```

## API Reference

### Hooks

- `useAuditLogs(filters?)` - Fetch audit logs with optional filters
- `useAuditLog(id)` - Fetch a single audit log entry
- `useUserAuditLogs(userId, filters?)` - Fetch logs for a specific user
- `useBusinessAuditLogs(businessId, filters?)` - Fetch logs for a specific business
- `useTargetAuditLogs(targetType, targetId, filters?)` - Fetch logs for a specific target
- `useRoleBasedAuditLogs(userId, businessId, role, filters?)` - **NEW** Fetch logs with role-based scoping
- `useCanViewAuditLogs(userId, businessId, role, targetUserId?, targetBusinessId?)` - **NEW** Check view permissions
- `useCreateAuditLog()` - Create a new audit log entry
- `useExportAuditLogs()` - Export audit logs
- `useLogAction()` - Fire-and-forget logging (doesn't wait for response)

### Components

- `AuditLogTable` - Simple table component for displaying audit logs (legacy)
- `AdvancedAuditLogTable` - Advanced table with TanStack Table, filtering, sorting, search
- `AuditLogModal` - Modal dialog for viewing audit logs
- `AuditLogPopover` - Compact popover for recent activity notifications
- `AuditLogPage` - Full-page view with stats and analytics

### Utilities

- `getAuditEventIcon(eventType)` - Get emoji icon for event type
- `getAuditSeverityColor(severity)` - Get Tailwind color classes for severity
- `getAuditEventLabel(eventType)` - Get human-readable label for event type
- `formatChanges(changes)` - Format changes array for display
- `auditActions` - Pre-built audit log requests for common actions

## Event Types

The system supports the following event types:

- **Authentication**: `auth.login`, `auth.logout`, `auth.register`, `auth.password_reset`, `auth.role_switch`
- **User Management**: `user.create`, `user.update`, `user.delete`, `user.activate`, `user.deactivate`, `user.role_assign`, `user.role_revoke`
- **Business Management**: `business.create`, `business.update`, `business.delete`, `business.approve`, `business.reject`, `business.suspend`, `business.activate`
- **Category Management**: `category.create`, `category.update`, `category.delete`
- **Order Management**: `order.create`, `order.update`, `order.cancel`, `order.complete`, `order.refund`
- **Payment Management**: `payment.create`, `payment.update`, `payment.refund`, `payment.void`
- **Settings**: `settings.update`, `settings.reset`
- **System Events**: `system.error`, `system.warning`, `system.info`
- **Generic**: `generic.create`, `generic.read`, `generic.update`, `generic.delete`

## Advanced Usage

### Role-Based Audit Logs

```tsx
import { useRoleBasedAuditLogs } from '@mot/audit-log';

function MyAuditLogs({ userId, businessId, role }) {
  const { data, isLoading } = useRoleBasedAuditLogs(
    userId,
    businessId,
    role, // 'customer', 'business_owner', 'admin', etc.
    {
      severity: ['warning', 'error'],
      start_date: '2024-01-01',
    }
  );

  return <AdvancedAuditLogTable logs={data?.logs || []} />;
}
```

### Modal View

```tsx
import { AuditLogModal } from '@mot/audit-log';

function ViewLogsButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>View Logs</button>
      <AuditLogModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        logs={logs}
        totalCount={100}
        title="Audit Logs"
      />
    </>
  );
}
```

### Popover View

```tsx
import { AuditLogPopover } from '@mot/audit-log';

function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);

  return (
    <div className="relative">
      <button onClick={(e) => {
        setAnchorEl(e.currentTarget);
        setIsOpen(!isOpen);
      }}>
        <BellIcon />
      </button>
      <AuditLogPopover
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        logs={recentLogs}
        anchorEl={anchorEl}
        onViewAll={() => router.push('/audit-logs')}
      />
    </div>
  );
}
```

### Full-Page View

```tsx
import { AuditLogPage } from '@mot/audit-log';

export default function AuditLogsPage() {
  return (
    <AuditLogPage
      logs={logs}
      stats={stats}
      totalCount={totalCount}
      showStats={true}
      title="Audit Logs"
      description="Monitor all system activity"
    />
  );
}
```

## Examples

See `src/examples/AuditLogExamples.tsx` for complete usage examples.

## License

Private - Part of MOT monorepo

