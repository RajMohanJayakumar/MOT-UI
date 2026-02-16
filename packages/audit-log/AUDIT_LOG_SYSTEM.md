# Comprehensive Audit Log System - Complete Implementation Guide

## 🎯 Overview

A production-ready, centralized audit log system for the MOT platform with:
- **Advanced Filtering**: Multi-level AND/OR filter logic
- **Multi-Column Sorting**: Sort by multiple fields simultaneously
- **Full-Text Search**: Search across all audit log fields
- **Role-Based Views**: Automatic scoping (customer, business owner, admin)
- **Multiple Display Modes**: Table, Modal, Popover, Full-Page
- **Export Functionality**: CSV, JSON, Excel
- **TanStack Table v8**: High-performance table with all features
- **TypeScript**: Fully typed with comprehensive type definitions

## 📦 Package Structure

```
MOT-Web/packages/audit-log/
├── src/
│   ├── components/
│   │   ├── AuditLogTable.tsx              # Legacy simple table
│   │   ├── AdvancedAuditLogTable.tsx      # ⭐ NEW: TanStack Table with all features
│   │   ├── AuditLogModal.tsx              # ⭐ NEW: Modal dialog view
│   │   ├── AuditLogPopover.tsx            # ⭐ NEW: Compact popover view
│   │   ├── AuditLogPage.tsx               # ⭐ NEW: Full-page with stats
│   │   └── index.ts
│   ├── hooks/
│   │   ├── useAuditLog.ts                 # Existing hooks
│   │   ├── useRoleBasedAuditLogs.ts       # ⭐ NEW: Role-based scoping
│   │   └── index.ts
│   ├── services/
│   │   ├── audit-log.service.ts           # ⭐ ENHANCED: Added queryLogs, getStats
│   │   └── index.ts
│   ├── types/
│   │   └── index.ts                       # ⭐ ENHANCED: Advanced types
│   ├── utils/
│   │   ├── audit-helpers.ts               # Helper functions
│   │   └── index.ts
│   ├── examples/
│   │   └── AuditLogExamples.tsx           # ⭐ NEW: Usage examples
│   ├── demo/
│   │   └── AuditLogDemo.tsx               # ⭐ NEW: Interactive demo
│   └── index.ts
├── package.json                            # ⭐ UPDATED: Added @tanstack/react-table
├── README.md                               # ⭐ UPDATED: Comprehensive docs
├── IMPLEMENTATION_SUMMARY.md               # ⭐ NEW: Implementation details
└── AUDIT_LOG_SYSTEM.md                    # ⭐ NEW: This file
```

## 🚀 Quick Start

### 1. Install Dependencies

Already installed via workspace:
```json
{
  "dependencies": {
    "@mot/audit-log": "workspace:*"
  }
}
```

### 2. Basic Usage

```tsx
import { AdvancedAuditLogTable } from '@mot/audit-log';

function MyAuditLogs() {
  return (
    <AdvancedAuditLogTable
      logs={logs}
      totalCount={100}
      onFilterChange={(filters) => console.log(filters)}
      onExport={(format) => console.log(format)}
    />
  );
}
```

### 3. Role-Based Usage

```tsx
import { useRoleBasedAuditLogs } from '@mot/audit-log';

function MyAuditLogs({ userId, businessId, role }) {
  const { data, isLoading } = useRoleBasedAuditLogs(
    userId,
    businessId,
    role, // 'customer', 'business_owner', 'admin'
    filters
  );

  return <AdvancedAuditLogTable logs={data?.logs || []} />;
}
```

## 🎨 Display Modes

### 1. Advanced Table (Standalone)
```tsx
<AdvancedAuditLogTable logs={logs} totalCount={100} />
```

### 2. Modal Dialog
```tsx
<AuditLogModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  logs={logs}
/>
```

### 3. Popover (Notifications)
```tsx
<AuditLogPopover
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  logs={recentLogs}
  onViewAll={() => router.push('/audit-logs')}
/>
```

### 4. Full Page (With Stats)
```tsx
<AuditLogPage
  logs={logs}
  stats={stats}
  showStats={true}
/>
```

## 🔐 Role-Based Access Control

### Automatic Scoping

| Role | Scope | Description |
|------|-------|-------------|
| **Customer** | `scope_user_id` | Only see their own activity |
| **Staff** | `scope_user_id` | Only see their own activity |
| **Manager** | `scope_business_id` | See activity on their business |
| **Business Owner** | `scope_business_id` | See activity on their business |
| **Admin** | No scope | See all activity (optional business filter) |
| **Super Admin** | No scope | See all activity (optional business filter) |

### Permission Checking

```tsx
import { useCanViewAuditLogs } from '@mot/audit-log';

const canView = useCanViewAuditLogs(
  userId,
  businessId,
  role,
  targetUserId,
  targetBusinessId
);
```

## 📊 Features

### Advanced Filtering

```tsx
const filters: AuditLogFilters = {
  severity: ['warning', 'error'],
  status: 'success',
  event_type: ['user.update', 'user.delete'],
  start_date: '2024-01-01',
  end_date: '2024-12-31',
  search: 'john',
};
```

### Multi-Column Sorting

```tsx
const sort: SortConfig[] = [
  { field: 'occurred_at', direction: 'desc' },
  { field: 'severity', direction: 'asc' },
];
```

### Export

```tsx
<AdvancedAuditLogTable
  onExport={(format) => {
    // format: 'csv' | 'json' | 'xlsx'
    exportLogs(filters, format);
  }}
/>
```

## 🔧 API Reference

### Components

- `AdvancedAuditLogTable` - Main table with all features
- `AuditLogModal` - Modal dialog view
- `AuditLogPopover` - Compact popover view
- `AuditLogPage` - Full-page with stats
- `AuditLogTable` - Legacy simple table

### Hooks

- `useRoleBasedAuditLogs(userId, businessId, role, filters)` - Role-based scoping
- `useCanViewAuditLogs(userId, businessId, role, targetUserId, targetBusinessId)` - Permission check
- `useAuditLogs(filters)` - Fetch logs
- `useCreateAuditLog()` - Create log
- `useExportAuditLogs()` - Export logs

### Types

- `AuditLogEntry` - Main log entry
- `AuditLogFilters` - Simple filters
- `AuditLogQuery` - Advanced query with nested filters
- `FilterGroup` - AND/OR filter logic
- `SortConfig` - Multi-column sorting
- `AuditLogResponse` - Paginated response
- `AuditLogStats` - Statistics

## 📝 Examples

See:
- `src/examples/AuditLogExamples.tsx` - Complete usage examples
- `src/demo/AuditLogDemo.tsx` - Interactive demo

## 🎯 Next Steps (Backend)

The frontend is complete. Backend implementation needed:

1. **Database Migration**
   - Add `scope_user_id`, `scope_business_id` columns
   - Add `source`, `app`, `correlation_id`, `occurred_at` columns
   - Add indexes

2. **API Endpoint**
   - POST /audit/query with nested filter support
   - Role-based scoping enforcement
   - Full-text search
   - Multi-column sorting

3. **Service Layer**
   - Build dynamic SQL from filter tree
   - Apply role-based WHERE clauses
   - Implement search across multiple fields

See `IMPLEMENTATION_SUMMARY.md` for detailed backend requirements.

## 📄 License

Proprietary - MOT Platform

