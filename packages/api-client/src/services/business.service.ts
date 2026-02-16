/**
 * Enhanced Business Service for MOT Phase 4
 * Handles all business-related API calls
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Business {
  id: number;
  owner_id: number;
  category_id: number;
  subcategory_id?: number;
  name: string;
  description: string;
  phone_number: string;
  email: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  latitude?: number;
  longitude?: number;
  image_url?: string;
  rating: number;
  total_reviews: number;
  is_featured: boolean;
  is_active: boolean;
  approval_status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface Branch {
  id: number;
  business_id: number;
  community_id?: number;
  branch_name: string;
  branch_type?: string;
  is_main_branch?: boolean;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  latitude?: number;
  longitude?: number;
  phone_number: string;
  email?: string;
  image_url?: string;
  opening_time?: string;
  closing_time?: string;
  average_wait_time?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OperationConfig {
  id: number;
  business_id: number;
  branch_id?: number;
  enable_products: boolean;
  enable_appointments: boolean;
  enable_slots: boolean;
  enable_queue: boolean;
  enable_table_booking: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateBusinessRequest {
  category_id: number;
  subcategory_id?: number;
  name: string;
  description: string;
  phone_number: string;
  email: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateBusinessRequest extends Partial<CreateBusinessRequest> {}

export interface CreateBranchRequest {
  business_id: number;
  name: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  latitude?: number;
  longitude?: number;
  phone_number: string;
  email?: string;
}

export interface UpdateBranchRequest extends Partial<Omit<CreateBranchRequest, 'business_id'>> {}

export interface UpdateOperationConfigRequest {
  enable_products?: boolean;
  enable_appointments?: boolean;
  enable_slots?: boolean;
  enable_queue?: boolean;
  enable_table_booking?: boolean;
}

export interface BusinessListParams {
  page?: number;
  page_size?: number;
  category_id?: number;
  subcategory_id?: number;
  city?: string;
  state?: string;
  search?: string;
  is_featured?: boolean;
  sort_by?: 'rating' | 'name' | 'created_at';
  sort_order?: 'asc' | 'desc';
}

// ============================================
// Service
// ============================================

export const enhancedBusinessService = {
  // ============================================
  // Business CRUD
  // ============================================

  /**
   * Get all businesses (with filters)
   */
  async getBusinesses(params?: BusinessListParams): Promise<PaginatedResponse<Business>> {
    return apiClient.get<PaginatedResponse<Business>>('/business', { params });
  },

  /**
   * Get business by ID
   */
  async getBusinessById(id: number): Promise<Business> {
    return apiClient.get<Business>(`/business/${id}`);
  },

  /**
   * Create new business
   */
  async createBusiness(data: CreateBusinessRequest): Promise<Business> {
    return apiClient.post<Business>('/business', data);
  },

  /**
   * Update business
   */
  async updateBusiness(id: number, data: UpdateBusinessRequest): Promise<Business> {
    return apiClient.put<Business>(`/business/${id}`, data);
  },

  /**
   * Delete business
   */
  async deleteBusiness(id: number): Promise<void> {
    await apiClient.delete(`/business/${id}`)
  },

  /**
   * Get my businesses (for business owner)
   */
  async getMyBusinesses(): Promise<Business[]> {
    return apiClient.get<Business[]>('/business/my');
  },

  // ============================================
  // Branch Management
  // ============================================

  /**
   * Get branches for a business
   * Using /biz/ prefix to match backend route structure
   */
  async getBranches(businessId: number): Promise<Branch[]> {
    return apiClient.get<Branch[]>(`/biz/${businessId}/branches`);
  },

  /**
   * Get branch by ID
   */
  async getBranchById(businessId: number, branchId: number): Promise<Branch> {
    return apiClient.get<Branch>(
      `/biz/${businessId}/branches/${branchId}`
    );
  },

  /**
   * Create new branch
   */
  async createBranch(data: CreateBranchRequest): Promise<Branch> {
    return apiClient.post<Branch>(
      `/biz/${data.business_id}/branches`,
      data
    );
  },

  /**
   * Update branch
   */
  async updateBranch(
    businessId: number,
    branchId: number,
    data: UpdateBranchRequest
  ): Promise<Branch> {
    return apiClient.put<Branch>(
      `/biz/${businessId}/branches/${branchId}`,
      data
    );
  },

  /**
   * Delete branch
   */
  async deleteBranch(businessId: number, branchId: number): Promise<void> {
    await apiClient.delete(
      `/biz/${businessId}/branches/${branchId}`
    )
  },

  // ============================================
  // Operation Configuration
  // ============================================

  /**
   * Get operation config for business/branch
   */
  async getOperationConfig(businessId: number, branchId?: number): Promise<OperationConfig> {
    const url = branchId
      ? `/business/${businessId}/branches/${branchId}/operation-config`
      : `/business/${businessId}/operation-config`;

    return apiClient.get<OperationConfig>(url);
  },

  /**
   * Update operation config
   */
  async updateOperationConfig(
    businessId: number,
    data: UpdateOperationConfigRequest,
    branchId?: number
  ): Promise<OperationConfig> {
    const url = branchId
      ? `/business/${businessId}/branches/${branchId}/operation-config`
      : `/business/${businessId}/operation-config`;

    return apiClient.put<OperationConfig>(url, data);
  },

  // ============================================
  // Business Stats
  // ============================================

  /**
   * Get business statistics
   */
  async getBusinessStats(businessId: number, branchId?: number): Promise<any> {
    const url = '/business/stats';
    const params = branchId ? { branch_id: branchId } : {};
    return apiClient.get(url, { params });
  },

  // ============================================
  // Business Hours
  // ============================================

  /**
   * Get business hours
   */
  async getBusinessHours(businessId: number): Promise<any[]> {
    return apiClient.get<any[]>(`/biz/${businessId}/hours`);
  },

  // ============================================
  // Favorites
  // ============================================

  /**
   * Toggle favorite status for a business
   */
  async toggleFavorite(businessId: number): Promise<{ is_favorite: boolean }> {
    return apiClient.post<{ is_favorite: boolean }>(`/business/${businessId}/favorite`);
  },
};

