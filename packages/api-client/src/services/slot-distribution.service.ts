import { apiClient } from './api-client';

export interface DistributionRule {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  rule_type: string;
  configuration: Record<string, any>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DemandPattern {
  id: number;
  business_id: number;
  time_period: string;
  demand_level: number;
  confidence_score: number;
  calculated_at: string;
}

export interface LoadBalancingEvent {
  id: number;
  business_id: number;
  event_type: string;
  source_branch_id?: number;
  target_branch_id?: number;
  slots_moved: number;
  triggered_at: string;
  status: string;
}

export interface CapacityForecast {
  id: number;
  business_id: number;
  forecast_date: string;
  predicted_demand: number;
  recommended_capacity: number;
  confidence_level: number;
  generated_at: string;
}

export interface DistributionAnalytics {
  total_rules: number;
  active_rules: number;
  total_balancing_events: number;
  average_demand_level: number;
  forecast_accuracy: number;
}

class EnhancedSlotDistributionService {
  private baseUrl = '/slot-distribution';

  // Distribution Rule Management
  async createDistributionRule(data: Partial<DistributionRule>): Promise<DistributionRule> {
    return apiClient.post(`${this.baseUrl}/rules`, data);
  }

  async updateDistributionRule(id: number, data: Partial<DistributionRule>): Promise<DistributionRule> {
    return apiClient.put(`${this.baseUrl}/rules/${id}`, data);
  }

  async deleteDistributionRule(id: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/rules/${id}`);
  }

  async getDistributionRule(id: number): Promise<DistributionRule> {
    return apiClient.get(`${this.baseUrl}/rules/${id}`);
  }

  async listDistributionRules(params?: { business_id?: number; is_active?: boolean }): Promise<DistributionRule[]> {
    return apiClient.get(`${this.baseUrl}/rules`, { params });
  }

  // Demand Pattern Operations
  async calculateDemandPatterns(business_id: number, params?: { start_date?: string; end_date?: string }): Promise<DemandPattern[]> {
    return apiClient.post(`${this.baseUrl}/demand-patterns/calculate`, { business_id, ...params });
  }

  async getDemandPatterns(params?: { business_id?: number; time_period?: string }): Promise<DemandPattern[]> {
    return apiClient.get(`${this.baseUrl}/demand-patterns`, { params });
  }

  // Load Balancing Operations
  async triggerLoadBalancing(business_id: number, params?: { source_branch_id?: number; target_branch_id?: number }): Promise<LoadBalancingEvent> {
    return apiClient.post(`${this.baseUrl}/load-balancing/trigger`, { business_id, ...params });
  }

  async getLoadBalancingEvents(params?: { business_id?: number; status?: string }): Promise<LoadBalancingEvent[]> {
    return apiClient.get(`${this.baseUrl}/load-balancing/events`, { params });
  }

  // Capacity Forecasting
  async generateForecasts(business_id: number, params?: { forecast_days?: number }): Promise<CapacityForecast[]> {
    return apiClient.post(`${this.baseUrl}/forecasts/generate`, { business_id, ...params });
  }

  async getForecasts(params?: { business_id?: number; start_date?: string; end_date?: string }): Promise<CapacityForecast[]> {
    return apiClient.get(`${this.baseUrl}/forecasts`, { params });
  }

  async updateForecastActuals(data: { forecast_id: number; actual_demand: number }): Promise<void> {
    await apiClient.put(`${this.baseUrl}/forecasts/actuals`, data);
  }

  // Analytics
  async getDistributionAnalytics(params?: { business_id?: number; start_date?: string; end_date?: string }): Promise<DistributionAnalytics> {
    return apiClient.get(`${this.baseUrl}/analytics`, { params });
  }
}

export const enhancedSlotDistributionService = new EnhancedSlotDistributionService();

