'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, enhancedBusinessService, communityService, joinRequestService, type Business, type Branch, type Community, type JoinRequest, type CreateJoinRequestData, type ReviewJoinRequestData, type JoinRequestStatus, type CreateBranchRequest } from '@mot/api-client';

// ============================================
// Query Keys
// ============================================

export const businessKeys = {
  all: ['business'] as const,
  profile: (businessId: number) => [...businessKeys.all, 'profile', businessId] as const,
  branches: (businessId: number) => [...businessKeys.all, 'branches', businessId] as const,
  branch: (branchId: number) => [...businessKeys.all, 'branch', branchId] as const,
  stats: (businessId: number) => [...businessKeys.all, 'stats', businessId] as const,
  hours: (businessId: number) => [...businessKeys.all, 'hours', businessId] as const,
};

export const communityKeys = {
  all: ['communities'] as const,
  list: () => [...communityKeys.all, 'list'] as const,
  mine: () => [...communityKeys.all, 'mine'] as const,
  detail: (id: number) => [...communityKeys.all, 'detail', id] as const,
  branches: (id: number) => [...communityKeys.all, 'branches', id] as const,
};

// ============================================
// Business Profile Hooks
// ============================================

/**
 * Get business profile
 */
export function useBusinessProfile(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: businessKeys.profile(businessId),
    queryFn: () => enhancedBusinessService.getBusinessById(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Update business profile
 */
export function useUpdateBusinessProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: Partial<Business> }) =>
      enhancedBusinessService.updateBusiness(businessId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: businessKeys.profile(variables.businessId) });
      queryClient.invalidateQueries({ queryKey: businessKeys.all });
    },
  });
}

// ============================================
// Branch Management Hooks
// ============================================

/**
 * Get all branches for a business
 */
export function useBusinessBranches(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: businessKeys.branches(businessId),
    queryFn: () => enhancedBusinessService.getBranches(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get single branch
 */
export function useBranch(businessId: number, branchId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: businessKeys.branch(branchId),
    queryFn: () => enhancedBusinessService.getBranchById(businessId, branchId),
    enabled: options?.enabled !== false && !!branchId && !!businessId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Create branch
 */
export function useCreateBranch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateBranchRequest) =>
      enhancedBusinessService.createBranch(data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: businessKeys.branches(data.business_id) });
      }
    },
  });
}

/**
 * Update branch
 */
export function useUpdateBranch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, data }: { businessId: number; branchId: number; data: Partial<Branch> }) =>
      enhancedBusinessService.updateBranch(businessId, branchId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: businessKeys.branch(data.id) });
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: businessKeys.branches(data.business_id) });
      }
    },
  });
}

/**
 * Delete branch
 */
export function useDeleteBranch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId }: { businessId: number; branchId: number }) =>
      enhancedBusinessService.deleteBranch(businessId, branchId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: businessKeys.branch(variables.branchId) });
      queryClient.invalidateQueries({ queryKey: businessKeys.branches(variables.businessId) });
    },
  });
}

// ============================================
// Business Stats Hooks
// ============================================

/**
 * Get business statistics
 */
export function useBusinessStats(businessId: number, branchId?: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...businessKeys.stats(businessId), branchId],
    queryFn: () => enhancedBusinessService.getBusinessStats(businessId, branchId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get business hours
 */
export function useBusinessHours(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: businessKeys.hours(businessId),
    queryFn: () => enhancedBusinessService.getBusinessHours(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

// ============================================
// Community Hooks
// ============================================

/**
 * Get all communities (for dropdown selection)
 */
export function useCommunities(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: communityKeys.list(),
    queryFn: async () => {
      const result = await communityService.list({ status: 'approved' });
      return result.data;
    },
    enabled: options?.enabled !== false,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get communities owned by current user
 */
export function useMyCommunities(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: communityKeys.mine(),
    queryFn: () => communityService.getMyCommunities(),
    enabled: options?.enabled !== false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get community by ID
 */
export function useCommunity(communityId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: communityKeys.detail(communityId),
    queryFn: () => communityService.getById(communityId),
    enabled: options?.enabled !== false && !!communityId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get branches in a community
 */
export function useCommunityBranches(communityId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: communityKeys.branches(communityId),
    queryFn: () => communityService.getBranches(communityId),
    enabled: options?.enabled !== false && !!communityId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// ============================================
// Join Request Hooks
// ============================================

export const joinRequestKeys = {
  all: ['joinRequests'] as const,
  byCommunity: (communityId: number, status?: JoinRequestStatus) => [...joinRequestKeys.all, 'community', communityId, status] as const,
  byBusiness: (businessId: number) => [...joinRequestKeys.all, 'business', businessId] as const,
};

/**
 * Get join requests for a community (community owner only)
 */
export function useCommunityJoinRequests(communityId: number, status?: JoinRequestStatus, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: joinRequestKeys.byCommunity(communityId, status),
    queryFn: () => joinRequestService.getByCommunity(communityId, status),
    enabled: options?.enabled !== false && !!communityId,
    staleTime: 1 * 60 * 1000, // 1 minute
  });
}

/**
 * Get join requests for current user's business
 */
export function useMyJoinRequests(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: joinRequestKeys.byBusiness(businessId),
    queryFn: () => joinRequestService.getMyRequests(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 1 * 60 * 1000, // 1 minute
  });
}

/**
 * Create a join request
 */
export function useCreateJoinRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ communityId, data }: { communityId: number; data: CreateJoinRequestData }) =>
      joinRequestService.create(communityId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: joinRequestKeys.byBusiness(variables.data.business_id) });
    },
  });
}