export default enhancedBusinessService;

// ============================================
// Community Types
// ============================================

export interface Community {
  id: number;
  name: string;
  description?: string;
  slug: string;
  address?: string;
  city?: string;
  state?: string;
  country: string;
  zip_code?: string;
  latitude?: number;
  longitude?: number;
  image_url?: string;
  cover_url?: string;
  status: 'pending' | 'approved' | 'disabled';
  is_active: boolean;
  is_featured: boolean;
  total_branches: number;
  created_at: string;
  updated_at: string;
}

// ============================================
// Community Service
// ============================================

export const communityService = {
  /**
   * Get all communities (public)
   */
  async list(params?: { page?: number; page_size?: number; status?: string }): Promise<{ data: Community[]; total: number }> {
    return apiClient.get<{ data: Community[]; total: number }>('/communities', { params });
  },

  /**
   * Get community by ID
   */
  async getById(id: number): Promise<Community> {
    return apiClient.get<Community>(`/communities/${id}`);
  },

  /**
   * Get communities owned by current user
   */
  async getMyCommunities(): Promise<Community[]> {
    return apiClient.get<Community[]>('/communities/me');
  },

  /**
   * Get branches in a community
   */
  async getBranches(communityId: number): Promise<Branch[]> {
    return apiClient.get<Branch[]>(`/communities/${communityId}/branches`);
  },
};

// ============================================
// Join Request Types
// ============================================

export type JoinRequestStatus = 'pending' | 'approved' | 'rejected';

export interface JoinRequest {
  id: number;
  community_id: number;
  community_name?: string;
  branch_id: number;
  branch_name?: string;
  business_id: number;
  business_name?: string;
  requested_by: number;
  requester_name?: string;
  status: JoinRequestStatus;
  message?: string;
  reviewed_by?: number;
  reviewed_at?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateJoinRequestData {
  branch_id: number;
  business_id: number;
  message?: string;
}

export interface ReviewJoinRequestData {
  status: 'approved' | 'rejected';
  rejection_reason?: string;
}

// ============================================
// Join Request Service
// ============================================

export const joinRequestService = {
  /**
   * Create a join request for a branch to join a community
   */
  async create(communityId: number, data: CreateJoinRequestData): Promise<JoinRequest> {
    return apiClient.post<JoinRequest>(`/communities/${communityId}/join-requests`, data);
  },

  /**
   * Get join requests for a community (community owner only)
   */
  async getByCommunity(communityId: number, status?: JoinRequestStatus): Promise<JoinRequest[]> {
    const params = status ? { status } : undefined;
    return apiClient.get<JoinRequest[]>(`/communities/${communityId}/join-requests`, { params });
  },

  /**
   * Get join requests for current user's business
   */
  async getMyRequests(businessId: number): Promise<JoinRequest[]> {
    return apiClient.get<JoinRequest[]>('/communities/join-requests/me', { params: { business_id: businessId } });
  },

  /**
   * Review (approve/reject) a join request
   */
  async review(communityId: number, requestId: number, data: ReviewJoinRequestData): Promise<JoinRequest> {
    return apiClient.put<JoinRequest>(`/communities/${communityId}/join-requests/${requestId}`, data);
  },
};

