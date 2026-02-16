'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  taxService,
  type TaxGroup,
  type CreateTaxGroupRequest,
  type UpdateTaxGroupRequest,
} from '@mot/api-client';

// ============================================
// Query Keys
// ============================================

export const taxKeys = {
  all: ['tax'] as const,
  groups: (businessId: number) => [...taxKeys.all, 'groups', businessId] as const,
  group: (businessId: number, groupId: number) => [...taxKeys.all, 'group', businessId, groupId] as const,
};

// ============================================
// Tax Group Hooks
// ============================================

/**
 * Get all tax groups for a business
 */
export function useTaxGroups(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: taxKeys.groups(businessId),
    queryFn: () => taxService.getTaxGroups(businessId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000, // 5 minutes - tax groups rarely change
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get a single tax group
 */
export function useTaxGroup(businessId: number, groupId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: taxKeys.group(businessId, groupId),
    queryFn: () => taxService.getTaxGroup(businessId, groupId),
    enabled: options?.enabled !== false && !!businessId && !!groupId,
  });
}

/**
 * Create a new tax group
 */
export function useCreateTaxGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateTaxGroupRequest }) =>
      taxService.createTaxGroup(businessId, data),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: taxKeys.groups(businessId) });
    },
  });
}

/**
 * Update a tax group
 */
export function useUpdateTaxGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      groupId,
      data,
    }: {
      businessId: number;
      groupId: number;
      data: UpdateTaxGroupRequest;
    }) => taxService.updateTaxGroup(businessId, groupId, data),
    onSuccess: (_, { businessId, groupId }) => {
      queryClient.invalidateQueries({ queryKey: taxKeys.groups(businessId) });
      queryClient.invalidateQueries({ queryKey: taxKeys.group(businessId, groupId) });
    },
  });
}

/**
 * Delete a tax group
 */
export function useDeleteTaxGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, groupId }: { businessId: number; groupId: number }) =>
      taxService.deleteTaxGroup(businessId, groupId),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: taxKeys.groups(businessId) });
    },
  });
}

