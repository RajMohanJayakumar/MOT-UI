import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export interface AuditLog {
  id: number;
  user_id?: number;
  user_email?: string;
  user_name?: string;
  user_type: string;
  action: string;
  entity_type: string;
  entity_id?: number;
  business_id?: number;
  branch_id?: number;
  description?: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  metadata?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  request_method?: string;
  request_path?: string;
  status: string;
  error_message?: string;
  severity: string;
  tags?: string[];
  created_at: string;
}

export interface AuditLogFilter {
  user_id?: number;
  user_type?: string;
  action?: string;
  entity_type?: string;
  entity_id?: number;
  business_id?: number;
  branch_id?: number;
  status?: string;
  severity?: string;
  tags?: string[];
  start_date?: string; // YYYY-MM-DD
  end_date?: string;   // YYYY-MM-DD
  search?: string;
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface AuditLogListResponse {
  logs: AuditLog[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface AuditLogStats {
  total_logs: number;
  by_action: Record<string, number>;
  by_entity_type: Record<string, number>;
  by_severity: Record<string, number>;
  by_status: Record<string, number>;
  by_user_type: Record<string, number>;
  recent_activity: AuditLog[];
}

export interface CreateAuditLogRequest {
  user_id?: number;
  user_email?: string;
  user_name?: string;
  user_type?: string;
  action: string;
  entity_type: string;
  entity_id?: number;
  business_id?: number;
  branch_id?: number;
  description?: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  metadata?: Record<string, any>;
  status?: string;
  error_message?: string;
  severity?: string;
  tags?: string[];
}

// ============================================
// Constants
// ============================================

export const AUDIT_ACTIONS = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  VIEW: 'VIEW',
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  EXPORT: 'EXPORT',
  IMPORT: 'IMPORT',
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
  CANCEL: 'CANCEL',
  COMPLETE: 'COMPLETE',
  SEND: 'SEND',
  RECEIVE: 'RECEIVE',
} as const;

export const AUDIT_ENTITY_TYPES = {
  ORDER: 'order',
  PRODUCT: 'product',
  SERVICE: 'service',
  USER: 'user',
  BUSINESS: 'business',
  BRANCH: 'branch',
  APPOINTMENT: 'appointment',
  BOOKING: 'booking',
  QUEUE: 'queue',
  PAYMENT: 'payment',
  INVOICE: 'invoice',
  PROMOTION: 'promotion',
  REVIEW: 'review',
  NOTIFICATION: 'notification',
} as const;

export const AUDIT_SEVERITY = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical',
} as const;

export const AUDIT_STATUS = {
  SUCCESS: 'success',
  FAILURE: 'failure',
  PENDING: 'pending',
} as const;

// ============================================
// API Service
// ============================================

export const auditService = {
  /**
   * Create a new audit log entry
   */
  create: async (data: CreateAuditLogRequest): Promise<void> => {
    await apiClient.post('/audit-logs', data);
  },

  /**
   * Get audit log by ID
   */
  getById: async (id: number): Promise<AuditLog> => {
    const response = await apiClient.get(`/audit-logs/${id}`);
    return response.data.data;
  },

  /**
   * List audit logs with filtering
   */
  list: async (filter?: AuditLogFilter): Promise<AuditLogListResponse> => {
    const params = new URLSearchParams();
    
    if (filter) {
      Object.entries(filter).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v.toString()));
          } else {
            params.append(key, value.toString());
          }
        }
      });
    }

    const response = await apiClient.get(`/audit-logs?${params.toString()}`);
    return response.data.data;
  },

  /**
   * Get audit log statistics
   */
  getStats: async (filter?: AuditLogFilter): Promise<AuditLogStats> => {
    const params = new URLSearchParams();
    
    if (filter) {
      Object.entries(filter).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v.toString()));
          } else {
            params.append(key, value.toString());
          }
        }
      });
    }

    const response = await apiClient.get(`/audit-logs/stats?${params.toString()}`);
    return response.data.data;
  },

  /**
   * Cleanup old audit logs
   */
  cleanup: async (retentionDays: number = 90): Promise<{ deleted_count: number }> => {
    const response = await apiClient.delete(`/audit-logs/cleanup?retention_days=${retentionDays}`);
    return response.data.data;
  },
};

// ============================================
// Helper Functions
// ============================================

/**
 * Log a CREATE action
 */
export const logCreate = async (
  entityType: string,
  entityId: number,
  description: string,
  newValues?: Record<string, any>
) => {
  await auditService.create({
    action: AUDIT_ACTIONS.CREATE,
    entity_type: entityType,
    entity_id: entityId,
    description,
    new_values: newValues,
    severity: AUDIT_SEVERITY.INFO,
  });
};

/**
 * Log an UPDATE action
 */
export const logUpdate = async (
  entityType: string,
  entityId: number,
  description: string,
  oldValues?: Record<string, any>,
  newValues?: Record<string, any>
) => {
  await auditService.create({
    action: AUDIT_ACTIONS.UPDATE,
    entity_type: entityType,
    entity_id: entityId,
    description,
    old_values: oldValues,
    new_values: newValues,
    severity: AUDIT_SEVERITY.INFO,
  });
};

/**
 * Log a DELETE action
 */
export const logDelete = async (
  entityType: string,
  entityId: number,
  description: string,
  oldValues?: Record<string, any>
) => {
  await auditService.create({
    action: AUDIT_ACTIONS.DELETE,
    entity_type: entityType,
    entity_id: entityId,
    description,
    old_values: oldValues,
    severity: AUDIT_SEVERITY.WARNING,
  });
};

/**
 * Log an ERROR
 */
export const logError = async (
  entityType: string,
  description: string,
  error: Error,
  entityId?: number
) => {
  await auditService.create({
    action: 'ERROR',
    entity_type: entityType,
    entity_id: entityId,
    description,
    error_message: error.message,
    status: AUDIT_STATUS.FAILURE,
    severity: AUDIT_SEVERITY.ERROR,
    tags: ['error'],
  });
};

