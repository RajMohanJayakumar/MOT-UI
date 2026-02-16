/**
 * Audit Log Types
 *
 * Comprehensive audit log system with advanced filtering, sorting, and search
 * Supports role-based views (user, business, admin) with proper scoping
 */

/**
 * Audit Event Types
 * Categorizes different types of actions that can be audited
 */
export type AuditEventType =
  // Authentication & Authorization
  | 'auth.login'
  | 'auth.logout'
  | 'auth.register'
  | 'auth.password_reset'
  | 'auth.password_change'
  | 'auth.email_change'
  | 'auth.phone_change'
  | 'auth.role_switch'
  | 'auth.2fa_enable'
  | 'auth.2fa_disable'
  | 'auth.login_failed'

  // User Management
  | 'user.create'
  | 'user.update'
  | 'user.delete'
  | 'user.activate'
  | 'user.deactivate'
  | 'user.role_assign'
  | 'user.role_revoke'
  | 'user.permission_grant'
  | 'user.permission_revoke'
  | 'user.impersonate'
  | 'user.stop_impersonate'

  // Business Management
  | 'business.create'
  | 'business.update'
  | 'business.delete'
  | 'business.approve'
  | 'business.reject'
  | 'business.suspend'
  | 'business.activate'
  | 'business.settings_update'
  | 'business.hours_update'
  | 'business.staff_add'
  | 'business.staff_remove'

  // Category Management
  | 'category.create'
  | 'category.update'
  | 'category.delete'

  // Order Management
  | 'order.create'
  | 'order.update'
  | 'order.cancel'
  | 'order.complete'
  | 'order.refund'
  | 'order.stage_change'

  // Service Management
  | 'service.create'
  | 'service.update'
  | 'service.delete'
  | 'service.book'
  | 'service.reschedule'
  | 'service.cancel'
  | 'service.stage_change'

  // Payment Management
  | 'payment.create'
  | 'payment.update'
  | 'payment.refund'
  | 'payment.void'

  // Settings
  | 'settings.update'
  | 'settings.reset'

  // Admin Actions
  | 'admin.override'
  | 'admin.export'
  | 'admin.import'
  | 'admin.permission_change'

  // System Events
  | 'system.error'
  | 'system.warning'
  | 'system.info'

  // Generic
  | 'generic.create'
  | 'generic.read'
  | 'generic.update'
  | 'generic.delete';

/**
 * Audit Event Severity
 */
export type AuditSeverity = 'info' | 'warning' | 'error' | 'critical' | 'security';

/**
 * Audit Event Status
 */
export type AuditStatus = 'success' | 'failure' | 'pending';

/**
 * Audit Event Source
 */
export type AuditSource = 'frontend' | 'backend' | 'system' | 'api';

/**
 * Audit Event App Context
 */
export type AuditApp = 'customer' | 'business' | 'admin' | 'system';

/**
 * Audit Log Entry
 */
export interface AuditLogEntry {
  id: number;

  // Event details
  action: string; // domain.verb format (e.g., 'order.created', 'user.login_success')
  event_type?: AuditEventType;
  severity: AuditSeverity;
  status: AuditStatus;
  source: AuditSource;
  app?: AuditApp;

  // Actor (who performed the action)
  actor_id: number;
  actor_type: 'user' | 'system' | 'api';
  actor_name?: string;
  actor_email?: string;
  actor_role?: string;
  actor_business_id?: number;

  // Target (what was affected)
  target_type?: string; // e.g., 'business', 'user', 'order', 'service'
  target_id?: number;
  target_name?: string;
  target_business_id?: number;

  // Scope (for role-based filtering)
  scope_user_id?: number; // User's personal activity timeline
  scope_business_id?: number; // Business activity timeline

  // Action details
  description?: string; // Human-readable description

  // Changes (for update events)
  changes?: {
    field: string;
    old_value: any;
    new_value: any;
  }[];

  // Metadata
  metadata?: Record<string, any>; // Additional context (JSON)

  // Request details
  ip_address?: string;
  user_agent?: string;
  request_id?: string;
  correlation_id?: string;

