/**
 * Role Service
 * API service for role management and switching
 * Integrates with MOT-Go backend unified role system (Phase 6)
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export interface Role {
  id: number;
  role_name: string;
  description?: string;
  permissions?: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserRoleAssignment {
  id: number;
  user_id: number;
  role_id: number;
  role?: Role;
  business_id?: number;
  business_name?: string;
  branch_id?: number;
  branch_name?: string;
  is_active: boolean;
  assigned_at: string;
  assigned_by?: number;
}

export interface SwitchRoleRequest {
  role_id: number;
  business_id?: number;
  branch_id?: number;
}

export interface SwitchRoleResponse {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
    active_role: string;
    business_id?: number;
    branch_id?: number;
  };
}

class RoleService {
  /**
   * Get all roles assigned to the current user
   * GET /roles/my
   */
  async getMyRoles(): Promise<UserRoleAssignment[]> {
    try {
      const response = await apiClient.get<{ roles: UserRoleAssignment[] }>(
        '/roles/my'
      );
      return response.roles || [];
    } catch (error) {
      console.error('[RoleService] Error fetching user roles:', error);
      throw error;
    }
  }

  /**
   * Switch to a different role
   * POST /roles/switch
   * Returns new JWT token with updated role context
   */
  async switchRole(request: SwitchRoleRequest): Promise<SwitchRoleResponse> {
    try {
      return apiClient.post<SwitchRoleResponse>(
        '/roles/switch',
        request
      );
    } catch (error) {
      console.error('[RoleService] Error switching role:', error);
      throw error;
    }
  }

  /**
   * Get permissions for a specific role
   * GET /roles/permissions?role_id={roleId}
   */
  async getRolePermissions(roleId: number): Promise<string[]> {
    try {
      const response = await apiClient.get<{ permissions: string[] }>(
        '/roles/permissions',
        {
          params: { role_id: roleId },
        }
      );
      return response.permissions || [];
    } catch (error) {
      console.error('[RoleService] Error fetching permissions:', error);
      throw error;
    }
  }

  /**
   * Get all available roles (for admin)
   * GET /roles
   */
  async getAllRoles(): Promise<Role[]> {
    try {
      const response = await apiClient.get<{ roles: Role[] }>(
        '/roles'
      );
      return response.roles || [];
    } catch (error) {
      console.error('[RoleService] Error fetching all roles:', error);
      throw error;
    }
  }

  /**
   * Check if user has a specific role
   */
  hasRole(userRoles: UserRoleAssignment[], roleName: string): boolean {
    return userRoles.some(
      (ur) => ur.role?.role_name === roleName && ur.is_active
    );
  }

  /**
   * Check if user has any of the specified roles
   */
  hasAnyRole(userRoles: UserRoleAssignment[], roleNames: string[]): boolean {
    return userRoles.some(
      (ur) => ur.role?.role_name && roleNames.includes(ur.role.role_name) && ur.is_active
    );
  }

  /**
   * Get role scope description
   */
  getRoleScopeDescription(role: UserRoleAssignment): string {
    if (!role.business_id && !role.branch_id) {
      return 'Global';
    } else if (role.branch_id) {
      return role.branch_name || `Branch ${role.branch_id}`;
    } else if (role.business_id) {
      return role.business_name || `Business ${role.business_id}`;
    }
    return 'Unknown Scope';
  }

  /**
   * Get full display text for a role
   */
  getRoleFullDisplayText(role: UserRoleAssignment): string {
    const roleName = role.role?.role_name || 'Unknown';
    const displayName = this.getRoleDisplayName(roleName);
    const scope = this.getRoleScopeDescription(role);

    if (scope === 'Global') {
      return displayName;
    }
    return `${displayName} - ${scope}`;
  }

  /**
   * Get role display name
   */
  private getRoleDisplayName(roleName: string): string {
    const displayNames: Record<string, string> = {
      customer: 'Customer',
      staff: 'Staff',
      business_owner: 'Business Owner',
      admin: 'Admin',
      super_admin: 'Super Admin',
    };
    return displayNames[roleName] || roleName;
  }
}

export const roleService = new RoleService();

