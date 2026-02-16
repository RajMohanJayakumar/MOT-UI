'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  staffApi,
  staffInvitationApi,
  ownerInvitationApi,
  type StaffMember,
  type StaffInvitation,
  type SendInvitationRequest,
  type OwnerInvitation,
  type SendOwnerInvitationRequest,
  type OwnerInviteType,
  type BranchStaffMember,
  type BranchOwner,
  type BusinessOwner,
} from '@mot/api-client';

// ============================================
// Query Keys
// ============================================

export const staffKeys = {
  all: ['staff'] as const,
  list: (businessId: number) => [...staffKeys.all, 'list', businessId] as const,
  branchStaff: (branchId: number) => [...staffKeys.all, 'branch-staff', branchId] as const,
  branchOwners: (branchId: number) => [...staffKeys.all, 'branch-owners', branchId] as const,
  businessOwners: (businessId: number) => [...staffKeys.all, 'business-owners', businessId] as const,
  invitations: (businessId: number) => [...staffKeys.all, 'invitations', businessId] as const,
  pendingInvitations: () => [...staffKeys.all, 'pending'] as const,
  invitationStats: (businessId: number) => [...staffKeys.all, 'stats', businessId] as const,
};

// ============================================
// Staff Management Hooks
// ============================================

/**
 * Get all staff members for business
 */
export function useStaff(
  businessId: number,
  options?: { enabled?: boolean; includeInactive?: boolean }
) {
  return useQuery({
    queryKey: staffKeys.list(businessId),
    queryFn: () => staffApi.getStaff(businessId, options?.includeInactive ?? true),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Update staff member
 */
export function useUpdateStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ staffId, data }: { staffId: number; data: Partial<StaffMember> }) =>
      staffApi.updateStaff(staffId, data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: staffKeys.list(data.business_id) });
      }
    },
  });
}

/**
 * Delete staff member (DEPRECATED: Use useDeactivateStaff instead)
 */
export function useDeleteStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ staffId, businessId }: { staffId: number; businessId: number }) =>
      staffApi.deleteStaff(staffId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.list(variables.businessId) });
    },
  });
}

/**
 * Temporarily disable staff member (is_active = 2)
 * Staff can be re-enabled without a new invitation
 */
export function useTemporarilyDisableStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, roleId, businessId }: { userId: number; roleId: number; businessId: number }) =>
      staffApi.temporarilyDisableStaff(userId, roleId, businessId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.list(variables.businessId) });
    },
  });
}

/**
 * Re-enable a temporarily disabled staff member (is_active = 1)
 */
export function useEnableStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, roleId, businessId }: { userId: number; roleId: number; businessId: number }) =>
      staffApi.enableStaff(userId, roleId, businessId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.list(variables.businessId) });
    },
  });
}

/**
 * Permanently remove staff member (is_active = 0, soft delete)
 * Staff needs a new invitation to rejoin
 */
export function useRemoveStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, roleId, businessId }: { userId: number; roleId: number; businessId: number }) =>
      staffApi.removeStaff(userId, roleId, businessId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.list(variables.businessId) });
    },
  });
}

// ============================================
// Branch Staff & Owner Hooks
// ============================================

/**
 * Get staff members assigned to a specific branch
 */
export function useBranchStaff(branchId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: staffKeys.branchStaff(branchId),
    queryFn: () => staffApi.getBranchStaff(branchId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get owners of a specific branch
 */
export function useBranchOwners(branchId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: staffKeys.branchOwners(branchId),
    queryFn: () => staffApi.getBranchOwners(branchId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get owners of a business
 */
export function useBusinessOwners(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: staffKeys.businessOwners(businessId),
    queryFn: () => staffApi.getBusinessOwners(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Remove a business owner/co-owner
 */
export function useRemoveBusinessOwner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, userId }: { businessId: number; userId: number }) =>
      staffApi.removeBusinessOwner(businessId, userId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.businessOwners(variables.businessId) });
    },
  });
}

/**
 * Remove a branch owner/co-owner
 */
export function useRemoveBranchOwner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ branchId, userId }: { branchId: number; userId: number }) =>
      staffApi.removeBranchOwner(branchId, userId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.branchOwners(variables.branchId) });
    },
  });
}

// ============================================
// Staff Invitation Hooks
// ============================================

/**
 * Search for user by email or phone
 */
export function useSearchUser() {
  return useMutation({
    mutationFn: (query: string) => staffInvitationApi.searchUser(query),
  });
}

/**
 * Send staff invitation
 */
