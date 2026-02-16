/**
 * User Types
 * User-related type definitions
 * Enhanced for Unified Role System (Phase 6)
 */

// Legacy enum - kept for backward compatibility
export enum UserRole {
  CUSTOMER = 'customer',
  STAFF = 'staff',
  BUSINESS_OWNER = 'business_owner',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

/**
 * Role model matching backend MOT-Go/models/user.go
 */
export interface Role {
  id: number;
  role_name: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * UserRole model with business/branch context
 * Matches backend MOT-Go/models/user.go UserRole struct
 */
export interface UserRoleAssignment {
  id: number;
  user_id: number;
  role_id: number;
  business_id?: number | null;
  branch_id?: number | null;
  assigned_by?: number | null;
  assigned_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  role?: Role; // Nested role object
  business_name?: string; // Populated by backend
  branch_name?: string; // Populated by backend
}

/**
 * Helper functions for role display
 */
export const getRoleDisplayName = (roleName: string): string => {
  const displayNames: Record<string, string> = {
    customer: 'Customer',
    staff: 'Staff',
    business_owner: 'Business Owner',
    admin: 'Admin',
    super_admin: 'Super Admin',
  };
  return displayNames[roleName] || roleName;
};

export const getRoleIcon = (roleName: string): string => {
  const icons: Record<string, string> = {
    customer: '👤',
    staff: '👔',
    business_owner: '🏢',
    admin: '👔',
    super_admin: '👑',
  };
  return icons[roleName] || '👤';
};

export const getRoleColor = (roleName: string): string => {
  const colors: Record<string, string> = {
    customer: '#3B82F6', // Blue
    staff: '#10B981', // Green
    manager: '#F59E0B', // Amber
    business_owner: '#8B5CF6', // Purple
    admin: '#EF4444', // Red
    super_admin: '#DC2626', // Dark Red
  };
  return colors[roleName] || '#6B7280'; // Gray
};

export interface User {
  id: string | number;
  email: string;
  phone?: string;
  phone_number?: string; // Backend uses snake_case
  name?: string; // Backend uses single name field
  firstName?: string;
  lastName?: string;
  avatar?: string;
  roles: UserRole[] | string[]; // Legacy - kept for backward compatibility
  userRoles?: UserRoleAssignment[]; // New unified role system
  activeRole?: UserRoleAssignment; // Currently active role
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  is_guest?: boolean; // Backend field
  createdAt?: string;
  updatedAt?: string;
  created_at?: string; // Backend uses snake_case
  updated_at?: string; // Backend uses snake_case
}

export interface UserProfile extends User {
  preferences: UserPreferences;
  addresses: Address[];
}

export interface UserPreferences {
  language: string;
  timezone: string;
  notifications: {
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  theme: 'light' | 'dark' | 'system';
}

export interface Address {
  id: string;
  label: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isDefault: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
  available_roles?: UserRoleAssignment[]; // Available roles for the user
  active_role?: UserRoleAssignment; // Currently active role
}

/**
 * Role switching request
 */
export interface SwitchRoleRequest {
  role_id: number;
  business_id?: number | null;
  branch_id?: number | null;
}

/**
 * Role switching response
 */
export interface SwitchRoleResponse {
  token: string; // New JWT with updated role context
  role: UserRoleAssignment; // The switched role
}

// BusinessContext and BranchContext are now defined in ownership.ts
// Import them from there for use in this file
import type { BusinessContext, BranchContext } from './ownership';

/**
 * Extended user response from /auth/me endpoint
 */
export interface CurrentUserResponse {
  id: number;
  name: string;
  email: string;
  phone_number?: string;
  is_active: boolean;
  available_roles: string[]; // Legacy role names
  business_contexts: BusinessContext[];
  branch_contexts: BranchContext[];
  created_at: string;
  updated_at: string;
}
