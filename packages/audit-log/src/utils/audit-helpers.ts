/**
 * Audit Log Helper Functions
 * 
 * Utility functions for working with audit logs
 */

import type { AuditEventType, AuditSeverity, CreateAuditLogRequest } from '../types';

/**
 * Get icon for audit event type
 */
export function getAuditEventIcon(eventType: AuditEventType): string {
  const iconMap: Record<string, string> = {
    // Auth
    'auth.login': '🔐',
    'auth.logout': '🚪',
    'auth.register': '📝',
    'auth.password_reset': '🔑',
    'auth.role_switch': '🔄',
    
    // User
    'user.create': '👤',
    'user.update': '✏️',
    'user.delete': '🗑️',
    'user.activate': '✅',
    'user.deactivate': '❌',
    'user.role_assign': '🎭',
    'user.role_revoke': '⛔',
    
    // Business
    'business.create': '🏢',
    'business.update': '📝',
    'business.delete': '🗑️',
    'business.approve': '✅',
    'business.reject': '❌',
    'business.suspend': '⏸️',
    'business.activate': '▶️',
    
    // Category
    'category.create': '📁',
    'category.update': '✏️',
    'category.delete': '🗑️',
    
    // Order
    'order.create': '🛒',
    'order.update': '📝',
    'order.cancel': '❌',
    'order.complete': '✅',
    'order.refund': '💰',
    
    // Payment
    'payment.create': '💳',
    'payment.update': '📝',
    'payment.refund': '💰',
    'payment.void': '❌',
    
    // Settings
    'settings.update': '⚙️',
    'settings.reset': '🔄',
    
    // System
    'system.error': '🚨',
    'system.warning': '⚠️',
    'system.info': 'ℹ️',
  };

  return iconMap[eventType] || '📋';
}

/**
 * Get color for audit severity
 */
export function getAuditSeverityColor(severity: AuditSeverity): string {
  const colorMap: Record<AuditSeverity, string> = {
    info: 'text-blue-600 bg-blue-100',
    warning: 'text-amber-600 bg-amber-100',
    error: 'text-red-600 bg-red-100',
    critical: 'text-red-900 bg-red-200',
    security: 'text-purple-600 bg-purple-100',
  };

  return colorMap[severity];
}

/**
 * Get human-readable label for event type
 */
export function getAuditEventLabel(eventType: AuditEventType): string {
  return eventType
    .split('.')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Format changes for display
 */
export function formatChanges(changes?: { field: string; old_value: any; new_value: any }[]): string {
  if (!changes || changes.length === 0) return '';

  return changes
    .map((change) => {
      const oldVal = formatValue(change.old_value);
      const newVal = formatValue(change.new_value);
      return `${change.field}: ${oldVal} → ${newVal}`;
    })
    .join(', ');
}

/**
 * Format a value for display
 */
function formatValue(value: any): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/**
 * Create audit log request for common actions
 */
export const auditActions = {
  /**
   * Log a login action
   */
  login: (userId: number, email: string): CreateAuditLogRequest => ({
    event_type: 'auth.login',
    severity: 'info',
    action: `User logged in: ${email}`,
    target_type: 'user',
    target_id: userId,
    target_name: email,
  }),

  /**
   * Log a logout action
   */
  logout: (userId: number, email: string): CreateAuditLogRequest => ({
    event_type: 'auth.logout',
    severity: 'info',
    action: `User logged out: ${email}`,
    target_type: 'user',
    target_id: userId,
    target_name: email,
  }),

  /**
   * Log a business approval
   */
  approveBusiness: (businessId: number, businessName: string): CreateAuditLogRequest => ({
    event_type: 'business.approve',
    severity: 'info',
    action: `Approved business: ${businessName}`,
    target_type: 'business',
    target_id: businessId,
    target_name: businessName,
  }),

  /**
   * Log a business rejection
   */
  rejectBusiness: (businessId: number, businessName: string, reason: string): CreateAuditLogRequest => ({
    event_type: 'business.reject',
    severity: 'warning',
    action: `Rejected business: ${businessName}`,
    description: `Reason: ${reason}`,
    target_type: 'business',
    target_id: businessId,
    target_name: businessName,
    metadata: { reason },
  }),
};

