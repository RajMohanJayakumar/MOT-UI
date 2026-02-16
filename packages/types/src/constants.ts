/**
 * Global Constants for MOT Application
 * These constants should be used consistently across all apps
 */

// ============================================
// USER ROLE STATUS CONSTANTS (Three-State System)
// ============================================
// Uses integer values for three states:
// - 1 = Active (staff member is active and can access the business)
// - 2 = Temporarily Disabled (staff member is temporarily disabled, can be re-enabled easily)
// - 0 = Soft Deleted (staff member is removed, needs new invitation to rejoin)

/**
 * User role is active and user has full access
 */
export const ROLE_STATUS_ACTIVE = 1;

/**
 * User role is temporarily disabled - can be re-enabled without new invitation
 */
export const ROLE_STATUS_TEMPORARILY_DISABLED = 2;

/**
 * User role is soft deleted - user needs new invitation to rejoin
 */
export const ROLE_STATUS_SOFT_DELETED = 0;

// ============================================
// USER STATUS CONSTANTS
// ============================================

/**
 * User account is active
 */
export const USER_STATUS_ACTIVE = 1;

/**
 * User account is inactive/deactivated
 */
export const USER_STATUS_INACTIVE = 0;

// ============================================
// BUSINESS STATUS CONSTANTS
// ============================================

/**
 * Business is active
 */
export const BUSINESS_STATUS_ACTIVE = 1;

/**
 * Business is inactive
 */
export const BUSINESS_STATUS_INACTIVE = 0;

// ============================================
// INVITATION STATUS CONSTANTS
// ============================================

/**
 * Invitation is pending acceptance
 */
export const INVITATION_STATUS_PENDING = 'pending';

/**
 * Invitation has been accepted
 */
export const INVITATION_STATUS_ACCEPTED = 'accepted';

/**
 * Invitation has been rejected
 */
export const INVITATION_STATUS_REJECTED = 'rejected';

/**
 * Invitation has expired
 */
export const INVITATION_STATUS_EXPIRED = 'expired';

/**
 * Invitation has been cancelled
 */
export const INVITATION_STATUS_CANCELLED = 'cancelled';

// ============================================
// STAFF ACTION CONSTANTS
// ============================================

/**
 * Action to temporarily disable a staff member - can be re-enabled easily
 */
export const STAFF_ACTION_TEMPORARILY_DISABLE = 'temporarily_disable';

/**
 * Action to re-enable a temporarily disabled staff member
 */
export const STAFF_ACTION_ENABLE = 'enable';

/**
 * Action to permanently remove a staff member (soft delete) - needs new invitation to rejoin
 */
export const STAFF_ACTION_REMOVE = 'remove';

// ============================================
// TYPE EXPORTS
// ============================================

export type RoleStatus =
  | typeof ROLE_STATUS_ACTIVE
  | typeof ROLE_STATUS_TEMPORARILY_DISABLED
  | typeof ROLE_STATUS_SOFT_DELETED;

export type InvitationStatus =
  | typeof INVITATION_STATUS_PENDING
  | typeof INVITATION_STATUS_ACCEPTED
  | typeof INVITATION_STATUS_REJECTED
  | typeof INVITATION_STATUS_EXPIRED
  | typeof INVITATION_STATUS_CANCELLED;

export type StaffAction =
  | typeof STAFF_ACTION_TEMPORARILY_DISABLE
  | typeof STAFF_ACTION_ENABLE
  | typeof STAFF_ACTION_REMOVE;

