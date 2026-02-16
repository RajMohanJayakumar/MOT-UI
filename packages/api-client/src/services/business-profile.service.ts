/**
 * Business Profile API Service
 * Handles all business profile and branch management operations
 */

import { useAuthStore } from '@/store/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

// Helper function to get auth data from store
const getAuthData = () => {
  return useAuthStore.getState();
};

// Helper function to get auth headers
// NOTE: Tokens are in httpOnly cookies, no need to add Authorization header
const getAuthHeaders = (includeContentType = true): HeadersInit => {
  const headers: HeadersInit = {};

  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }

  // No Authorization header needed - cookies are sent automatically with credentials: 'include'

  return headers;
};

// Types
export interface BusinessProfile {
  id: number;
  owner_id: number;
  category_id: number;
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
  opening_time?: string;
  closing_time?: string;
  average_wait_time: number;
  approval_status: string;
  approval_reason?: string;
  approved_at?: string;
  approved_by?: number;
  created_at: string;
  created_by?: number;
  updated_at: string;
  updated_by?: number;
}

export interface BusinessBranch {
  id: number;
  business_id: number;
  branch_name: string;
  is_main_branch: boolean;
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
  is_active: boolean;
  opening_time?: string;
  closing_time?: string;
  average_wait_time: number;
  created_at: string;
  updated_at: string;
}

export interface OperatingHours {
  id: number;
  branch_id: number;
  day_of_week: string; // 'monday', 'tuesday', etc.
  opening_time: string;
  closing_time: string;
  is_closed: boolean;
  created_at: string;
  created_by: number | null;
  updated_at: string;
  updated_by: number | null;
}

export interface OperatingHoursRequest {
  day_of_week: number; // 0-6 (Sunday-Saturday)
  open_time: string;
  close_time: string;
  is_closed: boolean;
}

export interface OperationConfig {
  id: number;
  business_id: number;
  operation_mode: 'product_listing' | 'queue_management' | 'both';
  enable_online_ordering: boolean;
  enable_ordering?: boolean; // Alias for enable_online_ordering
  enable_table_booking: boolean;
  enable_booking?: boolean; // Alias for enable_table_booking
  enable_queue_system: boolean;
  enable_queue?: boolean; // Alias for enable_queue_system
  enable_delivery: boolean;
  enable_pickup: boolean;
  enable_dine_in: boolean;
  auto_accept_orders: boolean;
  max_advance_booking_days: number;
  min_order_amount?: number;
  delivery_radius?: number;
  estimated_prep_time: number;
  created_at: string;
  updated_at: string;
}

export interface BusinessManager {
  id: number;
  business_id: number;
  user_id: number;
  role: string;
  permissions: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  user_name?: string;
  user_email?: string;
}

export interface BusinessStats {
  total_orders: number;
  total_revenue: number;
  total_customers: number;
  total_reviews: number;
  average_rating: number;
  total_branches: number;
  total_products: number;
  total_bookings: number;
  total_queue_entries: number;
}

// API Functions