  // Timestamps
  occurred_at: string;
  created_at: string;

  // Business context (if applicable)
  business_id?: number;
  branch_id?: number;
}

/**
 * Filter Operators
 */
export type FilterOperator =
  | 'eq'      // equals
  | 'neq'     // not equals
  | 'in'      // in array
  | 'not_in'  // not in array
  | 'like'    // contains (case-insensitive)
  | 'gt'      // greater than
  | 'gte'     // greater than or equal
  | 'lt'      // less than
  | 'lte'     // less than or equal
  | 'is_null' // is null
  | 'is_not_null'; // is not null

/**
 * Filter Condition
 */
export interface FilterCondition {
  field: string;
  operator: FilterOperator;
  value?: any;
}

/**
 * Filter Group (supports AND/OR logic)
 */
export interface FilterGroup {
  operator: 'AND' | 'OR';
  conditions?: FilterCondition[];
  groups?: FilterGroup[];
}

/**
 * Sort Direction
 */
export type SortDirection = 'asc' | 'desc';

/**
 * Sort Configuration
 */
export interface SortConfig {
  field: string;
  direction: SortDirection;
}

/**
 * Audit Log Query (Advanced)
 * Supports nested filters, multi-level sorting, search, and pagination
 */
export interface AuditLogQuery {
  // Scope (enforced server-side based on role)
  scope?: {
    user_id?: number;
    business_id?: number;
  };

  // Advanced filtering with AND/OR logic
  where?: FilterGroup;

  // Full-text search
  search?: string;

  // Sorting (supports multiple sort keys)
  sort?: SortConfig[];

  // Pagination
  page?: {
    cursor?: string; // For cursor-based pagination
    limit?: number;
  };
}

/**
 * Simple Audit Log Filters (for backward compatibility)
 */
export interface AuditLogFilters {
  // Event filters
  action?: string | string[];
  event_type?: AuditEventType | AuditEventType[];
  severity?: AuditSeverity | AuditSeverity[];
  status?: AuditStatus | AuditStatus[];
  source?: AuditSource | AuditSource[];
  app?: AuditApp | AuditApp[];

  // Actor filters
  actor_id?: number;
  actor_type?: 'user' | 'system' | 'api';
  actor_role?: string;

  // Target filters
  target_type?: string | string[];
  target_id?: number;

  // Scope filters
  scope_user_id?: number;
  scope_business_id?: number;

  // Business context
  business_id?: number;
  branch_id?: number;

  // Date range
  start_date?: string;
  end_date?: string;
  occurred_after?: string;
  occurred_before?: string;

  // Search
  search?: string;

  // Pagination
  page?: number;
  page_size?: number;
  limit?: number;
  offset?: number;

  // Sorting
  sort_by?: string;
  sort_direction?: SortDirection;
}

/**
 * Create Audit Log Request
 */
export interface CreateAuditLogRequest {
  // Required
  action: string; // domain.verb format

  // Optional event details
  event_type?: AuditEventType;
  severity?: AuditSeverity;
  status?: AuditStatus;
  source?: AuditSource;
  app?: AuditApp;

  // Action details
  description?: string;

  // Target
  target_type?: string;
  target_id?: number;
  target_name?: string;

  // Changes
  changes?: {
    field: string;
    old_value: any;
    new_value: any;
  }[];

  // Metadata
  metadata?: Record<string, any>;
}

/**
 * Audit Log Response (paginated)
 */
export interface AuditLogResponse {
  logs: AuditLogEntry[];
  total_count: number;
  page: number;
  page_size: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

/**
 * Audit Log Stats
 */
export interface AuditLogStats {
  total_events: number;
  by_severity: Record<AuditSeverity, number>;
  by_status: Record<AuditStatus, number>;
  by_event_type: Record<string, number>;
  by_actor: Array<{
    actor_id: number;
    actor_name?: string;
    count: number;
  }>;
  recent_events: AuditLogEntry[];
}

/**
 * Export Format
 */
export type ExportFormat = 'csv' | 'json' | 'xlsx';

