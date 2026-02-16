// Temporary User & Notification System Service
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

// Create axios instance with credentials
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============================================
// TYPES
// ============================================

export interface TempUser {
  id: number;
  temp_uuid: string;
  name: string;
  phone?: string;
  email?: string;
  created_at: string;
  merged_at?: string;
  merged_to_user_id?: number;
}

export interface UserContact {
  id: number;
  user_id: number;
  contact_type: 'phone' | 'email' | 'address';
  contact_value: string;
  is_primary: boolean;
  is_verified: boolean;
  verified_at?: string;
}

export interface MergeLog {
  id: number;
  temp_user_id: number;
  real_user_id: number;
  merged_by_user_id?: number;
  merge_type: 'auto' | 'manual';
  merged_at: string;
  data_transferred: any;
}

export interface ActivityLog {
  id: number;
  user_id?: number;
  temp_uuid?: string;
  business_id?: number;
  branch_id?: number;
  activity_type: string;
  activity_description: string;
  metadata?: any;
  created_at: string;
}

export interface TrackingLink {
  id: number;
  tracking_uuid: string;
  user_id?: number;
  temp_uuid?: string;
  entity_type: 'order' | 'appointment' | 'slot' | 'queue';
  entity_id: number;
  public_url: string;
  expires_at?: string;
  created_at: string;
}

export interface TempUserStats {
  total_temp_users: number;
  merged_users: number;
  pending_merge: number;
  merge_rate: number;
}

export interface CreateTempUserRequest {
  name: string;
  phone?: string;
  email?: string;
}

export interface FindOrCreateUserRequest {
  name: string;
  phone?: string;
  email?: string;
}

export interface MergeTempUserRequest {
  real_user_id: number;
  merge_type?: 'auto' | 'manual';
}

export interface CreateTrackingLinkRequest {
  user_id?: number;
  temp_uuid?: string;
  entity_type: 'order' | 'appointment' | 'slot' | 'queue';
  entity_id: number;
  expires_in_hours?: number;
}

export interface CreateForCustomerRequest {
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  send_email?: boolean;
  send_sms?: boolean;
  [key: string]: any; // Additional fields based on entity type
}

// ============================================
// TEMPORARY USER ROUTES
// ============================================

export const tempUserService = {
  // Create temp user
  createTempUser: async (data: CreateTempUserRequest): Promise<TempUser> => {
    const response = await api.post('/temp-users', data);
    return response.data;
  },

  // Find or create user
  findOrCreateUser: async (data: FindOrCreateUserRequest): Promise<{ user?: any; temp_user?: TempUser; is_new: boolean }> => {
    const response = await api.post('/temp-users/find-or-create', data);
    return response.data;
  },

  // Merge temp user
  mergeTempUser: async (tempUserId: number, data: MergeTempUserRequest): Promise<{ success: boolean; message: string }> => {
    const response = await api.post(`/temp-users/${tempUserId}/merge`, data);
    return response.data;
  },

  // List temp users (admin)
  getTempUsers: async (params?: { status?: 'pending' | 'merged'; limit?: number; offset?: number }): Promise<TempUser[]> => {
    const response = await api.get('/temp-users', { params });
    return response.data;
  },

  // List merged users (admin)
  getMergedUsers: async (params?: { limit?: number; offset?: number }): Promise<TempUser[]> => {
    const response = await api.get('/temp-users/merged', { params });
    return response.data;
  },

  // Get temp user statistics (admin)
  getTempUserStats: async (): Promise<TempUserStats> => {
    const response = await api.get('/temp-users/stats');
    return response.data;
  },

  // Check pending merge (used during signup)
  checkPendingMerge: async (phone?: string, email?: string): Promise<{ has_pending_merge: boolean; temp_users: TempUser[] }> => {
    const response = await api.get('/temp-users/check-merge', { params: { phone, email } });
    return response.data;
  },

  // Get user contacts
  getUserContacts: async (userId: number): Promise<UserContact[]> => {
    const response = await api.get(`/users/${userId}/contacts`);
    return response.data;
  },

  // Get merge logs for user
  getMergeLogs: async (userId: number): Promise<MergeLog[]> => {
    const response = await api.get(`/users/${userId}/merge-logs`);
    return response.data;
  },
};

