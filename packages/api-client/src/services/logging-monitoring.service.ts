import { apiClient } from '../core/http-client';

// ============================================
// INTERFACES
// ============================================

export interface SystemLog {
  id: number;
  log_level: 'debug' | 'info' | 'warning' | 'error' | 'critical';
  log_source: string;
  log_message: string;
  log_context?: Record<string, any>;
  user_id?: number;
  business_id?: number;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface ErrorTracking {
  id: number;
  error_type: string;
  error_message: string;
  error_stack?: string;
  error_context?: Record<string, any>;
  user_id?: number;
  business_id?: number;
  occurrence_count: number;
  first_occurred_at: string;
  last_occurred_at: string;
  status: 'open' | 'investigating' | 'resolved' | 'ignored';
  resolved_at?: string;
  resolved_by?: number;
}

export interface PerformanceMetric {
  id: number;
  metric_type: string;
  metric_name: string;
  metric_value: number;
  metric_unit: string;
  metric_context?: Record<string, any>;
  business_id?: number;
  recorded_at: string;
}

export interface AlertRule {
  id: number;
  rule_name: string;
  rule_description?: string;
  rule_type: 'threshold' | 'pattern' | 'anomaly';
  metric_type: string;
  condition: Record<string, any>;
  threshold_value?: number;
  comparison_operator?: string;
  notification_channels: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AlertNotification {
  id: number;
  alert_rule_id: number;
  alert_level: 'info' | 'warning' | 'critical';
  alert_message: string;
  alert_context?: Record<string, any>;
  notification_channels: string[];
  status: 'pending' | 'sent' | 'failed';
  sent_at?: string;
  created_at: string;
}

export interface AuditLog {
  id: number;
  user_id?: number;
  business_id?: number;
  action_type: string;
  action_description: string;
  entity_type?: string;
  entity_id?: number;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

// ============================================
// ENHANCED LOGGING MONITORING SERVICE
// ============================================

class EnhancedLoggingMonitoringService {
  // System Logs
  async createSystemLog(data: Partial<SystemLog>): Promise<SystemLog> {
    return apiClient.post('/monitoring/system-logs', data);
  }

  async getSystemLogs(params?: {
    log_level?: string;
    log_source?: string;
    user_id?: number;
    business_id?: number;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }): Promise<{ logs: SystemLog[]; total: number }> {
    return apiClient.get('/monitoring/system-logs', { params });
  }

  async getSystemLogsSummary(params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<{
    total_logs: number;
    by_level: Record<string, number>;
    by_source: Record<string, number>;
  }> {
    return apiClient.get('/monitoring/system-logs/summary', { params });
  }

  // Error Tracking
  async createErrorTracking(data: Partial<ErrorTracking>): Promise<ErrorTracking> {
    return apiClient.post('/monitoring/error-tracking', data);
  }

  async updateErrorTracking(id: number, data: Partial<ErrorTracking>): Promise<ErrorTracking> {
    return apiClient.put(`/monitoring/error-tracking/${id}`, data);
  }

  async getErrorTracking(id: number): Promise<ErrorTracking> {
    return apiClient.get(`/monitoring/error-tracking/${id}`);
  }

  async getErrorTrackingSummary(params?: {
    status?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<{
    total_errors: number;
    by_status: Record<string, number>;
    by_type: Record<string, number>;
    top_errors: ErrorTracking[];
  }> {
    return apiClient.get('/monitoring/error-tracking/summary', { params });
  }

  async resolveError(id: number, data?: {
    resolution_notes?: string;
  }): Promise<ErrorTracking> {
    return apiClient.post(`/monitoring/error-tracking/${id}/resolve`, data);
  }

  // Performance Metrics
  async createPerformanceMetric(data: Partial<PerformanceMetric>): Promise<PerformanceMetric> {
    return apiClient.post('/monitoring/performance-metrics', data);
  }

  async getPerformanceMetrics(params?: {
    metric_type?: string;
    metric_name?: string;
    business_id?: number;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }): Promise<{ metrics: PerformanceMetric[]; total: number }> {
    return apiClient.get('/monitoring/performance-metrics', { params });
  }

  async getPerformanceSummary(params?: {
    metric_type?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<{
    average_value: number;
    min_value: number;
    max_value: number;
    total_count: number;
  }> {
    return apiClient.get('/monitoring/performance-metrics/summary', { params });
  }

  // Alert Rules
  async createAlertRule(data: Partial<AlertRule>): Promise<AlertRule> {
    return apiClient.post('/monitoring/alert-rules', data);
  }

  async updateAlertRule(id: number, data: Partial<AlertRule>): Promise<AlertRule> {
    return apiClient.put(`/monitoring/alert-rules/${id}`, data);
  }

  async getAlertRule(id: number): Promise<AlertRule> {
    return apiClient.get(`/monitoring/alert-rules/${id}`);
  }

  async getAlertRules(params?: {
    rule_type?: string;
    is_active?: boolean;
  }): Promise<{ rules: AlertRule[]; total: number }> {
    return apiClient.get('/monitoring/alert-rules', { params });
  }

  async deleteAlertRule(id: number): Promise<void> {
    return apiClient.delete(`/monitoring/alert-rules/${id}`);
  }

  async toggleAlertRule(id: number, data: {
    is_active: boolean;
  }): Promise<AlertRule> {
    return apiClient.post(`/monitoring/alert-rules/${id}/toggle`, data);
  }

  // Alert Notifications
  async updateAlertNotification(id: number, data: Partial<AlertNotification>): Promise<AlertNotification> {
    return apiClient.put(`/monitoring/alert-notifications/${id}`, data);
  }

  async getAlertNotification(id: number): Promise<AlertNotification> {
    return apiClient.get(`/monitoring/alert-notifications/${id}`);
  }

  async getAlertNotifications(params?: {
    alert_rule_id?: number;
    alert_level?: string;
    status?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }): Promise<{ notifications: AlertNotification[]; total: number }> {
    return apiClient.get('/monitoring/alert-notifications', { params });
  }

  async getAlertNotificationsSummary(params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<{
    total_notifications: number;
    by_level: Record<string, number>;
    by_status: Record<string, number>;
  }> {
    return apiClient.get('/monitoring/alert-notifications/summary', { params });
  }

  // Audit Logs
  async createAuditLog(data: Partial<AuditLog>): Promise<AuditLog> {
    return apiClient.post('/monitoring/audit-logs', data);
  }

  async getAuditLogs(params?: {
    user_id?: number;
    business_id?: number;
    action_type?: string;
    entity_type?: string;
    entity_id?: number;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }): Promise<{ logs: AuditLog[]; total: number }> {
    return apiClient.get('/monitoring/audit-logs', { params });
  }

  async getAuditLogsSummary(params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<{
    total_actions: number;
    by_action_type: Record<string, number>;
    by_user: Record<string, number>;
  }> {
    return apiClient.get('/monitoring/audit-logs/summary', { params });
  }

  // Utility Methods
  async cleanupOldLogs(data: {
    log_type: 'system' | 'error' | 'audit' | 'performance';
    days_to_keep: number;
  }): Promise<{ deleted_count: number }> {
    return apiClient.post('/monitoring/cleanup', data);
  }

  async evaluateAlertRules(): Promise<{
    evaluated_rules: number;
    triggered_alerts: number;
  }> {
    return apiClient.post('/monitoring/evaluate-alerts');
  }
}

export const enhancedLoggingMonitoringService = new EnhancedLoggingMonitoringService();