export function useSendInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SendInvitationRequest) => staffInvitationApi.sendInvitation(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.invitations(variables.business_id) });
      queryClient.invalidateQueries({ queryKey: staffKeys.invitationStats(variables.business_id) });
    },
  });
}

/**
 * Get pending invitations for current user
 */
export function usePendingInvitations(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: staffKeys.pendingInvitations(),
    queryFn: () => staffInvitationApi.getPendingInvitations(),
    enabled: options?.enabled !== false,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get all invitations for business
 */
export function useBusinessInvitations(businessId: number, status?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...staffKeys.invitations(businessId), status],
    queryFn: () => staffInvitationApi.getBusinessInvitations(businessId, status),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get invitation statistics
 */
export function useInvitationStats(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: staffKeys.invitationStats(businessId),
    queryFn: () => staffInvitationApi.getInvitationStats(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Accept invitation
 */
export function useAcceptInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: number) => staffInvitationApi.acceptInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.pendingInvitations() });
      queryClient.invalidateQueries({ queryKey: staffKeys.all });
    },
  });
}

/**
 * Decline invitation
 */
export function useDeclineInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: number) => staffInvitationApi.declineInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.pendingInvitations() });
    },
  });
}

// ============================================
// Owner Invitation Query Keys
// ============================================

export const ownerInvitationKeys = {
  all: ['owner-invitations'] as const,
  pending: () => [...ownerInvitationKeys.all, 'pending'] as const,
  business: (businessId: number) => [...ownerInvitationKeys.all, 'business', businessId] as const,
  branch: (branchId: number) => [...ownerInvitationKeys.all, 'branch', branchId] as const,
  stats: (businessId: number) => [...ownerInvitationKeys.all, 'stats', businessId] as const,
};

// ============================================
// Owner Invitation Hooks
// ============================================

/**
 * Send owner invitation (business owner or branch owner)
 */
export function useSendOwnerInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SendOwnerInvitationRequest) => ownerInvitationApi.sendInvitation(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ownerInvitationKeys.business(variables.business_id) });
      queryClient.invalidateQueries({ queryKey: ownerInvitationKeys.stats(variables.business_id) });
      if (variables.branch_id) {
        queryClient.invalidateQueries({ queryKey: ownerInvitationKeys.branch(variables.branch_id) });
      }
    },
  });
}

/**
 * Get pending owner invitations for current user
 */
export function usePendingOwnerInvitations(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ownerInvitationKeys.pending(),
    queryFn: () => ownerInvitationApi.getPendingInvitations(),
    enabled: options?.enabled !== false,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get all owner invitations for business
 */
export function useBusinessOwnerInvitations(
  businessId: number,
  inviteType?: OwnerInviteType,
  status?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: [...ownerInvitationKeys.business(businessId), inviteType, status],
    queryFn: () => ownerInvitationApi.getBusinessInvitations(businessId, inviteType, status),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get all owner invitations for branch
 */
export function useBranchOwnerInvitations(
  branchId: number,
  status?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: [...ownerInvitationKeys.branch(branchId), status],
    queryFn: () => ownerInvitationApi.getBranchInvitations(branchId, status),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get owner invitation statistics
 */
export function useOwnerInvitationStats(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ownerInvitationKeys.stats(businessId),
    queryFn: () => ownerInvitationApi.getInvitationStats(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Accept owner invitation
 */
export function useAcceptOwnerInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: number) => ownerInvitationApi.acceptInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ownerInvitationKeys.pending() });
      queryClient.invalidateQueries({ queryKey: ownerInvitationKeys.all });
    },
  });
}

/**
 * Decline owner invitation
 */
export function useDeclineOwnerInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ invitationId, reason }: { invitationId: number; reason?: string }) =>
      ownerInvitationApi.declineInvitation(invitationId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ownerInvitationKeys.pending() });
    },
  });
}

/**
 * Cancel owner invitation
 */
export function useCancelOwnerInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: number) => ownerInvitationApi.cancelInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ownerInvitationKeys.all });
    },
  });
}

/**
 * Transfer business ownership to a co-owner
 */
export function useTransferBusinessOwnership() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, newOwnerId }: { businessId: number; newOwnerId: number }) =>
      ownerInvitationApi.transferBusinessOwnership(businessId, newOwnerId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.businessOwners(variables.businessId) });
    },
  });
}

/**
 * Transfer branch ownership to a co-owner
 */
export function useTransferBranchOwnership() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ branchId, newOwnerId }: { branchId: number; newOwnerId: number }) =>
      ownerInvitationApi.transferBranchOwnership(branchId, newOwnerId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.branchOwners(variables.branchId) });
    },
  });
}
