/**
 * Enhanced Report Service - MOT Phase 4
 * Handles business reports, templates, schedules, and generation
 */

import { apiClient } from '../core/http-client';

// ============================================
// REPORT TEMPLATE TYPES
// ============================================

export interface ReportTemplate {
  id: number;
  name: string;
  description?: string;
  report_type: string;
  category: string;
  default_filters?: string;
  columns?: string;
  is_system: boolean;
  business_id?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateReportTemplateRequest {
  name: string;
  description?: string;
  report_type: string;
  category: string;
  default_filters?: string;
  columns?: string;
}

export interface UpdateReportTemplateRequest {
  name?: string;
  description?: string;
  default_filters?: string;
  columns?: string;
  is_active?: boolean;
}

// ============================================
// REPORT FORMAT TYPE
// ============================================

export type ReportFormat = 'pdf' | 'csv' | 'xlsx' | 'json';

// ============================================
// REPORT HISTORY TYPES
// ============================================

export interface ReportHistory {
  id: number;
  business_id: number;
  branch_id?: number;
  template_id?: number;
  template?: ReportTemplate;
  report_name: string;
  report_type: string;
  format: 'pdf' | 'csv' | 'xlsx' | 'json';
  filters?: string;
  date_range_start?: string;
  date_range_end?: string;
  file_url?: string;
  file_size?: number;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  error_message?: string;
  generated_by: number;
  generated_at?: string;
  expires_at?: string;
  created_at: string;
}

export interface GenerateReportRequest {
  template_id?: number;
  report_type: string;
  report_name: string;
  format: 'pdf' | 'csv' | 'xlsx' | 'json';
  branch_id?: number;
  date_range_start?: string;
  date_range_end?: string;
  filters?: string;
}

export interface ReportHistoryListResponse {
  items: ReportHistory[];
  total: number;
  page: number;
  size: number;
}

// ============================================
// REPORT SCHEDULE TYPES
// ============================================

export interface ReportSchedule {
  id: number;
  business_id: number;
  branch_id?: number;
  template_id: number;
  template?: ReportTemplate;
  schedule_name: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  day_of_week?: number;
  day_of_month?: number;
  time_of_day: string;
  format: 'pdf' | 'csv' | 'xlsx';
  recipients?: string;
  filters?: string;
  is_active: boolean;
  last_run_at?: string;
  next_run_at?: string;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface CreateReportScheduleRequest {
  template_id: number;
  schedule_name: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  day_of_week?: number;
  day_of_month?: number;
  time_of_day: string;
  format: 'pdf' | 'csv' | 'xlsx';
  branch_id?: number;
  recipients?: string;
  filters?: string;
}

export interface UpdateReportScheduleRequest {
  schedule_name?: string;
  frequency?: 'daily' | 'weekly' | 'monthly';
  day_of_week?: number;
  day_of_month?: number;
  time_of_day?: string;
  format?: 'pdf' | 'csv' | 'xlsx';
  recipients?: string;
  filters?: string;
  is_active?: boolean;
}

// ============================================
// LEGACY REPORT TYPES (for backward compatibility)
// ============================================

export interface SalesReport {
  period: string;
  total_sales: number;
  total_orders: number;
  average_order_value: number;
  top_products: Array<{ product_id: number; name: string; quantity: number; revenue: number }>;
  sales_by_category: Array<{ category: string; revenue: number; percentage: number }>;
  sales_by_hour: Array<{ hour: number; orders: number; revenue: number }>;
}

export interface CustomerReport {
  period: string;
  total_customers: number;
  new_customers: number;
  returning_customers: number;
  customer_retention_rate: number;
  top_customers: Array<{ customer_id: number; name: string; total_spent: number; order_count: number }>;
  customer_segments: Array<{ segment: string; count: number; percentage: number }>;
}

export interface InventoryReport {
  period: string;
  total_items: number;
  low_stock_items: number;
  out_of_stock_items: number;
  inventory_value: number;
  top_moving_items: Array<{ item_id: number; name: string; quantity_sold: number }>;
  slow_moving_items: Array<{ item_id: number; name: string; days_since_last_sale: number }>;
}

export interface FinancialReport {
  period: string;
  total_revenue: number;
  total_expenses: number;
  net_profit: number;
  profit_margin: number;
  revenue_by_payment_method: Array<{ method: string; amount: number; percentage: number }>;
  expenses_by_category: Array<{ category: string; amount: number; percentage: number }>;
}

export interface PerformanceReport {
  period: string;
  average_preparation_time: number;
  average_delivery_time: number;
  order_fulfillment_rate: number;
  customer_satisfaction_score: number;
  peak_hours: Array<{ hour: number; order_count: number }>;
  staff_performance: Array<{ staff_id: number; name: string; orders_handled: number; rating: number }>;
}

class EnhancedReportService {
  private baseUrl = '/reports';

