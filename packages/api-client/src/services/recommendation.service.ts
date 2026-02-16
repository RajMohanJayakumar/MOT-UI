/**
 * Recommendation Service - MOT Platform
 * Handles personalized recommendations, trending items, and user event tracking
 */

import { apiClient } from '../core/http-client';

export interface Recommendation {
  id: number;
  user_id: number;
  entity_type: 'business' | 'service' | 'product' | 'menu_item';
  entity_id: number;
  score: number;
  reason?: string;
  is_viewed: boolean;
  is_clicked: boolean;
  created_at: string;
}

export interface TrendingItem {
  entity_type: string;
  entity_id: number;
  name: string;
  description?: string;
  score: number;
  trend_period: string;
  rank: number;
}

export interface RecommendationEvent {
  event_type: 'view' | 'click' | 'purchase' | 'bookmark' | 'share' | 'search';
  entity_type: string;
  entity_id: number;
  metadata?: Record<string, any>;
}

export interface RecommendationFeedback {
  recommendation_id: number;
  is_helpful: boolean;
  feedback_text?: string;
}

class RecommendationService {
  /**
   * Generate new recommendations for the current user
   */
  async generateRecommendations(params?: {
    entity_type?: string;
    limit?: number;
  }): Promise<{ recommendations: Recommendation[]; generated_at: string }> {
    return apiClient.post('/recommendations/generate', params);
  }

  /**
   * Get recommendations for the current user
   */
  async getMyRecommendations(params?: {
    entity_type?: string;
    limit?: number;
    page?: number;
  }): Promise<{ recommendations: Recommendation[]; total: number }> {
    return apiClient.get('/recommendations/my', { params });
  }

  /**
   * Track a user event for recommendation improvement
   */
  async trackEvent(event: RecommendationEvent): Promise<{ tracked: boolean }> {
    return apiClient.post('/recommendations/track', event);
  }

  /**
   * Submit feedback on a recommendation
   */
  async submitFeedback(feedback: RecommendationFeedback): Promise<{ success: boolean }> {
    return apiClient.post('/recommendations/feedback', feedback);
  }

  /**
   * Get trending items
   */
  async getTrending(params?: {
    entity_type?: string;
    period?: 'day' | 'week' | 'month';
    limit?: number;
  }): Promise<{ items: TrendingItem[]; period: string }> {
    return apiClient.get('/recommendations/trending', { params });
  }

  /**
   * Refresh recommendations for the current user
   */
  async refreshRecommendations(): Promise<{ refreshed: boolean; count: number }> {
    return apiClient.post('/recommendations/refresh');
  }

  /**
   * Get similar items
   */
  async getSimilarItems(params: {
    entity_type: string;
    entity_id: number;
    limit?: number;
  }): Promise<{ items: Recommendation[] }> {
    return apiClient.get('/recommendations/similar', { params });
  }

  /**
   * Get personalized feed
   */
  async getPersonalizedFeed(params?: {
    limit?: number;
    offset?: number;
  }): Promise<{ items: Recommendation[]; has_more: boolean }> {
    return apiClient.get('/recommendations/feed', { params });
  }
}

export const recommendationService = new RecommendationService();
export default recommendationService;

