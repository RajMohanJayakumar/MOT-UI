/**
 * Staff Management & Invitation Service
 * Handles staff invitations, permissions, and management
 */

import { apiClient } from '../core/http-client';

// ============================================
// TYPES
// ============================================

export interface StaffMember {
  id: number;
  user_id: number;
  role_id: number; // Role ID needed for staff actions
  business_id: number;
  name: string;
  user_name: string;
  job_title?: string; // Free-text job title (e.g., "Chef", "Manager", "Cashier")
  email: string;
  phone_number: string;
  role: string; // "staff" or "manager"
  is_active: number; // 1 = active, 2 = temporarily disabled, 0 = soft deleted
  branch_ids: number[];
  permissions: string[];
  created_at: string;
}

export interface StaffInvitation {
  id: number;
  business_id: number;
  invited_user_id: number;
  invited_by: number;
  role_id: number;
  job_title?: string; // Free-text job title
  branch_ids: number[];
  permissions: Record<string, boolean>;
  status: 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled';
  invited_at: string;
  responded_at?: string;
  expires_at: string;
  notification_sent: boolean;
  message?: string;
  // Relationships
  business?: any;
  invited_user?: any;
  inviter?: any;
  role?: any;
}

export interface SearchUserRequest {
  query: string; // Email or phone number
}

export interface SendInvitationRequest {
  business_id: number;
  invited_user_id: number;
  role_id: number;
  job_title?: string; // Free-text job title
  branch_ids: number[];
  permissions: Record<string, boolean>;
  message?: string;
}

export interface InvitationStats {
  total_invitations: number;
  pending_invitations: number;
  accepted_invitations: number;
  declined_invitations: number;
  expired_invitations: number;
}

// ============================================
// STAFF INVITATION API
// ============================================

export const staffInvitationApi = {
  /**
   * Search for user by email or phone
   */
  searchUser: async (query: string): Promise<any> => {
    return apiClient.post(`/staff/search`, { query });
  },

  /**
   * Send invitation to user
   */
  sendInvitation: (data: SendInvitationRequest): Promise<StaffInvitation> =>
    apiClient.post<StaffInvitation>(`/staff/invite`, data),

  /**
   * Get pending invitations for current user
   */
  getPendingInvitations: async (): Promise<StaffInvitation[]> => {
    const response = await apiClient.get(`/staff/invitations/pending`);
    return response.data || [];
  },

  /**
   * Get all invitations for business (with optional status filter)
   */
  getBusinessInvitations: async (_businessId: number, status?: string): Promise<StaffInvitation[]> => {
    const params = status ? { status } : {};
    const response = await apiClient.get(`/staff/invitations`, { params });
    return response.data || [];
  },

  /**
   * Get invitation statistics
   */
  getInvitationStats: (_businessId: number): Promise<InvitationStats> =>
    apiClient.get<InvitationStats>(`/staff/invitations/stats`),

  /**
   * Accept invitation
   */
  acceptInvitation: async (invitationId: number): Promise<void> => {
    await apiClient.post(`/staff/invitations/${invitationId}/accept`);
  },

  /**
   * Decline invitation
   */
  declineInvitation: async (invitationId: number): Promise<void> => {
    await apiClient.post(`/staff/invitations/${invitationId}/decline`);
  },

  /**
   * Cancel invitation (business owner only)
   */
  cancelInvitation: async (invitationId: number): Promise<void> => {
    await apiClient.post(`/staff/invitations/${invitationId}/cancel`);
  },
};

// ============================================
// STAFF MANAGEMENT API
// ============================================

export const staffApi = {
  /**
   * Get all staff members for business
   * @param businessId - Business ID
   * @param includeInactive - Whether to include deactivated staff (default: false)
   */
  getStaff: async (businessId: number, includeInactive = false): Promise<StaffMember[]> => {
    const response = await apiClient.get(`/biz/${businessId}/staff`, {
      params: { include_inactive: includeInactive },
    });
    return response.data || [];
  },

  /**
   * Update staff member (permissions, branches, etc.)
   */
  updateStaff: (staffId: number, data: Partial<StaffMember>): Promise<StaffMember> =>
    apiClient.put<StaffMember>(`/staff/${staffId}`, data),

  /**
   * Remove staff member (DEPRECATED: Use removeStaff instead)
   */
  deleteStaff: async (staffId: number): Promise<void> => {
    await apiClient.delete(`/staff/${staffId}`);
  },

  /**
   * Temporarily disable staff member (is_active = 2)
   * Staff can be re-enabled without a new invitation
   */
  temporarilyDisableStaff: async (userId: number, roleId: number, businessId: number): Promise<void> => {
    await apiClient.post(`/roles/temporarily-disable`, {
      user_id: userId,
      role_id: roleId,
      business_id: businessId,
    });
  },

  /**
   * Re-enable a temporarily disabled staff member (is_active = 1)
   */
  enableStaff: async (userId: number, roleId: number, businessId: number): Promise<void> => {
    await apiClient.post(`/roles/enable`, {
      user_id: userId,
      role_id: roleId,
      business_id: businessId,
    });
  },

  /**
   * Permanently remove staff member (is_active = 0, soft delete)
   * Staff needs a new invitation to rejoin
   */
  removeStaff: async (userId: number, roleId: number, businessId: number): Promise<void> => {
    await apiClient.post(`/roles/remove`, {
      user_id: userId,
      role_id: roleId,
      business_id: businessId,
    });
  },

  /**
   * Get staff members assigned to a specific branch
   */
  getBranchStaff: async (branchId: number): Promise<BranchStaffMember[]> => {
    const response = await apiClient.get(`/roles/staff/${branchId}`);
    return response.data || [];
  },

  /**
   * Get owners of a specific branch
   */
  getBranchOwners: async (branchId: number): Promise<BranchOwner[]> => {
    const response = await apiClient.get(`/roles/branch-owners/${branchId}`);
    return response.data || [];
  },

  /**
   * Get owners of a business
   */
  getBusinessOwners: async (businessId: number): Promise<BusinessOwner[]> => {
    const response = await apiClient.get(`/roles/business-owners/${businessId}`);
    return response.data || [];
  },

  /**
   * Remove a business owner/co-owner
   */
  removeBusinessOwner: async (businessId: number, userId: number): Promise<void> => {
    await apiClient.delete(`/roles/business-owners/${businessId}/${userId}`);
  },

  /**
   * Remove a branch owner/co-owner
   */
  removeBranchOwner: async (branchId: number, userId: number): Promise<void> => {
    await apiClient.delete(`/roles/branch-owners/${branchId}/${userId}`);
  },
};