  // ============================================
  // TEMPLATE METHODS
  // ============================================

  async getTemplates(businessId: number): Promise<ReportTemplate[]> {
    const response = await apiClient.get(`/businesses/${businessId}/reports/templates`);
    return response.data;
  }

  async createTemplate(businessId: number, data: CreateReportTemplateRequest): Promise<ReportTemplate> {
    const response = await apiClient.post(`/businesses/${businessId}/reports/templates`, data);
    return response.data;
  }

  async getTemplate(templateId: number): Promise<ReportTemplate> {
    const response = await apiClient.get(`${this.baseUrl}/templates/${templateId}`);
    return response.data;
  }

  async updateTemplate(templateId: number, data: UpdateReportTemplateRequest): Promise<void> {
    await apiClient.put(`${this.baseUrl}/templates/${templateId}`, data);
  }

  async deleteTemplate(templateId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/templates/${templateId}`);
  }

  // ============================================
  // REPORT GENERATION METHODS
  // ============================================

  async generateReport(businessId: number, data: GenerateReportRequest): Promise<ReportHistory> {
    const response = await apiClient.post(`/businesses/${businessId}/reports/generate`, data);
    return response.data;
  }

  async getReportHistory(businessId: number, page = 1, pageSize = 20): Promise<ReportHistoryListResponse> {
    const response = await apiClient.get(`/businesses/${businessId}/reports/history`, {
      params: { page, page_size: pageSize },
    });
    return response.data;
  }

  async getReport(reportId: number): Promise<ReportHistory> {
    const response = await apiClient.get(`${this.baseUrl}/${reportId}`);
    return response.data;
  }

  async deleteReport(reportId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/${reportId}`);
  }

  async downloadReport(reportId: number): Promise<Blob> {
    const report = await this.getReport(reportId);
    if (!report.file_url) {
      throw new Error('Report file not available');
    }
    return apiClient.get(report.file_url, { responseType: 'blob' });
  }

  // ============================================
  // SCHEDULE METHODS
  // ============================================

  async getSchedules(businessId: number): Promise<ReportSchedule[]> {
    const response = await apiClient.get(`/businesses/${businessId}/reports/schedules`);
    return response.data;
  }

  async createSchedule(businessId: number, data: CreateReportScheduleRequest): Promise<ReportSchedule> {
    const response = await apiClient.post(`/businesses/${businessId}/reports/schedules`, data);
    return response.data;
  }

  async getSchedule(scheduleId: number): Promise<ReportSchedule> {
    const response = await apiClient.get(`${this.baseUrl}/schedules/${scheduleId}`);
    return response.data;
  }

  async updateSchedule(scheduleId: number, data: UpdateReportScheduleRequest): Promise<void> {
    await apiClient.put(`${this.baseUrl}/schedules/${scheduleId}`, data);
  }

  async deleteSchedule(scheduleId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/schedules/${scheduleId}`);
  }

  // ============================================
  // LEGACY METHODS (for backward compatibility)
  // ============================================

  async generateSalesReport(params: {
    business_id: number;
    branch_id?: number;
    start_date: string;
    end_date: string;
  }): Promise<SalesReport> {
    return apiClient.get(`${this.baseUrl}/sales`, { params });
  }

  async generateCustomerReport(params: {
    business_id: number;
    branch_id?: number;
    start_date: string;
    end_date: string;
  }): Promise<CustomerReport> {
    return apiClient.get(`${this.baseUrl}/customers`, { params });
  }

  async generateInventoryReport(params: {
    business_id: number;
    branch_id?: number;
    start_date: string;
    end_date: string;
  }): Promise<InventoryReport> {
    return apiClient.get(`${this.baseUrl}/inventory`, { params });
  }

  async generateFinancialReport(params: {
    business_id: number;
    branch_id?: number;
    start_date: string;
    end_date: string;
  }): Promise<FinancialReport> {
    return apiClient.get(`${this.baseUrl}/financial`, { params });
  }

  async generatePerformanceReport(params: {
    business_id: number;
    branch_id?: number;
    start_date: string;
    end_date: string;
  }): Promise<PerformanceReport> {
    return apiClient.get(`${this.baseUrl}/performance`, { params });
  }

  async getDashboardMetrics(params: {
    business_id: number;
    branch_id?: number;
    period?: 'today' | 'week' | 'month' | 'year';
  }): Promise<any> {
    return apiClient.get(`${this.baseUrl}/dashboard`, { params });
  }

  async getComparativeAnalysis(params: {
    business_id: number;
    metric: string;
    current_period_start: string;
    current_period_end: string;
    previous_period_start: string;
    previous_period_end: string;
  }): Promise<any> {
    return apiClient.get(`${this.baseUrl}/comparative`, { params });
  }
}

export const enhancedReportService = new EnhancedReportService();
export const reportService = enhancedReportService;

