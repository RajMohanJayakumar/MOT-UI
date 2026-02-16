/**
 * Audit Log Hooks
 * 
 * React Query hooks for audit log operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { auditLogService } from '../services/audit-log.service';
import type {
  AuditLogFilters,
  CreateAuditLogRequest,
} from '../types';

/**
 * Hook to fetch audit logs with filters
 */
export function useAuditLogs(filters?: AuditLogFilters) {
  return useQuery({
    queryKey: ['audit-logs', filters],
    queryFn: () => auditLogService.getLogs(filters),
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to fetch a single audit log entry
 */
export function useAuditLog(id: number | null) {
  return useQuery({
    queryKey: ['audit-log', id],
    queryFn: () => auditLogService.getLogById(id!),
    enabled: !!id,
  });
}

/**
 * Hook to fetch audit logs for a specific user
 */
export function useUserAuditLogs(userId: number | null, filters?: Omit<AuditLogFilters, 'actor_id'>) {
  return useQuery({
    queryKey: ['audit-logs', 'user', userId, filters],
    queryFn: () => auditLogService.getUserLogs(userId!, filters),
    enabled: !!userId,
    staleTime: 30000,
  });
}

/**
 * Hook to fetch audit logs for a specific business
 */
export function useBusinessAuditLogs(businessId: number | null, filters?: Omit<AuditLogFilters, 'business_id'>) {
  return useQuery({
    queryKey: ['audit-logs', 'business', businessId, filters],
    queryFn: () => auditLogService.getBusinessLogs(businessId!, filters),
    enabled: !!businessId,
    staleTime: 30000,
  });
}

/**
 * Hook to fetch audit logs for a specific target
 */
export function useTargetAuditLogs(
  targetType: string | null,
  targetId: number | null,
  filters?: Omit<AuditLogFilters, 'target_type' | 'target_id'>
) {
  return useQuery({
    queryKey: ['audit-logs', 'target', targetType, targetId, filters],
    queryFn: () => auditLogService.getTargetLogs(targetType!, targetId!, filters),
    enabled: !!targetType && !!targetId,
    staleTime: 30000,
  });
}

/**
 * Hook to create an audit log entry
 */
export function useCreateAuditLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: CreateAuditLogRequest) => auditLogService.createLog(request),
    onSuccess: () => {
      // Invalidate all audit log queries to refetch
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    },
  });
}

/**
 * Hook to export audit logs
 */
export function useExportAuditLogs() {
  return useMutation({
    mutationFn: ({ filters, format }: { filters?: AuditLogFilters; format?: 'csv' | 'json' | 'xlsx' }) =>
      auditLogService.exportLogs(filters, format),
    onSuccess: (blob, variables) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit-logs-${new Date().toISOString()}.${variables.format || 'csv'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    },
  });
}

/**
 * Utility hook to log an action (fire and forget)
 * This is useful for logging actions without waiting for the response
 */
export function useLogAction() {
  const { mutate } = useCreateAuditLog();

  return (request: CreateAuditLogRequest) => {
    mutate(request, {
      onError: (error) => {
        // Silently fail - we don't want audit logging to break the app
        console.error('Failed to log action:', error);
      },
    });
  };
}

