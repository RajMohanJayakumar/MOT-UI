/**
 * Enhanced Settings Service - MOT Phase 4
 * Handles business and system settings
 */

import { apiClient } from '../core/http-client';

export interface BusinessSettings {
  id: number;
  business_id: number;
  timezone: string;
  currency: string;
  language: string;
  date_format: string;
  time_format: string;
  tax_rate?: number;
  service_charge?: number;
  auto_accept_orders: boolean;
  order_preparation_time: number;
  max_advance_booking_days: number;
  cancellation_policy?: string;
  refund_policy?: string;
  terms_and_conditions?: string;
  privacy_policy?: string;
  updated_at: string;
}

export interface NotificationSettings {
  id: number;
  user_id: number;
  email_notifications: boolean;
  sms_notifications: boolean;
  push_notifications: boolean;
  order_updates: boolean;
  promotional_messages: boolean;
  review_notifications: boolean;
  appointment_reminders: boolean;
  updated_at: string;
}

export interface PaymentSettings {
  id: number;
  business_id: number;
  accept_cash: boolean;
  accept_cards: boolean;
  accept_wallets: boolean;
  accept_upi: boolean;
  payment_gateway?: string;
  gateway_credentials?: any;
  auto_settlement: boolean;
  settlement_frequency: string;
  updated_at: string;
}

export interface OperatingHours {
  day: string;
  is_open: boolean;
  open_time?: string;
  close_time?: string;
  breaks?: Array<{ start: string; end: string }>;
}

export interface UpdateBusinessSettingsRequest {
  timezone?: string;
  currency?: string;
  language?: string;
  date_format?: string;
  time_format?: string;
  tax_rate?: number;
  service_charge?: number;
  auto_accept_orders?: boolean;
  order_preparation_time?: number;
  max_advance_booking_days?: number;
  cancellation_policy?: string;
  refund_policy?: string;
  terms_and_conditions?: string;
  privacy_policy?: string;
}

export interface UpdateNotificationSettingsRequest {
  email_notifications?: boolean;
  sms_notifications?: boolean;
  push_notifications?: boolean;
  order_updates?: boolean;
  promotional_messages?: boolean;
  review_notifications?: boolean;
  appointment_reminders?: boolean;
}

export interface UpdatePaymentSettingsRequest {
  accept_cash?: boolean;
  accept_cards?: boolean;
  accept_wallets?: boolean;
  accept_upi?: boolean;
  payment_gateway?: string;
  gateway_credentials?: any;
  auto_settlement?: boolean;
  settlement_frequency?: string;
}

class EnhancedSettingsService {
  private baseUrl = '/settings';

  async getBusinessSettings(businessId: number): Promise<BusinessSettings> {
    return apiClient.get(`${this.baseUrl}/business/${businessId}`);
  }

  async updateBusinessSettings(businessId: number, data: UpdateBusinessSettingsRequest): Promise<BusinessSettings> {
    return apiClient.put(`${this.baseUrl}/business/${businessId}`, data);
  }

  async getNotificationSettings(userId: number): Promise<NotificationSettings> {
    return apiClient.get(`${this.baseUrl}/notifications/${userId}`);
  }

  async updateNotificationSettings(userId: number, data: UpdateNotificationSettingsRequest): Promise<NotificationSettings> {
    return apiClient.put(`${this.baseUrl}/notifications/${userId}`, data);
  }

  async getPaymentSettings(businessId: number): Promise<PaymentSettings> {
    return apiClient.get(`${this.baseUrl}/payment/${businessId}`);
  }

  async updatePaymentSettings(businessId: number, data: UpdatePaymentSettingsRequest): Promise<PaymentSettings> {
    return apiClient.put(`${this.baseUrl}/payment/${businessId}`, data);
  }

  async getOperatingHours(branchId: number): Promise<OperatingHours[]> {
    return apiClient.get(`${this.baseUrl}/operating-hours/${branchId}`);
  }

  async updateOperatingHours(branchId: number, hours: OperatingHours[]): Promise<OperatingHours[]> {
    return apiClient.put(`${this.baseUrl}/operating-hours/${branchId}`, { hours });
  }

  async getAvailableTimezones(): Promise<string[]> {
    return apiClient.get(`${this.baseUrl}/timezones`);
  }

  async getAvailableCurrencies(): Promise<Array<{ code: string; name: string; symbol: string }>> {
    return apiClient.get(`${this.baseUrl}/currencies`);
  }

  async getAvailableLanguages(): Promise<Array<{ code: string; name: string }>> {
    return apiClient.get(`${this.baseUrl}/languages`);
  }

  async testPaymentGateway(businessId: number): Promise<any> {
    return apiClient.post(`${this.baseUrl}/payment/${businessId}/test`);
  }

  async resetSettings(businessId: number, settingType: 'business' | 'payment' | 'notification'): Promise<any> {
    return apiClient.post(`${this.baseUrl}/reset`, {
      business_id: businessId,
      type: settingType,
    });
  }
}

export const enhancedSettingsService = new EnhancedSettingsService();

