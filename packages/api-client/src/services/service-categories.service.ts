/**
 * Service Categories API Service
 * Handles service categories and tags for the business app
 */

import { apiClient } from '../core/http-client';

// ============================================
// TypeScript Interfaces
// ============================================

export interface ServiceCategory {
  id?: number;
  business_id: number;
  name: string;
  description?: string;
  image_url?: string;
  position?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ServiceTag {
  id?: number;
  business_id: number;
  name: string;
  tag_type?: 'dietary' | 'allergen' | 'custom';
  color?: string;
  icon?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Service {
  id?: number;
  business_id: number;
  category_id: number;
  name: string;
  description?: string;
  base_price: number;
  discounted_price?: number;
  tax_group_id?: number;
  image_urls?: string[];
  is_available?: boolean;
  availability_hours?: Record<string, string[]>;
  estimated_time_minutes?: number;
  has_queue?: boolean;
  max_queue_length?: number;
  sort_order?: number;
  is_draft?: boolean;
  tags?: ServiceTag[];
  created_at?: string;
  updated_at?: string;
}

// ============================================
// Service Categories API
// ============================================

export const serviceCategoryApi = {
  /**
   * Create service category
   */
  create: async (data: Partial<ServiceCategory>): Promise<ServiceCategory> => {
    return apiClient.post<ServiceCategory>('/service-categories', data);
  },

  /**
   * Get service category by ID
   */
  getById: async (id: number): Promise<ServiceCategory> => {
    return apiClient.get<ServiceCategory>(`/service-categories/${id}`);
  },

  /**
   * Get all service categories
   */
  getAll: async (): Promise<ServiceCategory[]> => {
    return apiClient.get<ServiceCategory[]>('/service-categories');
  },

  /**
   * Get service categories by business ID
   */
  getByBusiness: async (businessId: number): Promise<ServiceCategory[]> => {
    return apiClient.get<ServiceCategory[]>('/service-categories', {
      params: { business_id: businessId },
    });
  },

  /**
   * Update service category
   */
  update: async (id: number, data: Partial<ServiceCategory>): Promise<ServiceCategory> => {
    return apiClient.put<ServiceCategory>(`/service-categories/${id}`, data);
  },

  /**
   * Delete service category
   */
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/service-categories/${id}`);
  },
};

// ============================================
// Service Tags API
// ============================================

export const serviceTagApi = {
  /**
   * Create service tag
   */
  create: async (data: Partial<ServiceTag>): Promise<ServiceTag> => {
    return apiClient.post<ServiceTag>('/tags', data);
  },

  /**
   * Get service tag by ID
   */
  getById: async (id: number): Promise<ServiceTag> => {
    return apiClient.get<ServiceTag>(`/tags/${id}`);
  },

  /**
   * Get service tags by business ID
   */
  getByBusiness: async (businessId: number): Promise<ServiceTag[]> => {
    return apiClient.get<ServiceTag[]>('/tags', {
      params: { business_id: businessId, type: 'service' },
    });
  },

  /**
   * Update service tag
   */
  update: async (id: number, data: Partial<ServiceTag>): Promise<ServiceTag> => {
    return apiClient.put<ServiceTag>(`/tags/${id}`, data);
  },

  /**
   * Delete service tag
   */
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/tags/${id}`);
  },
};

// ============================================
// Services API
// ============================================

export const serviceApi = {
  /**
   * Create service
   */
  create: async (data: Partial<Service> & { tag_ids?: number[] }): Promise<Service> => {
    const { business_id, ...bodyData } = data;
    return apiClient.post<Service>('/services', bodyData, {
      params: { business_id },
    });
  },

  /**
   * Get service by ID
   */
  getById: async (id: number): Promise<Service> => {
    return apiClient.get<Service>(`/services/${id}`);
  },

  /**
   * Get services by business ID
   */
  getByBusiness: async (businessId: number): Promise<Service[]> => {
    const response = await apiClient.get<{ services: Service[]; total_count: number; page: number; page_size: number }>('/services', {
      params: { business_id: businessId },
    });
    return response.services || [];
  },

  /**
   * Get services by category ID
   */
  getByCategory: async (categoryId: number): Promise<Service[]> => {
    return apiClient.get<Service[]>('/services', {
      params: { category_id: categoryId },
    });
  },

  /**
   * Update service
   */
  update: async (id: number, data: Partial<Service>): Promise<Service> => {
    return apiClient.put<Service>(`/services/${id}`, data);
  },

  /**
   * Delete service
   */
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/services/${id}`);
  },
};

