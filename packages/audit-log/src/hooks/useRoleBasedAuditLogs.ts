/**
 * Role-Based Audit Log Hooks
 * 
 * Provides role-specific audit log views with proper scoping:
 * - End users → their own activity
 * - Business owners → activity on their business
 * - Admins → global / cross-business activity
 */

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditLogService } from '../services/audit-log.service';
import type { AuditLogFilters, AuditLogQuery } from '../types';

/**
 * User role type
 */
export type UserRole = 'customer' | 'staff' | 'manager' | 'business_owner' | 'admin' | 'super_admin';

/**
 * Hook to fetch audit logs based on user role
 */
export function useRoleBasedAuditLogs(
  userId: number | null,
  businessId: number | null,
  role: UserRole | null,
  filters?: AuditLogFilters
) {
  // Build role-specific query
  const query = useMemo<AuditLogQuery | null>(() => {
    if (!userId || !role) return null;

    const baseQuery: AuditLogQuery = {
      scope: {},
      where: {
        operator: 'AND',
        conditions: [],
      },
      sort: [{ field: 'occurred_at', direction: 'desc' }],
      page: {
        limit: filters?.page_size || 20,
      },
    };

    // Apply role-based scoping
    switch (role) {
      case 'customer':
      case 'staff':
        // End users can only see their own activity
        baseQuery.scope!.user_id = userId;
        break;

      case 'manager':
      case 'business_owner':
        // Business owners can see activity on their business
        if (businessId) {
          baseQuery.scope!.business_id = businessId;
        } else {
          // Fallback to user's own activity if no business context
          baseQuery.scope!.user_id = userId;
        }
        break;

      case 'admin':
      case 'super_admin':
        // Admins can see all activity (no scope restriction)
        // But can filter by business if needed
        if (filters?.business_id) {
          baseQuery.scope!.business_id = filters.business_id;
        }
        break;

      default:
        // Unknown role - restrict to user's own activity
        baseQuery.scope!.user_id = userId;
    }

    // Apply additional filters
    if (filters) {
      const conditions = baseQuery.where!.conditions!;

      if (filters.severity) {
        conditions.push({
          field: 'severity',
          operator: Array.isArray(filters.severity) ? 'in' : 'eq',
          value: filters.severity,
        });
      }

      if (filters.status) {
        conditions.push({
          field: 'status',
          operator: Array.isArray(filters.status) ? 'in' : 'eq',
          value: filters.status,
        });
      }

      if (filters.event_type) {
        conditions.push({
          field: 'event_type',
          operator: Array.isArray(filters.event_type) ? 'in' : 'eq',
          value: filters.event_type,
        });
      }

      if (filters.target_type) {
        conditions.push({
          field: 'target_type',
          operator: Array.isArray(filters.target_type) ? 'in' : 'eq',
          value: filters.target_type,
        });
      }

      if (filters.start_date) {
        conditions.push({
          field: 'occurred_at',
          operator: 'gte',
          value: filters.start_date,
        });
      }

      if (filters.end_date) {
        conditions.push({
          field: 'occurred_at',
          operator: 'lte',
          value: filters.end_date,
        });
      }

      // Apply search
      if (filters.search) {
        baseQuery.search = filters.search;
      }

      // Apply sorting
      if (filters.sort_by) {
        baseQuery.sort = [
          {
            field: filters.sort_by,
            direction: filters.sort_direction || 'desc',
          },
        ];
      }
    }

    return baseQuery;
  }, [userId, businessId, role, filters]);

  return useQuery({
    queryKey: ['audit-logs', 'role-based', userId, businessId, role, filters],
    queryFn: () => auditLogService.queryLogs(query!),
    enabled: !!query,
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to check if user can view audit logs for a specific scope
 */
export function useCanViewAuditLogs(
  userId: number | null,
  businessId: number | null,
  role: UserRole | null,
  targetUserId?: number,
  targetBusinessId?: number
): boolean {
  return useMemo(() => {
    if (!userId || !role) return false;

    switch (role) {
      case 'admin':
      case 'super_admin':
        // Admins can view all logs
        return true;

      case 'business_owner':
      case 'manager':
        // Business owners can view logs for their business
        if (targetBusinessId && businessId === targetBusinessId) {
          return true;
        }
        // And their own logs
        if (targetUserId && userId === targetUserId) {
          return true;
        }
        return false;

      case 'customer':
      case 'staff':
        // End users can only view their own logs
        return targetUserId === userId;

      default:
        return false;
    }
  }, [userId, businessId, role, targetUserId, targetBusinessId]);
}

