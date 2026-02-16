import { apiClient } from '../core/http-client';

export interface NotificationRule {
  id: number;
  business_id: number;
  name: string;
  rule_type: string;
  trigger_conditions: Record<string, any>;
  channels: string[];
  is_active: boolean;
  created_at: string;
}

export interface NotificationPreferences {
  user_id: number;
  email_enabled: boolean;
  sms_enabled: boolean;
  push_enabled: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
}

export interface DeliveryLog {
  id: number;
  notification_id: number;
  channel: string;
  status: string;
  delivered_at?: string;
  error_message?: string;
}

export interface NotificationAnalytics {
  total_sent: number;
  total_delivered: number;
  total_failed: number;
  delivery_rate: number;
  channel_performance: Record<string, any>;
}

class EnhancedSmartNotificationService {
  private baseUrl = '/smart-notifications';

  // Notification Rule Management
  async createRule(data: Partial<NotificationRule>): Promise<NotificationRule> {
    return apiClient.post(`${this.baseUrl}/rules`, data);
  }

  async updateRule(id: number, data: Partial<NotificationRule>): Promise<NotificationRule> {
    return apiClient.put(`${this.baseUrl}/rules/${id}`, data);
  }

  async deleteRule(id: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/rules/${id}`);
  }

  async getRule(id: number): Promise<NotificationRule> {
    return apiClient.get(`${this.baseUrl}/rules/${id}`);
  }

  async listRules(params?: { business_id?: number; is_active?: boolean }): Promise<NotificationRule[]> {
    return apiClient.get(`${this.baseUrl}/rules`, { params });
  }

  // Notification Preferences
  async getPreferences(userId: number): Promise<NotificationPreferences> {
    return apiClient.get(`${this.baseUrl}/preferences/${userId}`);
  }

  async updatePreferences(userId: number, data: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    return apiClient.put(`${this.baseUrl}/preferences/${userId}`, data);
  }

  // Delivery Tracking
  async listDeliveryLogs(params?: { notification_id?: number; status?: string }): Promise<DeliveryLog[]> {
    return apiClient.get(`${this.baseUrl}/delivery-logs`, { params });
  }

  async updateDeliveryStatus(id: number, status: string): Promise<void> {
    await apiClient.put(`${this.baseUrl}/delivery-logs/${id}/status`, { status });
  }

  // Analytics
  async getAnalytics(params?: { business_id?: number; start_date?: string; end_date?: string }): Promise<NotificationAnalytics> {
    return apiClient.get(`${this.baseUrl}/analytics`, { params });
  }

  async getChannelPerformance(params?: { business_id?: number; channel?: string }): Promise<Record<string, any>> {
    return apiClient.get(`${this.baseUrl}/channel-performance`, { params });
  }
}

export const enhancedSmartNotificationService = new EnhancedSmartNotificationService();

