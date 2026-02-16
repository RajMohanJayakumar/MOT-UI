/**
 * Ownership & Roles Types
 * Types for the new ownership and roles system
 */

// ============================================
// ENUMS
// ============================================

export type CommunityStatus = 'pending' | 'approved' | 'disabled';
export type BranchType = 'owned' | 'franchise';
export type StaffRoleType = 'manager' | 'staff' | 'cashier' | 'waiter' | 'chef' | 'delivery';

// ============================================
// COMMUNITY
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
  status: CommunityStatus;
  is_active: boolean;
  is_featured: boolean;
  total_branches: number;
  created_at: string;
  updated_at: string;
}

// ============================================
// ROLE ASSIGNMENTS
// ============================================

export interface BusinessOwnerRole {
  id: number;
  user_id: number;
  business_id: number;
  is_primary: boolean;
  assigned_by?: number;
  assigned_at: string;
  is_active: boolean;
  // Populated relations
  user?: UserBasic;
  business?: BusinessBasic;
}

export interface BranchOwnerRole {
  id: number;
  user_id: number;
  branch_id: number;
  is_primary: boolean;
  assigned_by?: number;
  assigned_at: string;
  is_active: boolean;
  // Populated relations
  user?: UserBasic;
  branch?: BranchBasic;
}

export interface CommunityOwnerRole {
  id: number;
  user_id: number;
  community_id: number;
  is_primary: boolean;
  assigned_by?: number;
  assigned_at: string;
  is_active: boolean;
  // Populated relations
  user?: UserBasic;
  community?: Community;
}

export interface StaffAssignment {
  id: number;
  user_id: number;
  branch_id: number;
  role_type: StaffRoleType;
  assigned_by?: number;
  assigned_at: string;
  is_active: boolean;
  // Populated relations
  user?: UserBasic;
  branch?: BranchBasic;
}

// ============================================
// USER CONTEXT
// ============================================

export interface BusinessContext {
  business_id: number;
  business_name: string;
  is_primary: boolean;
  branch_ids: number[];
}

export interface BranchContext {
  branch_id: number;
  branch_name: string;
  business_id: number;
  business_name: string;
  community_id?: number;
  is_primary: boolean;
}

export interface CommunityContext {
  community_id: number;
  community_name: string;
  is_primary: boolean;
  branch_ids: number[];
}

export interface StaffContext {
  branch_id: number;
  branch_name: string;
  business_id: number;
  business_name: string;
  role_type: StaffRoleType;
}

export interface UserContext {
  user_id: number;
  is_admin: boolean;
  is_super_admin: boolean;
  owned_businesses: BusinessContext[];
  owned_branches: BranchContext[];
  owned_communities: CommunityContext[];
  staff_assignments: StaffContext[];
  all_business_ids: number[];
  all_branch_ids: number[];
  all_community_ids: number[];
}

// ============================================
// BASIC TYPES (for population)
// ============================================

export interface UserBasic {
  id: number;
  name: string;
  email: string;
  phone_number?: string;
}

export interface BusinessBasic {
  id: number;
  name: string;
  image_url?: string;
  status: string;
}

export interface BranchBasic {
  id: number;
  business_id: number;
  branch_name: string;
  branch_type: BranchType;
  community_id?: number;
  is_main_branch: boolean;
}