// ============================================
// ACTIVITY ROUTES
// ============================================

export const activityService = {
  // Get user activity
  getUserActivity: async (userId: number, params?: { limit?: number; offset?: number; activity_type?: string }): Promise<ActivityLog[]> => {
    const response = await api.get(`/users/${userId}/activity`, { params });
    return response.data;
  },

  // Get temp user activity
  getTempUserActivity: async (tempUuid: string, params?: { limit?: number; offset?: number }): Promise<ActivityLog[]> => {
    const response = await api.get(`/temp-users/${tempUuid}/activity`, { params });
    return response.data;
  },

  // Get business activity
  getBusinessActivity: async (businessId: number, params?: { limit?: number; offset?: number; activity_type?: string }): Promise<ActivityLog[]> => {
    const response = await api.get(`/businesses/${businessId}/activity`, { params });
    return response.data;
  },

  // Get branch activity
  getBranchActivity: async (branchId: number, params?: { limit?: number; offset?: number }): Promise<ActivityLog[]> => {
    const response = await api.get(`/branches/${branchId}/activity`, { params });
    return response.data;
  },

  // Get activity statistics
  getActivityStats: async (params?: { user_id?: number; business_id?: number; start_date?: string; end_date?: string }): Promise<any> => {
    const response = await api.get('/activity/stats', { params });
    return response.data;
  },
};

// ============================================
// TRACKING ROUTES
// ============================================

export const trackingService = {
  // Get tracking info (PUBLIC - no auth required)
  getTrackingInfo: async (trackingUuid: string): Promise<any> => {
    const response = await api.get(`/track/${trackingUuid}`);
    return response.data;
  },

  // Create tracking link
  createTrackingLink: async (data: CreateTrackingLinkRequest): Promise<TrackingLink> => {
    const response = await api.post('/tracking/links', data);
    return response.data;
  },

  // Get user's tracking links
  getUserTrackingLinks: async (userId: number): Promise<TrackingLink[]> => {
    const response = await api.get(`/users/${userId}/tracking-links`);
    return response.data;
  },

  // Get temp user's tracking links
  getTempUserTrackingLinks: async (tempUuid: string): Promise<TrackingLink[]> => {
    const response = await api.get(`/temp-users/${tempUuid}/tracking-links`);
    return response.data;
  },

  // Delete expired tracking links (admin)
  deleteExpiredLinks: async (): Promise<{ deleted_count: number }> => {
    const response = await api.delete('/tracking/links/expired');
    return response.data;
  },
};

// ============================================
// CREATE FOR CUSTOMER ROUTES
// ============================================

export const createForCustomerService = {
  // Create order for customer
  createOrderForCustomer: async (businessId: number, data: CreateForCustomerRequest): Promise<any> => {
    const response = await api.post(`/businesses/${businessId}/orders/create-for-customer`, data);
    return response.data;
  },

  // Create appointment for customer
  createAppointmentForCustomer: async (businessId: number, data: CreateForCustomerRequest): Promise<any> => {
    const response = await api.post(`/businesses/${businessId}/appointments/create-for-customer`, data);
    return response.data;
  },

  // Book slot for customer
  bookSlotForCustomer: async (businessId: number, data: CreateForCustomerRequest): Promise<any> => {
    const response = await api.post(`/businesses/${businessId}/slots/book-for-customer`, data);
    return response.data;
  },
};

export default {
  tempUser: tempUserService,
  activity: activityService,
  tracking: trackingService,
  createForCustomer: createForCustomerService,
};