/**
 * Review (approve/reject) a join request
 */
export function useReviewJoinRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ communityId, requestId, data }: { communityId: number; requestId: number; data: ReviewJoinRequestData }) =>
      joinRequestService.review(communityId, requestId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: joinRequestKeys.byCommunity(variables.communityId) });
      queryClient.invalidateQueries({ queryKey: communityKeys.branches(variables.communityId) });
    },
  });
}

// ============================================
// Branch Activation Keys
// ============================================

export const branchActivationKeys = {
  all: ['branch-activation'] as const,
  branchItems: (branchId: number) => [...branchActivationKeys.all, 'branch-items', branchId] as const,
  branchServices: (branchId: number) => [...branchActivationKeys.all, 'branch-services', branchId] as const,
  itemBranches: (itemId: number) => [...branchActivationKeys.all, 'item-branches', itemId] as const,
  serviceBranches: (serviceId: number) => [...branchActivationKeys.all, 'service-branches', serviceId] as const,
};

// ============================================
// Branch Activation Types
// ============================================

export interface BranchItemActivation {
  id: number;
  item_id: number;
  branch_id: number;
  is_active: boolean;
  price_override?: number | null;
  duration_override?: number | null;
  visibility_override?: 'visible' | 'hidden' | null;
  activated_by?: number;
  activated_at?: string;
  deactivated_by?: number;
  deactivated_at?: string;
  item?: {
    id: number;
    name: string;
    base_price: number;
    duration?: number;
    image_url?: string;
  };
  branch?: {
    id: number;
    branch_name: string;
  };
}

export interface BranchServiceActivation {
  id: number;
  service_id: number;
  branch_id: number;
  is_active: boolean;
  price_override?: number | null;
  duration_override?: number | null;
  visibility_override?: 'visible' | 'hidden' | null;
  activated_by?: number;
  activated_at?: string;
  deactivated_by?: number;
  deactivated_at?: string;
  service?: {
    id: number;
    name: string;
    price: number;
    duration?: number;
    image_url?: string;
  };
  branch?: {
    id: number;
    branch_name: string;
  };
}

export interface UpdateActivationRequest {
  itemId?: number;
  serviceId?: number;
  branchId: number;
  priceOverride?: number | null;
  durationOverride?: number | null;
  visibilityOverride?: 'visible' | 'hidden' | null;
}

// ============================================
// Branch Activation Hooks
// ============================================

/**
 * Get active items for a branch
 */
export function useBranchActiveItems(branchId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: branchActivationKeys.branchItems(branchId),
    queryFn: async () => {
      const response = await apiClient.get<BranchItemActivation[]>(`/branch-activation/branch/${branchId}/items`);
      return response || [];
    },
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Get active services for a branch
 */
export function useBranchActiveServices(branchId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: branchActivationKeys.branchServices(branchId),
    queryFn: async () => {
      const response = await apiClient.get<BranchServiceActivation[]>(`/branch-activation/branch/${branchId}/services`);
      return response || [];
    },
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Activate an item for a branch with optional overrides
 */
export function useActivateBranchItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      itemId,
      branchId,
      priceOverride,
      durationOverride,
      visibilityOverride
    }: {
      itemId: number;
      branchId: number;
      priceOverride?: number | null;
      durationOverride?: number | null;
      visibilityOverride?: 'visible' | 'hidden' | null;
    }) => {
      const response = await apiClient.post('/branch-activation/item/activate', {
        item_id: itemId,
        branch_id: branchId,
        price_override: priceOverride,
        duration_override: durationOverride,
        visibility_override: visibilityOverride,
      });
      return response;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.branchItems(variables.branchId) });
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.itemBranches(variables.itemId) });
    },
  });
}

