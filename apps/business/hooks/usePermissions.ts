'use client';

import { useMemo } from 'react';
import { useAuth } from '@mot/auth';

/**
 * Permission Codes
 * Based on the backend permission system
 */
export const PERMISSIONS = {
  // Service Management
  SERVICE_CREATE: 'service.create',
  SERVICE_READ: 'service.read',
  SERVICE_UPDATE: 'service.update',
  SERVICE_DELETE: 'service.delete',
  SERVICE_MANAGE: 'service.manage',

  // Order Management
  ORDER_CREATE: 'order.create',
  ORDER_READ: 'order.read',
  ORDER_UPDATE: 'order.update',
  ORDER_DELETE: 'order.delete',
  ORDER_MANAGE: 'order.manage',

  // Menu Management
  MENU_CREATE: 'menu.create',
  MENU_READ: 'menu.read',
  MENU_UPDATE: 'menu.update',
  MENU_DELETE: 'menu.delete',
  MENU_MANAGE: 'menu.manage',

  // Staff Management
  STAFF_CREATE: 'staff.create',
  STAFF_READ: 'staff.read',
  STAFF_UPDATE: 'staff.update',
  STAFF_DELETE: 'staff.delete',
  STAFF_MANAGE: 'staff.manage',

  // Branch Management
  BRANCH_VIEW: 'branch.view',
  BRANCH_CREATE: 'branch.create',
  BRANCH_EDIT: 'branch.edit',
  BRANCH_DELETE: 'branch.delete',

  // Business Settings
  SETTINGS_READ: 'settings.read',
  SETTINGS_UPDATE: 'settings.update',
  SETTINGS_MANAGE: 'settings.manage',

  // Reports
  REPORTS_VIEW: 'reports.view',
  REPORTS_EXPORT: 'reports.export',

  // Analytics
  ANALYTICS_VIEW: 'analytics.view',
  ANALYTICS_EXPORT: 'analytics.export',

  // Queue Management
  QUEUE_VIEW: 'queue.view',
  QUEUE_MANAGE: 'queue.manage',

  // Booking Management
  BOOKING_VIEW: 'booking.view',
  BOOKING_CREATE: 'booking.create',
  BOOKING_EDIT: 'booking.edit',
} as const;

export type PermissionCode = typeof PERMISSIONS[keyof typeof PERMISSIONS];

/**
 * usePermissions Hook
 *
 * Provides ownership-based permission checking for the business app.
 * Uses businessContexts and branchContexts to determine access levels.
 *
 * Ownership hierarchy:
 * - Business Owner (owns business via businessContexts): Full access to owned businesses
 * - Business Co-Owner: Full access to business (same as owner)
 * - Branch Owner (owns branch via branchContexts with role='owner'): Full access to owned branches
 * - Branch Manager (branchContexts with role='manager'): Manage branch operations
 * - Staff (branchContexts with role='staff'): Limited operational access
 *
 * Note: "manager" is now just a job title, not a hardcoded role.
 * Access is determined by ownership contexts and permissions, not role names.
 *
 * @example
 * ```tsx
 * const { can, isBusinessOwner, isBranchOwner, hasBusinessAccess } = usePermissions();
 *
 * if (can(PERMISSIONS.SERVICE_CREATE)) {
 *   // Show create service button
 * }
 *
 * if (isBusinessOwner) {
 *   // Show owner-only features like ownership transfer
 * }
 * ```
 */
