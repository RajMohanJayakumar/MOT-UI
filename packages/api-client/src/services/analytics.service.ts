/**
 * Enhanced Analytics Service for MOT Phase 4
 * Handles all analytics and reporting API calls
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export interface DashboardStats {
  total_orders: number;
  total_revenue: number;
  total_customers: number;
  total_reviews: number;
  average_rating: number;
  orders_today: number;
  revenue_today: number;
  queue_waiting: number;
  appointments_today: number;
  growth_metrics: {
    orders_growth: number;
    revenue_growth: number;
    customers_growth: number;
  };
}

export interface RevenueAnalytics {
  total_revenue: number;
  period_revenue: number;
  revenue_by_day: Array<{
    date: string;
    revenue: number;
    orders: number;
  }>;
  revenue_by_category: Array<{
    category: string;
    revenue: number;
    percentage: number;
  }>;
  revenue_by_branch?: Array<{
    branch_id: number;
    branch_name: string;
    revenue: number;
  }>;
}

export interface OrderAnalytics {
  total_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  average_order_value: number;
  orders_by_type: {
    dine_in: number;
    takeaway: number;
    delivery: number;
  };
  orders_by_status: {
    pending: number;
    confirmed: number;
    preparing: number;
    ready: number;
    completed: number;
    cancelled: number;
  };
  peak_hours: Array<{
    hour: number;
    order_count: number;
  }>;
}

export interface CustomerAnalytics {
  total_customers: number;
  new_customers: number;
  returning_customers: number;
  customer_retention_rate: number;
  top_customers: Array<{
    customer_id: number;
    customer_name: string;
    total_orders: number;
    total_spent: number;
  }>;
  customer_segments: {
    high_value: number;
    medium_value: number;
    low_value: number;
  };
}

export interface ProductAnalytics {
  total_products: number;
  active_products: number;
  top_selling_products: Array<{
    product_id: number;
    product_name: string;
    quantity_sold: number;
    revenue: number;
  }>;
  low_stock_products: Array<{
    product_id: number;
    product_name: string;
    current_stock: number;
  }>;
  product_performance: Array<{
    product_id: number;
    product_name: string;
    views: number;
    orders: number;
    conversion_rate: number;
  }>;
}

export interface QueueAnalytics {
  total_entries: number;
  average_wait_time: number;
  peak_wait_time: number;
  completion_rate: number;
  no_show_rate: number;
  queue_by_hour: Array<{
    hour: number;
    entries: number;
    average_wait: number;
  }>;
}

export interface AppointmentAnalytics {
  total_appointments: number;
  completed_appointments: number;
  cancelled_appointments: number;
  no_show_count: number;
  completion_rate: number;
  average_duration: number;
  appointments_by_service: Array<{
    service_type: string;
    count: number;
  }>;
}

export interface ServiceAnalytics {
  top_services: Array<{
    service_id: number;
    service_name: string;
    booking_count: number;
    revenue: number;
  }>;
  service_completion_rates: Array<{
    service_id: number;
    service_name: string;
    total_bookings: number;
    completed: number;
    cancelled: number;
    no_shows: number;
    completion_rate: number;
  }>;
  average_service_duration: number;
  services_by_category: Array<{
    category_name: string;
    service_count: number;
  }>;
}

export interface StaffPerformanceAnalytics {
  staff_performance: Array<{
    staff_id: number;
    staff_name: string;
    orders_handled: number;
    queue_entries_handled: number;
    bookings_handled: number;
    avg_handling_time: number;
    completed_orders: number;
    completed_bookings: number;
  }>;
  total_items_handled: number;
  average_handling_time: number;
  total_completions: number;
  on_time_completion_rate: number;
}

export interface PeakHoursAnalytics {
  orders_by_hour: Array<{
    hour: number;
    order_count: number;
    revenue: number;
  }>;
  queue_by_hour: Array<{
    hour: number;
    entries: number;
  }>;
  bookings_by_hour: Array<{
    hour: number;
    booking_count: number;
  }>;
  orders_by_day: Array<{
    day_name: string;
    day_of_week: number;
    order_count: number;
    revenue: number;
  }>;
  peak_hour: {
    hour: number;
    order_count: number;
  } | null;
  peak_day: {
    day_name: string;
    order_count: number;
  } | null;
  heatmap_data: Array<{
    day_of_week: number;
    hour: number;
    count: number;
  }>;
}

export interface OrderFunnelAnalytics {
  status_counts: Array<{
    status: string;
    count: number;
  }>;
  funnel: Array<{
    stage: string;
    count: number;
    percentage: number;
  }>;
  conversion_rates: {
    created_to_confirmed: number;
    confirmed_to_completed: number;
    overall_completion_rate: number;
    cancellation_rate: number;
  };
  avg_time_in_stages: Array<{
    transition: string;
    avg_minutes: number;
  }>;
}

export interface AnalyticsParams {
  business_id: number;
  branch_id?: number;
  from_date?: string;
  to_date?: string;
  start_date?: string;
  end_date?: string;
  period?: 'day' | 'week' | 'month' | 'year';
}

export interface AnalyticsDateParams {
  business_id: number;
  branch_id?: number;
  start_date: string;
  end_date: string;
}

export interface StaffPerformanceParams extends AnalyticsDateParams {
  staff_id?: number;
}

// ============================================
// Service
// ============================================

export const enhancedAnalyticsService = {
  // ============================================
  // Dashboard Analytics
  // ============================================

  /**
   * Get dashboard statistics
   */
  async getDashboardStats(params: AnalyticsParams): Promise<DashboardStats> {
    const { business_id, branch_id, ...queryParams } = params;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/analytics/dashboard`
      : `/businesses/${business_id}/analytics/dashboard`;

    const response = await apiClient.get<DashboardStats>(url, {
      params: queryParams,
    });
    return response;
  },

  // ============================================
  // Revenue Analytics
  // ============================================

  /**
   * Get revenue analytics
   */
  async getRevenueAnalytics(params: AnalyticsParams): Promise<RevenueAnalytics> {
    const { business_id, branch_id, ...queryParams } = params;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/analytics/revenue`
      : `/businesses/${business_id}/analytics/revenue`;

    return apiClient.get<RevenueAnalytics>(url, {
      params: queryParams,
    });
  },

  // ============================================
  // Order Analytics
  // ============================================

  /**
   * Get order analytics
   */
  async getOrderAnalytics(params: AnalyticsParams): Promise<OrderAnalytics> {
    const { business_id, branch_id, ...queryParams } = params;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/analytics/orders`
      : `/businesses/${business_id}/analytics/orders`;

    return apiClient.get<OrderAnalytics>(url, {
      params: queryParams,
    });
  },

  // ============================================
  // Customer Analytics
  // ============================================

  /**
   * Get customer analytics
   */
  async getCustomerAnalytics(params: AnalyticsParams): Promise<CustomerAnalytics> {
    const { business_id, branch_id, ...queryParams } = params;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/analytics/customers`
      : `/businesses/${business_id}/analytics/customers`;

    return apiClient.get<CustomerAnalytics>(url, {
      params: queryParams,
    });
  },

  // ============================================
  // Product Analytics
  // ============================================

  /**
   * Get product analytics
   */
  async getProductAnalytics(params: AnalyticsParams): Promise<ProductAnalytics> {
    const { business_id, branch_id, ...queryParams } = params;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/analytics/products`
      : `/businesses/${business_id}/analytics/products`;

    return apiClient.get<ProductAnalytics>(url, {
      params: queryParams,
    });
  },

  // ============================================
  // Queue Analytics
  // ============================================

  /**
   * Get queue analytics
   */
  async getQueueAnalytics(params: AnalyticsParams): Promise<QueueAnalytics> {
    const { business_id, branch_id, ...queryParams } = params;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/analytics/queue`
      : `/businesses/${business_id}/analytics/queue`;

    return apiClient.get<QueueAnalytics>(url, {
      params: queryParams,
    });
  },

  // ============================================
  // Appointment Analytics
  // ============================================

  /**
   * Get appointment analytics
   */
  async getAppointmentAnalytics(params: AnalyticsParams): Promise<AppointmentAnalytics> {
    const { business_id, branch_id, ...queryParams } = params;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/analytics/appointments`
      : `/businesses/${business_id}/analytics/appointments`;

    return apiClient.get<AppointmentAnalytics>(url, {
      params: queryParams,
    });
  },

  // ============================================
  // Service Analytics
  // ============================================

  /**
   * Get service analytics
   */
  async getServiceAnalytics(params: AnalyticsDateParams): Promise<ServiceAnalytics> {
    return apiClient.get<ServiceAnalytics>('/analytics/services', { params });
  },

  // ============================================
  // Staff Performance Analytics
  // ============================================

  /**
   * Get staff performance analytics
   */
  async getStaffPerformanceAnalytics(params: StaffPerformanceParams): Promise<StaffPerformanceAnalytics> {
    return apiClient.get<StaffPerformanceAnalytics>('/analytics/staff-performance', { params });
  },

  // ============================================
  // Peak Hours Analytics
  // ============================================

  /**
   * Get peak hours analysis
   */
  async getPeakHoursAnalysis(params: AnalyticsDateParams): Promise<PeakHoursAnalytics> {
    return apiClient.get<PeakHoursAnalytics>('/analytics/peak-hours', { params });
  },

  // ============================================
  // Order Funnel Analytics
  // ============================================

  /**
   * Get order funnel analytics
   */
  async getOrderFunnelAnalytics(params: AnalyticsDateParams): Promise<OrderFunnelAnalytics> {
    return apiClient.get<OrderFunnelAnalytics>('/analytics/order-funnel', { params });
  },

  // ============================================
  // Queue Analytics (Enhanced)
  // ============================================

  /**
   * Get enhanced queue analytics
   */
  async getEnhancedQueueAnalytics(params: AnalyticsDateParams): Promise<QueueAnalytics & {
    completed_entries: number;
    no_show_entries: number;
    cancelled_entries: number;
    median_wait_time: number;
    current_queue_length: number;
  }> {
    return apiClient.get('/analytics/queue', { params });
  },

  // ============================================
  // Export Reports
  // ============================================

  /**
   * Export analytics report
   */
  async exportReport(
    params: AnalyticsParams & { report_type: string; format: 'pdf' | 'csv' | 'excel' }
  ): Promise<Blob> {
    const { business_id, branch_id, ...queryParams } = params;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/analytics/export`
      : `/businesses/${business_id}/analytics/export`;

    return apiClient.get<Blob>(url, {
      params: queryParams,
      responseType: 'blob',
    });
  },
};

export default enhancedAnalyticsService;