export const businessProfileApi = {
  // Get business profile
  getProfile: async (): Promise<BusinessProfile> => {
    const response = await fetch(`${API_BASE_URL}/business/profile`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch business profile');
    const data = await response.json();
    return data.data;
  },

  // Update business profile
  updateProfile: async (profile: Partial<BusinessProfile>): Promise<BusinessProfile> => {
    const response = await fetch(`${API_BASE_URL}/business/profile`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(profile),
    });
    if (!response.ok) throw new Error('Failed to update business profile');
    const data = await response.json();
    return data.data;
  },

  // Upload logo
  uploadLogo: async (file: File): Promise<{ logo_url: string }> => {
    const formData = new FormData();
    formData.append('logo', file);

    const response = await fetch(`${API_BASE_URL}/business/logo`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(false), // Don't include Content-Type for FormData
      body: formData,
    });
    if (!response.ok) throw new Error('Failed to upload logo');
    const data = await response.json();
    return data.data;
  },

  // Upload cover image
  uploadCoverImage: async (file: File): Promise<{ cover_image_url: string }> => {
    const formData = new FormData();
    formData.append('cover_image', file);

    const response = await fetch(`${API_BASE_URL}/business/cover-image`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(false), // Don't include Content-Type for FormData
      body: formData,
    });
    if (!response.ok) throw new Error('Failed to upload cover image');
    const data = await response.json();
    return data.data;
  },

  // Get branches
  getBranches: async (): Promise<BusinessBranch[]> => {
    // Get business_id from auth store
    const authData = getAuthData();
    const businessId = authData?.activeRole?.business_id;  // Fixed: activeRole instead of active_role
    if (!businessId) {
      throw new Error('No active business');
    }

    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/branches`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch branches');
    const data = await response.json();
    return data.data;
  },

  // Create branch
  createBranch: async (branch: Partial<BusinessBranch>): Promise<BusinessBranch> => {
    // Get business_id from auth store
    const authData = getAuthData();
    const businessId = authData?.activeRole?.business_id;  // Fixed: activeRole instead of active_role
    if (!businessId) {
      throw new Error('No active business');
    }

    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/branches`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(branch),
    });
    if (!response.ok) throw new Error('Failed to create branch');
    const data = await response.json();
    return data.data;
  },

  // Get branch
  getBranch: async (branchId: number): Promise<BusinessBranch> => {
    // Get business_id from auth store
    const authData = getAuthData();
    const businessId = authData?.activeRole?.business_id;  // Fixed: activeRole instead of active_role
    if (!businessId) {
      throw new Error('No active business');
    }

    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/branches/${branchId}`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch branch');
    const data = await response.json();
    return data.data;
  },

  // Update branch
  updateBranch: async (branchId: number, branch: Partial<BusinessBranch>): Promise<BusinessBranch> => {
    // Get business_id from auth store
    const authData = getAuthData();
    const businessId = authData?.activeRole?.business_id;  // Fixed: activeRole instead of active_role
    if (!businessId) {
      throw new Error('No active business');
    }

    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/branches/${branchId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(branch),
    });
    if (!response.ok) throw new Error('Failed to update branch');
    const data = await response.json();
    return data.data;
  },

  // Delete branch
  deleteBranch: async (branchId: number): Promise<void> => {
    // Get business_id from auth store
    const authData = getAuthData();
    const businessId = authData?.activeRole?.business_id;  // Fixed: activeRole instead of active_role
    if (!businessId) {
      throw new Error('No active business');
    }

    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/branches/${branchId}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to delete branch');
  },

  // Get operating hours
  getOperatingHours: async (branchId?: number): Promise<OperatingHours[]> => {
    if (!branchId) {
      throw new Error('Branch ID is required to fetch operating hours');
    }

    // Get business_id from auth store
    const authData = getAuthData();
    const businessId = authData?.activeRole?.business_id;  // Fixed: activeRole instead of active_role
    if (!businessId) {
      throw new Error('No active business');
    }

    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/branches/${branchId}/hours`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch operating hours');
    const data = await response.json();
    return data.data;
  },

  // Update operating hours
  updateOperatingHours: async (branchId: number | undefined, hours: OperatingHoursRequest[]): Promise<OperatingHours[]> => {
    if (!branchId) {
      throw new Error('Branch ID is required to update operating hours');
    }

    // Get business_id from auth store
    const authData = getAuthData();
    const businessId = authData?.activeRole?.business_id;  // Fixed: activeRole instead of active_role
    if (!businessId) {
      throw new Error('No active business');
    }

    // Backend expects array directly, not wrapped in object
    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/branches/${branchId}/hours`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(hours),
    });
    if (!response.ok) throw new Error('Failed to update operating hours');
    const data = await response.json();
    return data.data;
  },

  // Get operation config
  getOperationConfig: async (): Promise<OperationConfig> => {
    const response = await fetch(`${API_BASE_URL}/business/config`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch operation config');
    const data = await response.json();
    return data.data;
  },

  // Update operation config
  updateOperationConfig: async (config: Partial<OperationConfig>): Promise<OperationConfig> => {
    const response = await fetch(`${API_BASE_URL}/business/config`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(config),
    });
    if (!response.ok) throw new Error('Failed to update operation config');
    const data = await response.json();
    return data.data;
  },

  // Get business stats
  getStats: async (): Promise<BusinessStats> => {
    const response = await fetch(`${API_BASE_URL}/business/stats`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch business stats');
    const data = await response.json();
    return data.data;
  },

  // Get managers
  getManagers: async (): Promise<BusinessManager[]> => {
    const response = await fetch(`${API_BASE_URL}/business/managers`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch managers');
    const data = await response.json();
    return data.data;
  },

  // Add manager
  addManager: async (userId: number, role: string): Promise<BusinessManager> => {
    const response = await fetch(`${API_BASE_URL}/business/managers`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ user_id: userId, role }),
    });
    if (!response.ok) throw new Error('Failed to add manager');
    const data = await response.json();
    return data.data;
  },

  // Remove manager
  removeManager: async (managerId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/business/managers/${managerId}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to remove manager');
  },
};

