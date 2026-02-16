/**
 * Feedback Service
 * Handles all feedback and rating API calls
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

// ============================================
// Types
// ============================================

export type FeedbackType = 'suggestion' | 'complaint' | 'compliment' | 'question' | 'general';
export type FeedbackStatus = 'pending' | 'in_review' | 'resolved' | 'closed' | 'archived';
export type FeedbackPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface FeedbackCategory {
  id: number;
  business_id?: number;
  name: string;
  description?: string;
  is_active: boolean;
  is_system: boolean;
  created_at: string;
}

export interface FeedbackRatingAspect {
  id: number;
  business_id?: number;
  name: string;
  description?: string;
  is_system: boolean;
  sort_order: number;
  created_at?: string;
}

export interface FeedbackAspectRating {
  aspect_id: number;
  aspect_name?: string;
  rating: number;
}

export interface FeedbackResponse {
  id: number;
  feedback_id: number;
  responder_id: number;
  responder_name?: string;
  message: string;
  is_internal: boolean;
  created_at: string;
}

export interface FeedbackAttachment {
  id: number;
  feedback_id: number;
  file_name: string;
  file_url: string;
  file_type: string;
  file_size: number;
  created_at: string;
}

export interface Feedback {
  id: number;
  business_id?: number;
  business_name?: string;
  user_id?: number;
  user_name?: string;
  category_id?: number;
  category_name?: string;
  feedback_type: FeedbackType;
  subject?: string;
  message: string;
  overall_rating?: number;
  status: FeedbackStatus;
  priority: FeedbackPriority;
  is_anonymous: boolean;
  is_public: boolean;
  aspect_ratings?: FeedbackAspectRating[];
  responses?: FeedbackResponse[];
  attachments?: FeedbackAttachment[];
  created_at: string;
  updated_at: string;
}

export interface FeedbackStats {
  total_feedback: number;
  average_rating: number;
  by_type: Record<FeedbackType, number>;
  by_status: Record<FeedbackStatus, number>;
  by_priority: Record<FeedbackPriority, number>;
  rating_distribution: Record<number, number>;
  recent_feedback: Feedback[];
}

export interface CreateFeedbackRequest {
  business_id?: number;
  category_id?: number;
  feedback_type: FeedbackType;
  subject?: string;
  message: string;
  overall_rating?: number;
  is_anonymous?: boolean;
  is_public?: boolean;
  aspect_ratings?: { aspect_id: number; rating: number }[];
}

export interface UpdateFeedbackRequest {
  category_id?: number;
  subject?: string;
  message?: string;
  overall_rating?: number;
  is_public?: boolean;
}

export interface FeedbackListParams {
  page?: number;
  page_size?: number;
  business_id?: number;
  feedback_type?: FeedbackType;
  status?: FeedbackStatus;
  priority?: FeedbackPriority;
  is_public?: boolean;
  from_date?: string;
  to_date?: string;
  search?: string;
  sort_by?: 'created_at' | 'overall_rating' | 'priority';
  sort_order?: 'asc' | 'desc';
}


// ============================================
// Service
// ============================================

export const feedbackService = {
  // ============================================
  // Feedback CRUD
  // ============================================

  async createFeedback(data: CreateFeedbackRequest): Promise<Feedback> {
    return apiClient.post<Feedback>('/feedback', data);
  },

  async getFeedbackById(feedbackId: number): Promise<Feedback> {
    return apiClient.get<Feedback>(`/feedback/${feedbackId}`);
  },

  async updateFeedback(feedbackId: number, data: UpdateFeedbackRequest): Promise<Feedback> {
    return apiClient.put<Feedback>(`/feedback/${feedbackId}`, data);
  },

  async deleteFeedback(feedbackId: number): Promise<void> {
    return apiClient.delete<void>(`/feedback/${feedbackId}`);
  },

  // ============================================
  // Feedback Lists
  // ============================================

  async getFeedbackList(params?: FeedbackListParams): Promise<PaginatedResponse<Feedback>> {
    return apiClient.get<PaginatedResponse<Feedback>>('/feedback', { params });
  },

  async getMyFeedback(params?: Omit<FeedbackListParams, 'user_id'>): Promise<PaginatedResponse<Feedback>> {
    return apiClient.get<PaginatedResponse<Feedback>>('/my-feedback', { params });
  },

  async getBusinessFeedback(businessId: number, params?: Omit<FeedbackListParams, 'business_id'>): Promise<PaginatedResponse<Feedback>> {
    return apiClient.get<PaginatedResponse<Feedback>>(`/business/${businessId}/feedback`, { params });
  },

  // ============================================
  // Feedback Stats
  // ============================================

  async getFeedbackStats(businessId?: number): Promise<FeedbackStats> {
    const params = businessId ? { business_id: businessId } : {};
    return apiClient.get<FeedbackStats>('/feedback/stats', { params });
  },

  // ============================================
  // Feedback Responses
  // ============================================

  async respondToFeedback(feedbackId: number, message: string, isInternal = false): Promise<FeedbackResponse> {
    return apiClient.post<FeedbackResponse>(`/feedback/${feedbackId}/respond`, {
      message,
      is_internal: isInternal,
    });
  },

  async updateFeedbackStatus(feedbackId: number, status: FeedbackStatus): Promise<Feedback> {
    return apiClient.put<Feedback>(`/feedback/${feedbackId}/status`, { status });
  },

  async updateFeedbackPriority(feedbackId: number, priority: FeedbackPriority): Promise<Feedback> {
    return apiClient.put<Feedback>(`/feedback/${feedbackId}`, { priority });
  },

  // ============================================
  // Categories
  // ============================================

  async getCategories(businessId?: number): Promise<FeedbackCategory[]> {
    const params = businessId ? { business_id: businessId } : {};
    return apiClient.get<FeedbackCategory[]>('/feedback-categories', { params });
  },

  async createCategory(businessId: number, name: string, description?: string): Promise<FeedbackCategory> {
    return apiClient.post<FeedbackCategory>(`/business/${businessId}/feedback-categories`, {
      name,
      description,
    });
  },

  async updateCategory(categoryId: number, data: { name?: string; description?: string; is_active?: boolean }): Promise<FeedbackCategory> {
    return apiClient.put<FeedbackCategory>(`/feedback-categories/${categoryId}`, data);
  },

  async deleteCategory(categoryId: number): Promise<void> {
    return apiClient.delete<void>(`/feedback-categories/${categoryId}`);
  },

  // ============================================
  // Rating Aspects
  // ============================================

  async getRatingAspects(businessId?: number): Promise<FeedbackRatingAspect[]> {
    const params = businessId ? { business_id: businessId } : {};
    return apiClient.get<FeedbackRatingAspect[]>('/feedback-rating-aspects', { params });
  },

  async createRatingAspect(businessId: number, name: string, description?: string): Promise<FeedbackRatingAspect> {
    return apiClient.post<FeedbackRatingAspect>(`/business/${businessId}/feedback-rating-aspects`, {
      name,
      description,
    });
  },

  async updateRatingAspect(aspectId: number, data: { name?: string; description?: string; is_active?: boolean }): Promise<FeedbackRatingAspect> {
    return apiClient.put<FeedbackRatingAspect>(`/feedback-rating-aspects/${aspectId}`, data);
  },

  async deleteRatingAspect(aspectId: number): Promise<void> {
    return apiClient.delete<void>(`/feedback-rating-aspects/${aspectId}`);
  },
};

export default feedbackService;

