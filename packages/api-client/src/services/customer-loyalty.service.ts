import { apiClient } from '../core/http-client';

// ============================================
// INTERFACES
// ============================================

export interface LoyaltyProgram {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  program_type: 'points' | 'tier' | 'cashback' | 'stamp';
  points_per_dollar?: number;
  redemption_rate?: number;
  tier_levels?: Record<string, any>;
  is_active: boolean;
  start_date?: string;
  end_date?: string;
  created_at: string;
  updated_at: string;
}

export interface LoyaltyMembership {
  id: number;
  customer_id: number;
  business_id: number;
  program_id: number;
  current_points: number;
  lifetime_points: number;
  tier_level?: string;
  tier_benefits?: Record<string, any>;
  total_transactions: number;
  total_revenue: number;
  joined_at: string;
  last_activity_at?: string;
  status: 'active' | 'inactive' | 'suspended';
}

export interface PointsTransaction {
  id: number;
  membership_id: number;
  transaction_type: 'earn' | 'redeem' | 'adjust' | 'expire';
  points: number;
  transaction_source: string;
  source_id?: number;
  transaction_amount?: number;
  description?: string;
  created_at: string;
}

export interface CustomerSegment {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  segment_type: 'behavioral' | 'demographic' | 'value' | 'custom';
  criteria: Record<string, any>;
  customer_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoyaltyOffer {
  id: number;
  business_id: number;
  program_id?: number;
  segment_id?: number;
  name: string;
  description?: string;
  offer_type: 'discount' | 'points_multiplier' | 'free_item' | 'cashback';
  discount_value?: number;
  discount_type?: 'percentage' | 'fixed';
  points_multiplier?: number;
  min_purchase_amount?: number;
  max_redemptions?: number;
  redemptions_count: number;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
  created_at: string;
}

export interface CustomerTrend {
  customer_id: number;
  business_id: number;
  trend_type: string;
  trend_value: number;
  trend_direction: 'up' | 'down' | 'stable';
  confidence_score: number;
  calculated_at: string;
}

export interface TrendSummary {
  total_customers: number;
  active_customers: number;
  new_customers: number;
  churned_customers: number;
  average_lifetime_value: number;
  average_purchase_frequency: number;
  retention_rate: number;
  churn_rate: number;
  top_segments: Array<{
    segment_name: string;
    customer_count: number;
    revenue: number;
  }>;
}

// ============================================
// ENHANCED CUSTOMER LOYALTY SERVICE
// ============================================

class EnhancedCustomerLoyaltyService {
  // Loyalty Programs
  async createLoyaltyProgram(data: Partial<LoyaltyProgram>): Promise<LoyaltyProgram> {
    return apiClient.post('/loyalty/programs', data);
  }

  async updateLoyaltyProgram(id: number, data: Partial<LoyaltyProgram>): Promise<LoyaltyProgram> {
    return apiClient.put(`/loyalty/programs/${id}`, data);
  }

  async getLoyaltyProgram(id: number): Promise<LoyaltyProgram> {
    return apiClient.get(`/loyalty/programs/${id}`);
  }

  async listLoyaltyPrograms(params?: {
    business_id?: number;
    is_active?: boolean;
    program_type?: string;
  }): Promise<{ programs: LoyaltyProgram[]; total: number }> {
    return apiClient.get('/loyalty/programs', { params });
  }

  async deleteLoyaltyProgram(id: number): Promise<void> {
    return apiClient.delete(`/loyalty/programs/${id}`);
  }

  // Memberships
  async enrollCustomer(programId: number, data: {
    customer_id: number;
  }): Promise<LoyaltyMembership> {
    return apiClient.post(`/loyalty/programs/${programId}/enroll`, data);
  }

  async getMembership(id: number): Promise<LoyaltyMembership> {
    return apiClient.get(`/loyalty/memberships/${id}`);
  }

  async getCustomerMemberships(customerId: number): Promise<LoyaltyMembership[]> {
    return apiClient.get(`/loyalty/customers/${customerId}/memberships`);
  }

