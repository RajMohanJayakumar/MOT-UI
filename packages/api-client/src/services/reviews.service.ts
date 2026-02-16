/**
 * Reviews & Ratings API Service
 * Handles all review operations, ratings, and responses
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

// Types
export interface Review {
  id: number;
  business_id: number;
  customer_id: number;
  order_id?: number;
  booking_id?: number;
  product_id?: number;
  rating: number; // 1-5
  title?: string;
  comment: string;
  images: string[]; // JSON array
  is_verified: boolean;
  is_visible: boolean;
  helpful_count: number;
  not_helpful_count: number;
  created_at: string;
  updated_at: string;
  customer_name?: string;
  customer_avatar?: string;
}

export interface CategoryRating {
  id: number;
  review_id: number;
  category: string; // food, service, ambiance, cleanliness, value
  rating: number; // 1-5
}

export interface BusinessResponse {
  id: number;
  review_id: number;
  response_text: string;
  responded_by: number;
  created_at: string;
  updated_at: string;
  responder_name?: string;
}

export interface ReviewVote {
  id: number;
  review_id: number;
  user_id: number;
  is_helpful: boolean;
  created_at: string;
}

export interface ReviewReport {
  id: number;
  review_id: number;
  reported_by: number;
  reason: string;
  description?: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  created_at: string;
  updated_at: string;
}

export interface ReviewStats {
  total_reviews: number;
  average_rating: number;
  rating_distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  category_ratings: {
    food?: number;
    service?: number;
    ambiance?: number;
    cleanliness?: number;
    value?: number;
  };
  verified_reviews: number;
  with_photos: number;
  response_rate: number;
}

export interface ProductReviewStats {
  product_id: number;
  product_name: string;
  total_reviews: number;
  average_rating: number;
  rating_distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

// API Functions

export const reviewsApi = {
  // Reviews
  getReviews: async (filters?: {
    rating?: number;
    is_verified?: boolean;
    has_response?: boolean;
    product_id?: number;
  }): Promise<Review[]> => {
    let url = `${API_BASE_URL}/reviews`;
    const params = new URLSearchParams();
    if (filters?.rating) params.append('rating', filters.rating.toString());
    if (filters?.is_verified !== undefined) params.append('is_verified', filters.is_verified.toString());
    if (filters?.has_response !== undefined) params.append('has_response', filters.has_response.toString());
    if (filters?.product_id) params.append('product_id', filters.product_id.toString());
    if (params.toString()) url += `?${params.toString()}`;
    
    const response = await fetch(url, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch reviews');
    const data = await response.json();
    return data.data;
  },

  getReview: async (reviewId: number): Promise<Review> => {
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch review');
    const data = await response.json();
    return data.data;
  },

  createReview: async (review: {
    order_id?: number;
    booking_id?: number;
    product_id?: number;
    rating: number;
    title?: string;
    comment: string;
    images?: string[];
    category_ratings?: { category: string; rating: number }[];
  }): Promise<Review> => {
    const response = await fetch(`${API_BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(review),
    });
    if (!response.ok) throw new Error('Failed to create review');
    const data = await response.json();
    return data.data;
  },

  updateReview: async (reviewId: number, review: Partial<Review>): Promise<Review> => {
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(review),
    });
    if (!response.ok) throw new Error('Failed to update review');
    const data = await response.json();
    return data.data;
  },

  deleteReview: async (reviewId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete review');
  },

  // Business Responses
  respondToReview: async (reviewId: number, responseText: string): Promise<BusinessResponse> => {
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ response_text: responseText }),
    });
    if (!response.ok) throw new Error('Failed to respond to review');
    const data = await response.json();
    return data.data;
  },

  updateResponse: async (responseId: number, responseText: string): Promise<BusinessResponse> => {
    const response = await fetch(`${API_BASE_URL}/review-responses/${responseId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ response_text: responseText }),
    });
    if (!response.ok) throw new Error('Failed to update response');
    const data = await response.json();
    return data.data;
  },

  deleteResponse: async (responseId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/review-responses/${responseId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete response');
  },

  // Voting
  voteReview: async (reviewId: number, isHelpful: boolean): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ is_helpful: isHelpful }),
    });
    if (!response.ok) throw new Error('Failed to vote on review');
  },

  removeVote: async (reviewId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}/vote`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to remove vote');
  },

  // Reporting
  reportReview: async (reviewId: number, report: {
    reason: string;
    description?: string;
  }): Promise<ReviewReport> => {
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(report),
    });
    if (!response.ok) throw new Error('Failed to report review');
    const data = await response.json();
    return data.data;
  },

  getReports: async (): Promise<ReviewReport[]> => {
    const response = await fetch(`${API_BASE_URL}/review-reports`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch review reports');
    const data = await response.json();
    return data.data;
  },

  updateReportStatus: async (reportId: number, status: ReviewReport['status']): Promise<ReviewReport> => {
    const response = await fetch(`${API_BASE_URL}/review-reports/${reportId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
    if (!response.ok) throw new Error('Failed to update report status');
    const data = await response.json();
    return data.data;
  },

  // Statistics
  getReviewStats: async (): Promise<ReviewStats> => {
    const response = await fetch(`${API_BASE_URL}/reviews/stats`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch review stats');
    const data = await response.json();
    return data.data;
  },

  getProductReviewStats: async (productId: number): Promise<ProductReviewStats> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}/review-stats`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch product review stats');
    const data = await response.json();
    return data.data;
  },
};

