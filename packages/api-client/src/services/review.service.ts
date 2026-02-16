/**
 * Enhanced Review Service for MOT Phase 4
 * Handles all review and rating API calls
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

// ============================================
// Types
// ============================================

export interface Review {
  id: number;
  business_id: number;
  branch_id?: number;
  customer_id: number;
  customer_name: string;
  order_id?: number;
  appointment_id?: number;
  rating: number;
  title?: string;
  comment?: string;
  images?: string[];
  response?: ReviewResponse;
  is_verified: boolean;
  helpful_count: number;
  created_at: string;
  updated_at: string;
}

export interface ReviewResponse {
  id: number;
  review_id: number;
  business_id: number;
  response_text: string;
  responded_by: string;
  responded_at: string;
}

export interface ReviewStats {
  total_reviews: number;
  average_rating: number;
  rating_distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  verified_reviews: number;
  reviews_with_response: number;
}

export interface CreateReviewRequest {
  business_id: number;
  branch_id?: number;
  order_id?: number;
  appointment_id?: number;
  rating: number;
  title?: string;
  comment?: string;
  images?: string[];
}

export interface UpdateReviewRequest {
  rating?: number;
  title?: string;
  comment?: string;
  images?: string[];
}

export interface CreateResponseRequest {
  response_text: string;
}

export interface ReviewListParams {
  page?: number;
  page_size?: number;
  business_id?: number;
  branch_id?: number;
  customer_id?: number;
  rating?: number;
  is_verified?: boolean;
  has_response?: boolean;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at' | 'rating' | 'helpful_count';
  sort_order?: 'asc' | 'desc';
}

// ============================================
// Service
// ============================================

export const enhancedReviewService = {
  // ============================================
  // Review CRUD
  // ============================================

  /**
   * Create review
   */
  async createReview(data: CreateReviewRequest): Promise<Review> {
    return apiClient.post<Review>('/reviews', data);
  },

  /**
   * Get review by ID
   */
  async getReviewById(reviewId: number): Promise<Review> {
    return apiClient.get<Review>(`/reviews/${reviewId}`);
  },

  /**
   * Update review
   */
  async updateReview(reviewId: number, data: UpdateReviewRequest): Promise<Review> {
    return apiClient.put<Review>(`/reviews/${reviewId}`, data);
  },

  /**
   * Delete review
   */
  async deleteReview(reviewId: number): Promise<void> {
    await apiClient.delete(`/reviews/${reviewId}`)
  },

  // ============================================
  // Review Lists
  // ============================================

  /**
   * Get reviews (with filters)
   */
  async getReviews(params?: ReviewListParams): Promise<PaginatedResponse<Review>> {
    return apiClient.get<PaginatedResponse<Review>>('/reviews', {
      params,
    });
  },

  /**
   * Get my reviews (for customer)
   */
  async getMyReviews(params?: Omit<ReviewListParams, 'customer_id'>): Promise<PaginatedResponse<Review>> {
    return apiClient.get<PaginatedResponse<Review>>('/reviews/my', {
      params,
    });
  },

  /**
   * Get business reviews
   */
  async getBusinessReviews(
    businessId: number,
    branchId?: number,
    params?: Omit<ReviewListParams, 'business_id' | 'branch_id'>
  ): Promise<PaginatedResponse<Review>> {
    const url = branchId
      ? `/businesses/${businessId}/branches/${branchId}/reviews`
      : `/businesses/${businessId}/reviews`;

    return apiClient.get<PaginatedResponse<Review>>(url, {
      params,
    });
  },

  /**
   * Get pending reviews (reviews without response)
   */
  async getPendingReviews(businessId: number, branchId?: number): Promise<Review[]> {
    const url = branchId
      ? `/businesses/${businessId}/branches/${branchId}/reviews/pending`
      : `/businesses/${businessId}/reviews/pending`;

    return apiClient.get<Review[]>(url);
  },

  // ============================================
  // Review Statistics
  // ============================================

  /**
   * Get review statistics
   */
  async getReviewStats(businessId: number, branchId?: number): Promise<ReviewStats> {
    const url = branchId
      ? `/businesses/${businessId}/branches/${branchId}/reviews/stats`
      : `/businesses/${businessId}/reviews/stats`;

    return apiClient.get<ReviewStats>(url);
  },

  // ============================================
  // Review Responses
  // ============================================

  /**
   * Create review response (business owner)
   */
  async createResponse(reviewId: number, data: CreateResponseRequest): Promise<ReviewResponse> {
    return apiClient.post<ReviewResponse>(
      `/reviews/${reviewId}/response`,
      data
    );
  },

  /**
   * Update review response
   */
  async updateResponse(reviewId: number, data: CreateResponseRequest): Promise<ReviewResponse> {
    return apiClient.put<ReviewResponse>(
      `/reviews/${reviewId}/response`,
      data
    );
  },

  /**
   * Delete review response
   */
  async deleteResponse(reviewId: number): Promise<void> {
    await apiClient.delete(`/reviews/${reviewId}/response`)
  },

  // ============================================
  // Review Interactions
  // ============================================

  /**
   * Mark review as helpful
   */
  async markHelpful(reviewId: number): Promise<{ helpful_count: number }> {
    return apiClient.post(`/reviews/${reviewId}/helpful`);
  },

  /**
   * Report review
   */
  async reportReview(reviewId: number, reason: string): Promise<void> {
    await apiClient.post(`/reviews/${reviewId}/report`, {
      reason,
    })
  },
};

export default enhancedReviewService;