// ============================================
// BRANCH STAFF & OWNER TYPES
// ============================================

export interface BranchStaffMember {
  id: number;
  user_id: number;
  branch_id: number;
  role_name: string;
  is_active: boolean;
  assigned_at: string;
  user?: {
    id: number;
    name: string;
    email: string;
    phone_number?: string;
  };
}

export interface BranchOwner {
  id: number;
  user_id: number;
  branch_id: number;
  is_primary: boolean;
  created_at: string;
  user?: {
    id: number;
    name: string;
    email: string;
    phone_number?: string;
  };
}

export interface BusinessOwner {
  id: number;
  user_id: number;
  business_id: number;
  is_primary: boolean;
  created_at: string;
  user?: {
    id: number;
    name: string;
    email: string;
    phone_number?: string;
  };
}

// ============================================
// OWNER INVITATION TYPES
// ============================================

export type OwnerInviteType = 'business_owner' | 'branch_owner';

export interface OwnerInvitation {
  id: number;
  invite_type: OwnerInviteType;
  business_id: number;
  business_name: string;
  branch_id?: number;
  branch_name?: string;
  invited_user_id: number;
  invited_user_name: string;
  invited_user_email: string;
  invited_by: number;
  inviter_name: string;
  is_primary: boolean;
  status: 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled';
  invited_at: string;
  responded_at?: string;
  expires_at: string;
  message?: string;
  is_expired: boolean;
}

export interface SendOwnerInvitationRequest {
  invite_type: OwnerInviteType;
  business_id: number;
  branch_id?: number;
  query: string; // Email or phone number
  is_primary?: boolean;
  message?: string;
}

export interface OwnerInvitationStats {
  total_sent: number;
  business_owner_pending: number;
  business_owner_accepted: number;
  branch_owner_pending: number;
  branch_owner_accepted: number;
}

// ============================================
// OWNER INVITATION API
// ============================================

export const ownerInvitationApi = {
  /**
   * Send owner invitation
   */
  sendInvitation: (data: SendOwnerInvitationRequest): Promise<OwnerInvitation> =>
    apiClient.post<OwnerInvitation>(`/owner/invite`, data),

  /**
   * Get pending owner invitations for current user
   */
  getPendingInvitations: async (): Promise<OwnerInvitation[]> => {
    const response = await apiClient.get(`/owner/invitations/pending`);
    return response.data || [];
  },

  /**
   * Get all owner invitations for business (with optional filters)
   */
  getBusinessInvitations: async (
    businessId: number,
    inviteType?: OwnerInviteType,
    status?: string
  ): Promise<OwnerInvitation[]> => {
    const params: Record<string, any> = { business_id: businessId };
    if (inviteType) params.invite_type = inviteType;
    if (status) params.status = status;
    const response = await apiClient.get(`/owner/invitations`, { params });
    return response.data || [];
  },

  /**
   * Get all owner invitations for branch
   */
  getBranchInvitations: async (branchId: number, status?: string): Promise<OwnerInvitation[]> => {
    const params: Record<string, any> = { branch_id: branchId };
    if (status) params.status = status;
    const response = await apiClient.get(`/owner/invitations/branch`, { params });
    return response.data || [];
  },

  /**
   * Get owner invitation statistics
   */
  getInvitationStats: (businessId: number): Promise<OwnerInvitationStats> =>
    apiClient.get<OwnerInvitationStats>(`/owner/invitations/stats`, {
      params: { business_id: businessId },
    }),

  /**
   * Accept owner invitation
   */
  acceptInvitation: async (invitationId: number): Promise<void> => {
    await apiClient.post(`/owner/invitations/${invitationId}/accept`);
  },

  /**
   * Decline owner invitation
   */
  declineInvitation: async (invitationId: number, reason?: string): Promise<void> => {
    await apiClient.post(`/owner/invitations/${invitationId}/decline`, { reason });
  },

  /**
   * Cancel owner invitation (business owner only)
   */
  cancelInvitation: async (invitationId: number): Promise<void> => {
    await apiClient.post(`/owner/invitations/${invitationId}/cancel`);
  },

  /**
   * Transfer business ownership to a co-owner
   */
  transferBusinessOwnership: async (businessId: number, newOwnerId: number): Promise<void> => {
    await apiClient.put('/roles/business-owners/transfer', {
      business_id: businessId,
      new_owner_id: newOwnerId,
    });
  },

  /**
   * Transfer branch ownership to a co-owner
   */
  transferBranchOwnership: async (branchId: number, newOwnerId: number): Promise<void> => {
    await apiClient.put('/roles/branch-owners/transfer', {
      branch_id: branchId,
      new_owner_id: newOwnerId,
    });
  },
};