export function usePermissions() {
  const {
    activeRole,
    businessId,
    branchId,
    businessContexts,
    branchContexts,
    activeBusinessId,
    activeBranchId,
  } = useAuth();

  // Determine ownership based on contexts (not hardcoded role names)
  const isBusinessOwner = useMemo(() => {
    if (!activeBusinessId && !businessId) return false;
    const targetBusinessId = activeBusinessId || businessId;
    return businessContexts?.some(
      (ctx) => ctx.business_id === targetBusinessId && ctx.role === 'owner'
    ) ?? false;
  }, [businessContexts, activeBusinessId, businessId]);

  // Check if user is a co-owner of the current business
  // Note: In the new model, co-owners have role='owner' with is_primary=false
  const isBusinessCoOwner = useMemo(() => {
    if (!activeBusinessId && !businessId) return false;
    const targetBusinessId = activeBusinessId || businessId;
    const ctx = businessContexts?.find((c) => c.business_id === targetBusinessId);
    return ctx?.role === 'owner' && !ctx?.is_primary;
  }, [businessContexts, activeBusinessId, businessId]);

  // Check if user owns any business
  const ownsAnyBusiness = useMemo(() => {
    return (businessContexts?.length ?? 0) > 0;
  }, [businessContexts]);

  // Check if user is a branch owner for the current branch
  const isBranchOwner = useMemo(() => {
    if (!activeBranchId && !branchId) return false;
    const targetBranchId = activeBranchId || branchId;
    return branchContexts?.some(
      (ctx) => ctx.branch_id === targetBranchId && ctx.role === 'owner'
    ) ?? false;
  }, [branchContexts, activeBranchId, branchId]);

  // Check if user is a branch manager (role='manager' in branchContexts)
  const isBranchManager = useMemo(() => {
    if (!activeBranchId && !branchId) return false;
    const targetBranchId = activeBranchId || branchId;
    return branchContexts?.some(
      (ctx) => ctx.branch_id === targetBranchId && ctx.role === 'manager'
    ) ?? false;
  }, [branchContexts, activeBranchId, branchId]);

  // Check if user is staff at the current branch
  const isBranchStaff = useMemo(() => {
    if (!activeBranchId && !branchId) return false;
    const targetBranchId = activeBranchId || branchId;
    return branchContexts?.some(
      (ctx) => ctx.branch_id === targetBranchId && ctx.role === 'staff'
    ) ?? false;
  }, [branchContexts, activeBranchId, branchId]);

  // Check if user has any access to the current business (owner, co-owner, branch owner, manager, or staff)
  const hasBusinessAccess = useMemo(() => {
    const targetBusinessId = activeBusinessId || businessId;
    if (!targetBusinessId) return false;

    // Check business ownership
    const hasBizOwnership = businessContexts?.some(
      (ctx) => ctx.business_id === targetBusinessId
    ) ?? false;

    // Check branch-level access - branchContexts means user has access to at least one branch
    // Note: BranchContext doesn't have business_id, so we just check if there are any branch contexts
    const hasBranchAccess = (branchContexts?.length ?? 0) > 0;

    return hasBizOwnership || hasBranchAccess;
  }, [businessContexts, branchContexts, activeBusinessId, businessId]);

  // Legacy role checks (for backward compatibility during transition)
  const roleName = activeRole?.role_name || '';
  const isLegacyOwner = roleName === 'business_owner';
  const isLegacyStaff = roleName === 'staff';
  const isCustomer = roleName === 'customer' && !hasBusinessAccess;

  // Combined owner check: new ownership model OR legacy role
  const isOwner = isBusinessOwner || isLegacyOwner;

  // Check if user can manage the business (owner, co-owner, or has full permissions)
  const canManageBusiness = isBusinessOwner || isBusinessCoOwner;

  // Check if user can manage the branch (business owner, branch owner, or branch manager)
  const canManageBranch = isBusinessOwner || isBusinessCoOwner || isBranchOwner || isBranchManager;

  /**
   * Check if user has a specific permission
   * Uses ownership context first, falls back to role-based permissions
   */
  const can = useMemo(() => {
    return (permission: PermissionCode): boolean => {
      // Business owners and co-owners have all permissions for their business
      if (isBusinessOwner || isBusinessCoOwner) return true;

      // Customers with no business access have no permissions
      if (isCustomer) return false;

      // Branch owners have full permissions for their branch
      if (isBranchOwner) {
        // Branch owners can do everything except business-level settings
        const businessOnlyPermissions: PermissionCode[] = [
          PERMISSIONS.SETTINGS_MANAGE,
          PERMISSIONS.BRANCH_CREATE,
          PERMISSIONS.BRANCH_DELETE,
        ];
        return !businessOnlyPermissions.includes(permission);
      }

      // Branch managers have operational permissions
      if (isBranchManager) {
        const managerPermissions: PermissionCode[] = [
          PERMISSIONS.SERVICE_CREATE,
          PERMISSIONS.SERVICE_READ,
          PERMISSIONS.SERVICE_UPDATE,
          PERMISSIONS.SERVICE_DELETE,
          PERMISSIONS.SERVICE_MANAGE,
          PERMISSIONS.ORDER_CREATE,
          PERMISSIONS.ORDER_READ,
          PERMISSIONS.ORDER_UPDATE,
          PERMISSIONS.ORDER_MANAGE,
          PERMISSIONS.MENU_CREATE,
          PERMISSIONS.MENU_READ,
          PERMISSIONS.MENU_UPDATE,
          PERMISSIONS.MENU_MANAGE,
          PERMISSIONS.STAFF_READ,
          PERMISSIONS.REPORTS_VIEW,
          PERMISSIONS.REPORTS_EXPORT,
          PERMISSIONS.ANALYTICS_VIEW,
          PERMISSIONS.ANALYTICS_EXPORT,
          PERMISSIONS.SETTINGS_READ,
          PERMISSIONS.QUEUE_VIEW,
          PERMISSIONS.QUEUE_MANAGE,
          PERMISSIONS.BOOKING_VIEW,
          PERMISSIONS.BOOKING_CREATE,
          PERMISSIONS.BOOKING_EDIT,
          PERMISSIONS.BRANCH_VIEW,
          PERMISSIONS.BRANCH_EDIT,
        ];
        return managerPermissions.includes(permission);
      }

      // Staff have limited permissions
      if (isBranchStaff || isLegacyStaff) {
        const staffPermissions: PermissionCode[] = [
          PERMISSIONS.SERVICE_READ,
          PERMISSIONS.ORDER_READ,
          PERMISSIONS.ORDER_UPDATE,
          PERMISSIONS.ORDER_CREATE,
          PERMISSIONS.MENU_READ,
          PERMISSIONS.QUEUE_VIEW,
          PERMISSIONS.QUEUE_MANAGE,
          PERMISSIONS.BOOKING_VIEW,
          PERMISSIONS.BOOKING_CREATE,
        ];
        return staffPermissions.includes(permission);
      }

      return false;
    };
  }, [isBusinessOwner, isBusinessCoOwner, isBranchOwner, isBranchManager, isBranchStaff, isLegacyStaff, isCustomer]);

  /**
   * Check if user has ANY of the specified permissions
   */
  const canAny = (permissions: PermissionCode[]): boolean => {
    return permissions.some(permission => can(permission));
  };

  /**
   * Check if user has ALL of the specified permissions
   */
  const canAll = (permissions: PermissionCode[]): boolean => {
    return permissions.every(permission => can(permission));
  };

  return {
    // Permission checking
    can,
    canAny,
    canAll,

    // Permission codes for reference
    PERMISSIONS,

    // Ownership checks (new model)
    isBusinessOwner,
    isBusinessCoOwner,
    isBranchOwner,
    isBranchManager,
    isBranchStaff,
    ownsAnyBusiness,
    hasBusinessAccess,

    // Capability checks
    canManageBusiness,
    canManageBranch,

    // Combined check for backward compatibility
    isOwner,

    // Legacy (deprecated - use ownership checks instead)
    isCustomer,
    roleName,

    // Context IDs
    businessId: activeBusinessId || businessId,
    branchId: activeBranchId || branchId,
  };
}

