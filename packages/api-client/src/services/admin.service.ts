/**
 * Enhanced Admin Service - MOT Phase 4
 * Handles admin-specific operations
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

export interface AdminDashboardStats {
  total_users: number;
  total_businesses: number;
  total_orders: number;
  total_revenue: number;
  active_users: number;
  active_businesses: number;
  pending_approvals: number;
  flagged_reviews: number;
  // Business status counts
  pending_businesses?: number;
  approved_businesses?: number;
  rejected_businesses?: number;
  // Growth metrics
  users_growth?: number;
  businesses_growth?: number;
  orders_growth?: number;
  revenue_growth?: number;
  user_growth?: number;
  business_growth?: number;
  order_growth?: number;
}

export interface SystemHealth {
  api: { status: string; uptime: number; response_time: number; requests_per_min: number };
  database: { status: string; connections: number; max_connections: number; query_time: number; slow_queries: number };
  cache: { status: string; hit_rate: number; memory_used: number; memory_total: number };
  storage: { status: string; used: number; total: number; files_count: number };
}

export interface ActivityLog {
  id: number;
  type: string;
  user_id?: number;
  business_id?: number;
  action: string;
  details: any;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface PlatformMetrics {
  period: string;
  user_growth: Array<{ date: string; count: number }>;
  business_growth: Array<{ date: string; count: number }>;
  order_volume: Array<{ date: string; count: number }>;
  revenue_trend: Array<{ date: string; amount: number }>;
}

export interface AnalyticsData {
  total_revenue: number;
  total_orders: number;
  total_users: number;
  total_businesses: number;
  revenue_growth: number;
  orders_growth: number;
  users_growth: number;
  businesses_growth: number;
  revenue_by_day: Array<{ date: string; value: number }>;
  orders_by_day: Array<{ date: string; value: number }>;
  top_businesses: Array<{ name: string; value: number }>;
  orders_by_category: Array<{ name: string; value: number }>;
  top_categories?: Array<{ name: string; revenue: number }>;
  recent_orders?: Array<{
    id: number;
    business_name: string;
    customer_name: string;
    amount: number;
    status: string;
  }>;
}

// Payment Analytics Types
export interface PaymentRecord {
  id: number;
  orderNumber: string;
  businessName: string;
  customerName: string;
  amount: number;
  paymentStatus: string;
  paymentMethod: string;
  createdAt: string;
}

export interface PaymentSummary {
  totalAmount: number;
  successfulPayments: number;
  failedPayments: number;
  refundedAmount: number;
  pendingPayments: number;
}

export interface PaymentMetrics {
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
  totalRevenue: number;
  averageOrderValue: number;
  successRate: number;
}

export interface PaymentAnalyticsResponse {
  payments: PaymentRecord[];
  summary: PaymentSummary;
  metrics: PaymentMetrics;
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone_number?: string;
  roles?: string[]; // Array of role names
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  last_login_at?: string;
  // Ownership contexts (populated for detailed user view)
  business_contexts?: AdminBusinessContext[];
  branch_contexts?: AdminBranchContext[];
  staff_assignments?: AdminStaffAssignment[];
}

export interface AdminBusinessContext {
  business_id: number;
  business_name: string;
  is_primary: boolean;
}

export interface AdminBranchContext {
  branch_id: number;
  branch_name: string;
  business_id: number;
  is_primary: boolean;
}

export interface AdminStaffAssignment {
  branch_id: number;
  branch_name: string;
  business_id: number;
  role_name: string;
}

export interface AdminBusiness {
  id: number;
  name: string;
  email: string;
  phone_number?: string;
  category: string;
  category_id?: number;
  owner_name: string;
  owner_email: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  is_active: boolean;
  is_featured: boolean;
  rating?: number;
  total_reviews?: number;
  total_branches?: number;
  total_orders?: number;
  total_revenue?: number;
  created_at: string;
  updated_at?: string;
  approved_at?: string;
}

class EnhancedAdminService {
  private baseUrl = '/admin';

  // Dashboard Stats
  async getDashboardStats(): Promise<AdminDashboardStats> {
    return apiClient.get<AdminDashboardStats>(`${this.baseUrl}/stats`);
  }

  async getPlatformStats(): Promise<any> {
    return apiClient.get(`${this.baseUrl}/stats`);
  }

  async getSystemHealth(): Promise<SystemHealth> {
    return apiClient.get<SystemHealth>(`${this.baseUrl}/system/health`);
  }

  async getActivityLogs(params?: {
    type?: string;
    user_id?: number;
    business_id?: number;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<ActivityLog>> {
    return apiClient.get<PaginatedResponse<ActivityLog>>(`${this.baseUrl}/activity-logs`, { params });
  }

  async getPlatformMetrics(params: {
    start_date: string;
    end_date: string;
    granularity?: 'day' | 'week' | 'month';
  }): Promise<PlatformMetrics> {
    return apiClient.get<PlatformMetrics>(`${this.baseUrl}/metrics`, { params });
  }

  async approveBusiness(businessId: number, notes?: string): Promise<any> {
    return apiClient.post(`${this.baseUrl}/businesses/${businessId}/approve`, { notes });
  }

  async rejectBusiness(businessId: number, reason: string): Promise<any> {
    return apiClient.post(`${this.baseUrl}/businesses/${businessId}/reject`, { reason });
  }

  async suspendBusiness(businessId: number, reason: string): Promise<any> {
    return apiClient.post(`${this.baseUrl}/businesses/${businessId}/suspend`, { reason });
  }

  async activateBusiness(businessId: number): Promise<any> {
    return apiClient.post(`${this.baseUrl}/businesses/${businessId}/activate`);
  }

  async suspendUser(userId: number, reason: string): Promise<any> {
    return apiClient.post(`${this.baseUrl}/users/${userId}/deactivate`, { reason });
  }

  async activateUser(userId: number): Promise<any> {
    return apiClient.post(`${this.baseUrl}/users/${userId}/activate`);
  }

  async changeUserRole(userId: number, newRole: string): Promise<any> {
    return apiClient.post(`${this.baseUrl}/users/${userId}/change-role`, { role: newRole });
  }

  async getFlaggedReviews(params?: {
    business_id?: number;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<any>> {
    return apiClient.get<PaginatedResponse<any>>(`${this.baseUrl}/reviews/flagged`, { params });
  }

  async reviewFlaggedContent(reviewId: number, action: 'approve' | 'remove', notes?: string): Promise<any> {
    return apiClient.post(`${this.baseUrl}/reviews/${reviewId}/moderate`, { action, notes });
  }

  async getSystemErrors(params?: {
    level?: 'error' | 'warning' | 'info';
    service?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<any>> {
    return apiClient.get<PaginatedResponse<any>>(`${this.baseUrl}/system/errors`, { params });
  }

  async clearCache(cacheType?: string): Promise<any> {
    return apiClient.post(`${this.baseUrl}/system/clear-cache`, { type: cacheType });
  }

  async runMaintenance(maintenanceType: string): Promise<any> {
    return apiClient.post(`${this.baseUrl}/system/maintenance`, { type: maintenanceType });
  }

  async exportData(params: {
    data_type: 'users' | 'businesses' | 'orders' | 'reviews';
    format: 'csv' | 'json' | 'excel';
    filters?: any;
  }): Promise<Blob> {
    return apiClient.post<Blob>(`${this.baseUrl}/export`, params, { responseType: 'blob' });
  }

  async sendBroadcast(data: {
    target: 'all' | 'customers' | 'businesses';
    channel: 'email' | 'sms' | 'push';
    subject?: string;
    message: string;
    filters?: any;
  }): Promise<any> {
    return apiClient.post(`${this.baseUrl}/broadcast`, data);
  }

  async getAuditTrail(params?: {
    entity_type?: string;
    entity_id?: number;
    action?: string;
    user_id?: number;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<any>> {
    return apiClient.get<PaginatedResponse<any>>(`${this.baseUrl}/audit-trail`, { params });
  }

  // User Management
  async getAllUsers(params?: {
    user_type?: string;
    is_active?: boolean;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<AdminUser>> {
    // Convert is_active boolean to status string for backend compatibility
    const queryParams: Record<string, any> = { ...params };
    if (params?.is_active !== undefined) {
      queryParams.status = params.is_active ? 'active' : 'inactive';
      delete queryParams.is_active;
    }
    return apiClient.get<PaginatedResponse<AdminUser>>(`${this.baseUrl}/users`, { params: queryParams });
  }

  async getUserById(userId: number): Promise<AdminUser> {
    return apiClient.get<AdminUser>(`${this.baseUrl}/users/${userId}`);
  }

  async deactivateUser(userId: number): Promise<any> {
    return apiClient.post(`${this.baseUrl}/users/${userId}/deactivate`);
  }

  // Business Management
  async getAllBusinesses(params?: {
    status?: string;
    category_id?: number;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<AdminBusiness>> {
    return apiClient.get<PaginatedResponse<AdminBusiness>>(`${this.baseUrl}/businesses`, { params });
  }

  async getPendingBusinesses(params?: {
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<AdminBusiness>> {
    return apiClient.get<PaginatedResponse<AdminBusiness>>(`${this.baseUrl}/businesses/pending`, { params });
  }

  async getBusinessById(businessId: number): Promise<AdminBusiness> {
    return apiClient.get<AdminBusiness>(`${this.baseUrl}/businesses/${businessId}`);
  }

  async toggleFeaturedBusiness(businessId: number, featured: boolean): Promise<any> {
    return apiClient.post(`${this.baseUrl}/businesses/${businessId}/featured`, { featured });
  }

  // Category Management
  async getAllCategories(params?: {
    is_active?: boolean;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<any>> {
    return apiClient.get<PaginatedResponse<any>>(`${this.baseUrl}/categories`, { params });
  }

  async getCategoryById(categoryId: number): Promise<any> {
    return apiClient.get(`${this.baseUrl}/categories/${categoryId}`);
  }

  async createCategory(data: {
    name: string;
    description: string;
    icon?: string;
    sort_order?: number;
  }): Promise<any> {
    return apiClient.post(`${this.baseUrl}/categories`, data);
  }

  async updateCategory(categoryId: number, data: {
    name?: string;
    description?: string;
    icon?: string;
    sort_order?: number;
    is_active?: boolean;
  }): Promise<any> {
    return apiClient.put(`${this.baseUrl}/categories/${categoryId}`, data);
  }

  async deleteCategory(categoryId: number): Promise<any> {
    return apiClient.delete(`${this.baseUrl}/categories/${categoryId}`);
  }

  async activateCategory(categoryId: number): Promise<any> {
    return apiClient.post(`${this.baseUrl}/categories/${categoryId}/activate`);
  }

  async deactivateCategory(categoryId: number): Promise<any> {
    return apiClient.post(`${this.baseUrl}/categories/${categoryId}/deactivate`);
  }

  // ============================================================================
  // Settings Management
  // ============================================================================

  /**
   * Get platform settings
   */
  async getPlatformSettings(): Promise<any> {
    return apiClient.get(`${this.baseUrl}/settings`);
  }

  /**
   * Update platform settings
   */
  async updatePlatformSettings(settings: any): Promise<any> {
    return apiClient.put(`${this.baseUrl}/settings`, settings);
  }

  /**
   * Get specific setting by key
   */
  async getSetting(key: string): Promise<any> {
    return apiClient.get(`${this.baseUrl}/settings/${key}`);
  }

  /**
   * Update specific setting by key
   */
  async updateSetting(key: string, value: any): Promise<any> {
    return apiClient.put(`${this.baseUrl}/settings/${key}`, { value });
  }

  // ============================================================================
  // Payment Analytics
  // ============================================================================

  /**
   * Get payment analytics data
   */
  async getPaymentAnalytics(params?: {
    date_range?: 'today' | 'week' | 'month' | 'all';
    status?: 'all' | 'completed' | 'pending' | 'failed' | 'refunded';
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }): Promise<PaymentAnalyticsResponse> {
    return apiClient.get<PaymentAnalyticsResponse>(`${this.baseUrl}/analytics/payments`, { params });
  }
}

export const enhancedAdminService = new EnhancedAdminService();
export const adminService = enhancedAdminService; // Alias for backward compatibility
export default enhancedAdminService;

