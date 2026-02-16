/**
 * Enhanced Branch Service - MOT Phase 4
 * Handles all branch-related API calls
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

export interface Branch {
  id: number;
  business_id: number;
  name: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  phone: string;
  email: string;
  latitude?: number;
  longitude?: number;
  operating_hours?: any;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateBranchRequest {
  business_id: number;
  name: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  phone: string;
  email: string;
  latitude?: number;
  longitude?: number;
  operating_hours?: any;
}

export interface UpdateBranchRequest {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  phone?: string;
  email?: string;
  latitude?: number;
  longitude?: number;
  operating_hours?: any;
  is_active?: boolean;
}


class EnhancedBranchService {
  /**
   * Get branches for a business
   * Backend route: GET /biz/:business_id/branches
   */
  async getBranches(businessId: number, params?: {
    is_active?: boolean;
    city?: string;
    state?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Branch>> {
    return apiClient.get(`/biz/${businessId}/branches`, { params });
  }

  /**
   * Get branch by ID
   * Backend route: GET /biz/:business_id/branches/:branch_id
   */
  async getBranchById(businessId: number, branchId: number): Promise<Branch> {
    return apiClient.get(`/biz/${businessId}/branches/${branchId}`);
  }

  /**
   * Create a new branch
   * Backend route: POST /biz/:business_id/branches
   */
  async createBranch(data: CreateBranchRequest): Promise<Branch> {
    return apiClient.post(`/biz/${data.business_id}/branches`, data);
  }

  /**
   * Update a branch
   * Backend route: PUT /biz/:business_id/branches/:branch_id
   */
  async updateBranch(businessId: number, branchId: number, data: UpdateBranchRequest): Promise<Branch> {
    return apiClient.put(`/biz/${businessId}/branches/${branchId}`, data);
  }

  /**
   * Delete a branch
   * Backend route: DELETE /biz/:business_id/branches/:branch_id
   */
  async deleteBranch(businessId: number, branchId: number): Promise<void> {
    await apiClient.delete(`/biz/${businessId}/branches/${branchId}`);
  }

  /**
   * Activate a branch
   */
  async activateBranch(businessId: number, branchId: number): Promise<Branch> {
    return apiClient.post(`/biz/${businessId}/branches/${branchId}/activate`);
  }

  /**
   * Deactivate a branch
   */
  async deactivateBranch(businessId: number, branchId: number): Promise<Branch> {
    return apiClient.post(`/biz/${businessId}/branches/${branchId}/deactivate`);
  }

  /**
   * Get branch statistics
   */
  async getBranchStats(businessId: number, branchId: number): Promise<any> {
    return apiClient.get(`/biz/${businessId}/branches/${branchId}/stats`);
  }

  /**
   * Get nearby branches
   */
  async getNearbyBranches(params: {
    latitude: number;
    longitude: number;
    radius_km?: number;
    business_id?: number;
  }): Promise<Branch[]> {
    return apiClient.get(`/branches/nearby`, { params });
  }
}

export const enhancedBranchService = new EnhancedBranchService();

