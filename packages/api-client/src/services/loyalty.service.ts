/**
 * Enhanced Loyalty Service - MOT Phase 4
 * Handles loyalty programs and rewards
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

export interface LoyaltyProgram {
  id: number;
  business_id: number;
  name: string;
  description: string;
  points_per_currency: number;
  currency_per_point: number;
  min_redemption_points: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerLoyalty {
  id: number;
  customer_id: number;
  program_id: number;
  points_balance: number;
  lifetime_points: number;
  tier?: string;
  joined_at: string;
  last_activity?: string;
}

export interface LoyaltyTransaction {
  id: number;
  customer_loyalty_id: number;
  type: 'earn' | 'redeem' | 'expire' | 'adjustment';
  points: number;
  reference_type?: string;
  reference_id?: number;
  description: string;
  created_at: string;
}

export interface Reward {
  id: number;
  program_id: number;
  name: string;
  description: string;
  points_required: number;
  reward_type: 'discount' | 'free_item' | 'voucher';
  reward_value: any;
  is_active: boolean;
  stock_quantity?: number;
  created_at: string;
}

export interface CreateLoyaltyProgramRequest {
  business_id: number;
  name: string;
  description: string;
  points_per_currency: number;
  currency_per_point: number;
  min_redemption_points: number;
}

export interface UpdateLoyaltyProgramRequest {
  name?: string;
  description?: string;
  points_per_currency?: number;
  currency_per_point?: number;
  min_redemption_points?: number;
  is_active?: boolean;
}

export interface EarnPointsRequest {
  customer_id: number;
  program_id: number;
  points: number;
  reference_type?: string;
  reference_id?: number;
  description: string;
}

export interface RedeemPointsRequest {
  customer_id: number;
  program_id: number;
  points: number;
  reward_id?: number;
  description: string;
}


class EnhancedLoyaltyService {
  private baseUrl = '/loyalty';

  async getPrograms(params?: {
    business_id?: number;
    is_active?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<LoyaltyProgram>> {
    return apiClient.get(`${this.baseUrl}/programs`, { params });
  }

  async getProgramById(programId: number): Promise<LoyaltyProgram> {
    return apiClient.get(`${this.baseUrl}/programs/${programId}`);
  }

  async createProgram(data: CreateLoyaltyProgramRequest): Promise<LoyaltyProgram> {
    return apiClient.post(`${this.baseUrl}/programs`, data);
  }

  async updateProgram(programId: number, data: UpdateLoyaltyProgramRequest): Promise<LoyaltyProgram> {
    return apiClient.put(`${this.baseUrl}/programs/${programId}`, data);
  }

  async deleteProgram(programId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/programs/${programId}`);
  }

  async getCustomerLoyalty(customerId: number, programId?: number): Promise<CustomerLoyalty[]> {
    return apiClient.get(`${this.baseUrl}/customers/${customerId}`, {
      params: { program_id: programId },
    });
  }

  async enrollCustomer(customerId: number, programId: number): Promise<CustomerLoyalty> {
    return apiClient.post(`${this.baseUrl}/enroll`, {
      customer_id: customerId,
      program_id: programId,
    });
  }

  async earnPoints(data: EarnPointsRequest): Promise<LoyaltyTransaction> {
    return apiClient.post(`${this.baseUrl}/earn`, data);
  }

  async redeemPoints(data: RedeemPointsRequest): Promise<LoyaltyTransaction> {
    return apiClient.post(`${this.baseUrl}/redeem`, data);
  }

  async getTransactions(params?: {
    customer_id?: number;
    program_id?: number;
    type?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<LoyaltyTransaction>> {
    return apiClient.get(`${this.baseUrl}/transactions`, { params });
  }

  async getRewards(programId: number, isActive?: boolean): Promise<Reward[]> {
    return apiClient.get(`${this.baseUrl}/programs/${programId}/rewards`, {
      params: { is_active: isActive },
    });
  }

  async createReward(programId: number, data: any): Promise<Reward> {
    return apiClient.post(`${this.baseUrl}/programs/${programId}/rewards`, data);
  }

  async updateReward(rewardId: number, data: any): Promise<Reward> {
    return apiClient.put(`${this.baseUrl}/rewards/${rewardId}`, data);
  }

  async deleteReward(rewardId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/rewards/${rewardId}`);
  }

  async getLoyaltyStats(params?: {
    business_id?: number;
    program_id?: number;
  }): Promise<any> {
    return apiClient.get(`${this.baseUrl}/stats`, { params });
  }
}

export const enhancedLoyaltyService = new EnhancedLoyaltyService();

