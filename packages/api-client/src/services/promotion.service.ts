/**
 * Enhanced Promotion Service - MOT Phase 4
 * Handles promotions, coupons, and discounts
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

export interface Promotion {
  id: number;
  business_id: number;
  name: string;
  description: string;
  type: 'percentage' | 'fixed' | 'bogo' | 'free_item';
  discount_value: number;
  code?: string;
  min_order_value?: number;
  max_discount?: number;
  usage_limit?: number;
  usage_count: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  applicable_items?: number[];
  applicable_categories?: string[];
  created_at: string;
  updated_at: string;
}

export interface Coupon {
  id: number;
  promotion_id: number;
  code: string;
  customer_id?: number;
  usage_limit: number;
  usage_count: number;
  is_active: boolean;
  expires_at?: string;
  created_at: string;
}

export interface CreatePromotionRequest {
  business_id: number;
  name: string;
  description: string;
  type: string;
  discount_value: number;
  code?: string;
  min_order_value?: number;
  max_discount?: number;
  usage_limit?: number;
  start_date: string;
  end_date: string;
  applicable_items?: number[];
  applicable_categories?: string[];
}

export interface UpdatePromotionRequest {
  name?: string;
  description?: string;
  discount_value?: number;
  min_order_value?: number;
  max_discount?: number;
  usage_limit?: number;
  start_date?: string;
  end_date?: string;
  is_active?: boolean;
  applicable_items?: number[];
  applicable_categories?: string[];
}

export interface ValidatePromotionRequest {
  code: string;
  order_value: number;
  items?: number[];
  customer_id?: number;
}


class EnhancedPromotionService {
  private baseUrl = '/promotions';

  async getPromotions(params?: {
    business_id?: number;
    is_active?: boolean;
    type?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Promotion>> {
    return apiClient.get(this.baseUrl, { params });
  }

  async getPromotionById(promotionId: number): Promise<Promotion> {
    return apiClient.get(`${this.baseUrl}/${promotionId}`);
  }

  async createPromotion(data: CreatePromotionRequest): Promise<Promotion> {
    return apiClient.post(this.baseUrl, data);
  }

  async updatePromotion(promotionId: number, data: UpdatePromotionRequest): Promise<Promotion> {
    return apiClient.put(`${this.baseUrl}/${promotionId}`, data);
  }

  async deletePromotion(promotionId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/${promotionId}`);
  }

  async activatePromotion(promotionId: number): Promise<Promotion> {
    return apiClient.post(`${this.baseUrl}/${promotionId}/activate`);
  }

  async deactivatePromotion(promotionId: number): Promise<Promotion> {
    return apiClient.post(`${this.baseUrl}/${promotionId}/deactivate`);
  }

  async validatePromotion(data: ValidatePromotionRequest): Promise<any> {
    return apiClient.post(`${this.baseUrl}/validate`, data);
  }

  async applyPromotion(orderId: number, promotionCode: string): Promise<any> {
    return apiClient.post(`/orders/${orderId}/apply-promotion`, {
      code: promotionCode,
    });
  }

  async getCoupons(params?: {
    promotion_id?: number;
    customer_id?: number;
    is_active?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Coupon>> {
    return apiClient.get(`${this.baseUrl}/coupons`, { params });
  }

  async generateCoupons(promotionId: number, count: number, customerId?: number): Promise<Coupon[]> {
    return apiClient.post(`${this.baseUrl}/${promotionId}/generate-coupons`, {
      count,
      customer_id: customerId,
    });
  }

  async getPromotionStats(promotionId: number): Promise<any> {
    return apiClient.get(`${this.baseUrl}/${promotionId}/stats`);
  }

  async getActivePromotions(businessId: number): Promise<Promotion[]> {
    // Backend route is /api/promotions/business/:business_id/active
    return apiClient.get(`/api/promotions/business/${businessId}/active`);
  }
}

export const enhancedPromotionService = new EnhancedPromotionService();