  // Points & Transactions
  async earnPoints(data: {
    membership_id: number;
    points: number;
    transaction_source: string;
    source_id?: number;
    transaction_amount?: number;
  }): Promise<PointsTransaction> {
    return apiClient.post('/loyalty/points/earn', data);
  }

  async redeemPoints(data: {
    membership_id: number;
    points: number;
    redemption_type: string;
    description?: string;
  }): Promise<PointsTransaction> {
    return apiClient.post('/loyalty/points/redeem', data);
  }

  async adjustPoints(data: {
    membership_id: number;
    points: number;
    reason: string;
  }): Promise<PointsTransaction> {
    return apiClient.post('/loyalty/points/adjust', data);
  }

  async getTransactions(params?: {
    membership_id?: number;
    customer_id?: number;
    transaction_type?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }): Promise<{ transactions: PointsTransaction[]; total: number }> {
    return apiClient.get('/loyalty/transactions', { params });
  }

  // Segments
  async createSegment(data: Partial<CustomerSegment>): Promise<CustomerSegment> {
    return apiClient.post('/loyalty/segments', data);
  }

  async updateSegment(id: number, data: Partial<CustomerSegment>): Promise<CustomerSegment> {
    return apiClient.put(`/loyalty/segments/${id}`, data);
  }

  async getSegment(id: number): Promise<CustomerSegment> {
    return apiClient.get(`/loyalty/segments/${id}`);
  }

  async listSegments(params?: {
    business_id?: number;
    segment_type?: string;
    is_active?: boolean;
  }): Promise<{ segments: CustomerSegment[]; total: number }> {
    return apiClient.get('/loyalty/segments', { params });
  }

  async assignCustomerToSegment(segmentId: number, data: {
    customer_id: number;
  }): Promise<void> {
    return apiClient.post(`/loyalty/segments/${segmentId}/assign`, data);
  }

  // Offers
  async createOffer(data: Partial<LoyaltyOffer>): Promise<LoyaltyOffer> {
    return apiClient.post('/loyalty/offers', data);
  }

  async updateOffer(id: number, data: Partial<LoyaltyOffer>): Promise<LoyaltyOffer> {
    return apiClient.put(`/loyalty/offers/${id}`, data);
  }

  async getOffer(id: number): Promise<LoyaltyOffer> {
    return apiClient.get(`/loyalty/offers/${id}`);
  }

  async listOffers(params?: {
    business_id?: number;
    program_id?: number;
    segment_id?: number;
    is_active?: boolean;
  }): Promise<{ offers: LoyaltyOffer[]; total: number }> {
    return apiClient.get('/loyalty/offers', { params });
  }

  async validateOffer(data: {
    offer_id: number;
    customer_id: number;
    purchase_amount?: number;
  }): Promise<{ valid: boolean; reason?: string }> {
    return apiClient.post('/loyalty/offers/validate', data);
  }

  async redeemOffer(offerId: number, data: {
    customer_id: number;
    membership_id?: number;
  }): Promise<{ success: boolean; points_earned?: number }> {
    return apiClient.post(`/loyalty/offers/${offerId}/redeem`, data);
  }

  // Trends
  async getCustomerTrends(params?: {
    business_id?: number;
    customer_id?: number;
    trend_type?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<CustomerTrend[]> {
    return apiClient.get('/loyalty/trends', { params });
  }

  async getTrendSummary(params?: {
    business_id?: number;
    period?: 'daily' | 'weekly' | 'monthly';
  }): Promise<TrendSummary> {
    return apiClient.get('/loyalty/trends/summary', { params });
  }

  async calculateCustomerTrend(data: {
    business_id: number;
    customer_id?: number;
    trend_type: string;
  }): Promise<CustomerTrend> {
    return apiClient.post('/loyalty/trends/calculate', data);
  }
}

export const enhancedCustomerLoyaltyService = new EnhancedCustomerLoyaltyService();

