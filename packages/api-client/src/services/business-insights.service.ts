import { apiClient } from '../core/http-client';

// ============================================
// INTERFACES
// ============================================

export interface DashboardSummary {
  total_revenue: number;
  total_bookings: number;
  total_customers: number;
  average_rating: number;
  revenue_growth: number;
  booking_growth: number;
  customer_growth: number;
  top_services: Array<{
    service_id: number;
    service_name: string;
    bookings: number;
    revenue: number;
  }>;
  recent_reviews: Array<{
    id: number;
    customer_name: string;
    rating: number;
    comment: string;
    created_at: string;
  }>;
}

export interface BusinessRevenueAnalytics {
  period: string;
  total_revenue: number;
  revenue_by_service: Array<{
    service_id: number;
    service_name: string;
    revenue: number;
    percentage: number;
  }>;
  revenue_by_branch: Array<{
    branch_id: number;
    branch_name: string;
    revenue: number;
    percentage: number;
  }>;
  revenue_by_payment_method: Array<{
    payment_method: string;
    revenue: number;
    percentage: number;
  }>;
}

export interface RevenueTrends {
  period: string;
  data_points: Array<{
    date: string;
    revenue: number;
    bookings: number;
    average_order_value: number;
  }>;
  trend_direction: 'up' | 'down' | 'stable';
  growth_rate: number;
}

export interface CustomerBehavior {
  total_customers: number;
  new_customers: number;
  returning_customers: number;
  average_lifetime_value: number;
  average_booking_frequency: number;
  churn_rate: number;
  retention_rate: number;
  peak_booking_hours: Array<{
    hour: number;
    bookings: number;
  }>;
  peak_booking_days: Array<{
    day: string;
    bookings: number;
  }>;
}

export interface CustomerSegmentation {
  segments: Array<{
    segment_name: string;
    customer_count: number;
    percentage: number;
    average_revenue: number;
    characteristics: Record<string, any>;
  }>;
  high_value_customers: Array<{
    customer_id: number;
    customer_name: string;
    total_spent: number;
    booking_count: number;
  }>;
}

export interface OperationalMetrics {
  capacity_utilization: number;
  average_service_duration: number;
  staff_efficiency: number;
  no_show_rate: number;
  cancellation_rate: number;
  average_wait_time: number;
  service_completion_rate: number;
}

export interface CapacityAnalysis {
  current_capacity: number;
  utilized_capacity: number;
  available_capacity: number;
  utilization_percentage: number;
  peak_hours: Array<{
    hour: number;
    utilization: number;
  }>;
  recommendations: string[];
}

export interface PredictiveAnalytics {
  revenue_forecast: Array<{
    date: string;
    predicted_revenue: number;
    confidence_level: number;
  }>;
  demand_forecast: Array<{
    date: string;
    predicted_demand: number;
    confidence_level: number;
  }>;
  customer_churn_prediction: Array<{
    customer_id: number;
    churn_probability: number;
    risk_level: 'low' | 'medium' | 'high';
  }>;
}

export interface CachedInsights {
  cache_key: string;
  data: any;
  cached_at: string;
  expires_at: string;
}

// ============================================
// ENHANCED BUSINESS INSIGHTS SERVICE
// ============================================

class EnhancedBusinessInsightsService {
  // Dashboard
  async getDashboardSummary(params?: {
    business_id?: number;
    branch_id?: number;
    start_date?: string;
    end_date?: string;
  }): Promise<DashboardSummary> {
    return apiClient.get('/business-insights/dashboard', { params });
  }

  // Revenue Analytics
  async getRevenueAnalytics(params?: {
    business_id?: number;
    branch_id?: number;
    start_date?: string;
    end_date?: string;
    period?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  }): Promise<BusinessRevenueAnalytics> {
    return apiClient.get('/business-insights/revenue/analytics', { params });
  }

  async getRevenueTrends(params?: {
    business_id?: number;
    branch_id?: number;
    start_date?: string;
    end_date?: string;
    period?: 'daily' | 'weekly' | 'monthly';
  }): Promise<RevenueTrends> {
    return apiClient.get('/business-insights/revenue/trends', { params });
  }

  // Customer Behavior
  async getCustomerBehavior(params?: {
    business_id?: number;
    branch_id?: number;
    start_date?: string;
    end_date?: string;
  }): Promise<CustomerBehavior> {
    return apiClient.get('/business-insights/customers/behavior', { params });
  }

  async getCustomerSegmentation(params?: {
    business_id?: number;
    segment_type?: string;
  }): Promise<CustomerSegmentation> {
    return apiClient.get('/business-insights/customers/segmentation', { params });
  }

  // Operational Metrics
  async getOperationalMetrics(params?: {
    business_id?: number;
    branch_id?: number;
    start_date?: string;
    end_date?: string;
  }): Promise<OperationalMetrics> {
    return apiClient.get('/business-insights/operations/metrics', { params });
  }

  async getCapacityAnalysis(params?: {
    business_id?: number;
    branch_id?: number;
    date?: string;
  }): Promise<CapacityAnalysis> {
    return apiClient.get('/business-insights/operations/capacity', { params });
  }

  // Predictive Analytics
  async getPredictiveAnalytics(params?: {
    business_id?: number;
    forecast_days?: number;
  }): Promise<PredictiveAnalytics> {
    return apiClient.get('/business-insights/predictive/analytics', { params });
  }

  async generateRevenueForecast(data: {
    business_id: number;
    forecast_days: number;
    include_seasonality?: boolean;
  }): Promise<{ forecast: Array<{ date: string; predicted_revenue: number; confidence_level: number }> }> {
    return apiClient.post('/business-insights/predictive/revenue-forecast', data);
  }

  // Cache Management
  async getCachedInsights(params?: {
    business_id?: number;
    cache_key?: string;
  }): Promise<CachedInsights> {
    return apiClient.get('/business-insights/cache', { params });
  }

  async refreshInsightsCache(data: {
    business_id: number;
    cache_keys?: string[];
  }): Promise<{ refreshed: string[]; failed: string[] }> {
    return apiClient.post('/business-insights/cache/refresh', data);
  }
}

export const enhancedBusinessInsightsService = new EnhancedBusinessInsightsService();