/**
 * Deactivate an item for a branch
 */
export function useDeactivateBranchItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ itemId, branchId }: { itemId: number; branchId: number }) => {
      const response = await apiClient.post('/branch-activation/item/deactivate', {
        item_id: itemId,
        branch_id: branchId,
      });
      return response;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.branchItems(variables.branchId) });
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.itemBranches(variables.itemId) });
    },
  });
}

/**
 * Update an item activation's overrides
 */
export function useUpdateBranchItemActivation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      itemId,
      branchId,
      priceOverride,
      durationOverride,
      visibilityOverride
    }: {
      itemId: number;
      branchId: number;
      priceOverride?: number | null;
      durationOverride?: number | null;
      visibilityOverride?: 'visible' | 'hidden' | null;
    }) => {
      const response = await apiClient.put('/branch-activation/item/update', {
        item_id: itemId,
        branch_id: branchId,
        price_override: priceOverride,
        duration_override: durationOverride,
        visibility_override: visibilityOverride,
      });
      return response;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.branchItems(variables.branchId) });
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.itemBranches(variables.itemId) });
    },
  });
}

/**
 * Activate a service for a branch with optional overrides
 */
export function useActivateBranchService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      serviceId,
      branchId,
      priceOverride,
      durationOverride,
      visibilityOverride
    }: {
      serviceId: number;
      branchId: number;
      priceOverride?: number | null;
      durationOverride?: number | null;
      visibilityOverride?: 'visible' | 'hidden' | null;
    }) => {
      const response = await apiClient.post('/branch-activation/service/activate', {
        service_id: serviceId,
        branch_id: branchId,
        price_override: priceOverride,
        duration_override: durationOverride,
        visibility_override: visibilityOverride,
      });
      return response;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.branchServices(variables.branchId) });
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.serviceBranches(variables.serviceId) });
    },
  });
}

/**
 * Deactivate a service for a branch
 */
export function useDeactivateBranchService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ serviceId, branchId }: { serviceId: number; branchId: number }) => {
      const response = await apiClient.post('/branch-activation/service/deactivate', {
        service_id: serviceId,
        branch_id: branchId,
      });
      return response;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.branchServices(variables.branchId) });
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.serviceBranches(variables.serviceId) });
    },
  });
}

/**
 * Update a service activation's overrides
 */
export function useUpdateBranchServiceActivation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      serviceId,
      branchId,
      priceOverride,
      durationOverride,
      visibilityOverride
    }: {
      serviceId: number;
      branchId: number;
      priceOverride?: number | null;
      durationOverride?: number | null;
      visibilityOverride?: 'visible' | 'hidden' | null;
    }) => {
      const response = await apiClient.put('/branch-activation/service/update', {
        service_id: serviceId,
        branch_id: branchId,
        price_override: priceOverride,
        duration_override: durationOverride,
        visibility_override: visibilityOverride,
      });
      return response;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.branchServices(variables.branchId) });
      queryClient.invalidateQueries({ queryKey: branchActivationKeys.serviceBranches(variables.serviceId) });
    },
  });
}

// ============================================
// Customer Search Types and Hooks
// ============================================

export interface CustomerSearchResult {
  id: number;
  name: string;
  email?: string;
  phone_number?: string;
  total_spend?: number;
  total_visits?: number;
  last_visit?: string;
}

export const customerKeys = {
  all: ['customers'] as const,
  search: (businessId: number, query: string) => [...customerKeys.all, 'search', businessId, query] as const,
};

/**
 * Search customers by name, phone, or email
 * Uses the CRM endpoint GET /customers?search=<query>
 */
export function useCustomerSearch(businessId: number, query: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: customerKeys.search(businessId, query),
    queryFn: async () => {
      if (!query || query.length < 2) return [];
      const response = await apiClient.get<CustomerSearchResult[]>('/customers', {
        params: { search: query, limit: 10 },
      });
      return response || [];
    },
    enabled: options?.enabled !== false && !!businessId && query.length >= 2,
    staleTime: 30 * 1000, // 30 seconds
  });
}
