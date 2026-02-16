'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  processStageApi,
  customerTrackingApi,
  type ProcessStage,
  type ProcessStageTemplate,
  type ProcessEntityType,
  type CreateTemplateRequest,
  type UpdateTemplateRequest,
  type CreateStageRequest,
  type UpdateStageRequest,
  type BranchEntityType,
  type AssignTemplateRequest,
  type AutomationRule,
  type CreateAutomationRuleRequest,
  type UpdateAutomationRuleRequest,
  type CustomerActivity,
  type CreateCustomerActivityRequest,
  type CustomerActivityListParams,
  type ActivityType,
  type ActivityStatus,
  type BranchTemplatesResponse,
} from '@mot/api-client';

// ============================================
// Query Keys
// ============================================

export const processStageKeys = {
  all: ['processStages'] as const,
  templates: (businessId: number) => [...processStageKeys.all, 'templates', businessId] as const,
  templatesByType: (businessId: number, type: ProcessEntityType) =>
    [...processStageKeys.all, 'templates', businessId, type] as const,
  template: (businessId: number, templateId: number) =>
    [...processStageKeys.all, 'template', businessId, templateId] as const,
  stagesByType: (businessId: number, type: ProcessEntityType) =>
    [...processStageKeys.all, 'stages', businessId, type] as const,
  // Business-level templates only
  businessLevelTemplates: (businessId: number) =>
    [...processStageKeys.all, 'businessLevelTemplates', businessId] as const,
  businessLevelTemplatesByType: (businessId: number, type: ProcessEntityType) =>
    [...processStageKeys.all, 'businessLevelTemplates', businessId, type] as const,
  // Branch template keys (own + inherited)
  branchTemplatesAll: (businessId: number, branchId: number) =>
    [...processStageKeys.all, 'branchTemplatesAll', businessId, branchId] as const,
  branchTemplatesAllByType: (businessId: number, branchId: number, type: ProcessEntityType) =>
    [...processStageKeys.all, 'branchTemplatesAll', businessId, branchId, type] as const,
  // Branch template assignment keys (legacy)
  branchTemplates: (businessId: number, branchId: number) =>
    [...processStageKeys.all, 'branchTemplates', businessId, branchId] as const,
  branchTemplatesByType: (businessId: number, branchId: number, type: BranchEntityType) =>
    [...processStageKeys.all, 'branchTemplates', businessId, branchId, type] as const,
  availableTemplates: (businessId: number, branchId: number) =>
    [...processStageKeys.all, 'availableTemplates', businessId, branchId] as const,
  availableTemplatesByType: (businessId: number, branchId: number, type: BranchEntityType) =>
    [...processStageKeys.all, 'availableTemplates', businessId, branchId, type] as const,
  // Automation rules keys
  automationRules: (businessId: number) =>
    [...processStageKeys.all, 'automationRules', businessId] as const,
  automationRule: (businessId: number, ruleId: number) =>
    [...processStageKeys.all, 'automationRule', businessId, ruleId] as const,
  ruleExecutions: (businessId: number, ruleId: number) =>
    [...processStageKeys.all, 'ruleExecutions', businessId, ruleId] as const,
  // Customer activity keys
  customerActivities: (businessId: number) =>
    [...processStageKeys.all, 'customerActivities', businessId] as const,
  customerActivity: (businessId: number, activityId: number) =>
    [...processStageKeys.all, 'customerActivity', businessId, activityId] as const,
  customerVisibleStages: (businessId: number, templateId: number) =>
    [...processStageKeys.all, 'customerVisibleStages', businessId, templateId] as const,
  // Public tracking
  activityTracking: (trackingToken: string) =>
    [...processStageKeys.all, 'tracking', trackingToken] as const,
};

// ============================================
// Template Hooks
// ============================================

/**
 * Get all templates for a business
 */
export function useProcessTemplates(
  businessId: number,
  entityType?: ProcessEntityType,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: entityType
      ? processStageKeys.templatesByType(businessId, entityType)
      : processStageKeys.templates(businessId),
    queryFn: () => processStageApi.getTemplates(businessId, entityType),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Get process stages by type (service or order)
 */
export function useProcessStagesByType(
  businessId: number,
  type: ProcessEntityType,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: processStageKeys.stagesByType(businessId, type),
    queryFn: () => processStageApi.getProcessStagesByType(businessId, type),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

// ============================================
// Template Mutation Hooks
// ============================================

/**
 * Create template
 */
export function useCreateTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateTemplateRequest }) =>
      processStageApi.createTemplate(businessId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.templates(variables.businessId) });
      queryClient.invalidateQueries({
        queryKey: processStageKeys.templatesByType(variables.businessId, variables.data.entity_type),
      });
    },
  });
}

/**
 * Update template
 */
export function useUpdateTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      templateId,
      data,
    }: {
      businessId: number;
      templateId: number;
      data: UpdateTemplateRequest;
    }) => processStageApi.updateTemplate(businessId, templateId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.templates(variables.businessId) });
      queryClient.invalidateQueries({ queryKey: processStageKeys.template(variables.businessId, variables.templateId) });
    },
  });
}

/**
 * Delete template
 */
export function useDeleteTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, templateId }: { businessId: number; templateId: number }) =>
      processStageApi.deleteTemplate(businessId, templateId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.templates(variables.businessId) });
    },
  });
}

// ============================================
// Stage Mutation Hooks
// ============================================

/**
 * Create stage
 */
export function useCreateProcessStage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateStageRequest }) =>
      processStageApi.createStage(data),
    onSuccess: (_, variables) => {
      // Invalidate all process stage queries for this business
      queryClient.invalidateQueries({ queryKey: processStageKeys.all });
    },
  });
}

/**
 * Update stage
 */
export function useUpdateProcessStage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, stageId, data }: { businessId: number; stageId: number; data: UpdateStageRequest }) =>
      processStageApi.updateStage(stageId, data),
    onSuccess: (_, variables) => {
      // Invalidate all process stage queries for this business
      queryClient.invalidateQueries({ queryKey: processStageKeys.all });
    },
  });
}

/**
 * Delete stage
 */
export function useDeleteProcessStage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, stageId }: { businessId: number; stageId: number }) =>
      processStageApi.deleteStage(stageId),
    onSuccess: (_, variables) => {
      // Invalidate all process stage queries for this business
      queryClient.invalidateQueries({ queryKey: processStageKeys.all });
    },
  });
}

// Deprecated - kept for backward compatibility
export function useReorderProcessStages() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      type,
      stageIds,
    }: {
      businessId: number;
      type: ProcessEntityType;
      stageIds: number[];
    }) => {
      // Not implemented in backend yet
      return Promise.resolve();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.templates(variables.businessId) });
    },
  });
}

// ============================================
// BRANCH TEMPLATE ASSIGNMENT HOOKS
// ============================================

/**
 * Get available templates for a branch (not yet assigned)
 */
export function useAvailableTemplatesForBranch(
  businessId: number,
  branchId: number,
  entityType?: BranchEntityType,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: entityType
      ? processStageKeys.availableTemplatesByType(businessId, branchId, entityType)
      : processStageKeys.availableTemplates(businessId, branchId),
    queryFn: () => processStageApi.getAvailableTemplatesForBranch(businessId, branchId, entityType),
    enabled: options?.enabled !== false && !!businessId && !!branchId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get assigned templates for a branch
 */
export function useBranchTemplateAssignments(
  businessId: number,
  branchId: number,
  entityType?: BranchEntityType,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: entityType
      ? processStageKeys.branchTemplatesByType(businessId, branchId, entityType)
      : processStageKeys.branchTemplates(businessId, branchId),
    queryFn: () => processStageApi.getBranchTemplateAssignments(businessId, branchId, entityType),
    enabled: options?.enabled !== false && !!businessId && !!branchId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Assign a template to a branch
 */
export function useAssignTemplateToBranch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      branchId,
      data,
    }: {
      businessId: number;
      branchId: number;
      data: AssignTemplateRequest;
    }) => processStageApi.assignTemplateToBranch(businessId, branchId, data),
    onSuccess: (_, variables) => {
      // Invalidate both available and assigned templates
      queryClient.invalidateQueries({
        queryKey: processStageKeys.availableTemplates(variables.businessId, variables.branchId),
      });
      queryClient.invalidateQueries({
        queryKey: processStageKeys.branchTemplates(variables.businessId, variables.branchId),
      });
    },
  });
}

/**
 * Unassign a template from a branch
 */
export function useUnassignTemplateFromBranch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      branchId,
      templateId,
    }: {
      businessId: number;
      branchId: number;
      templateId: number;
    }) => processStageApi.unassignTemplateFromBranch(businessId, branchId, templateId),
    onSuccess: (_, variables) => {
      // Invalidate both available and assigned templates
      queryClient.invalidateQueries({
        queryKey: processStageKeys.availableTemplates(variables.businessId, variables.branchId),
      });
      queryClient.invalidateQueries({
        queryKey: processStageKeys.branchTemplates(variables.businessId, variables.branchId),
      });
    },
  });
}

// ============================================
// BRANCH TEMPLATE HOOKS (NEW - OWN + INHERITED)
// ============================================

/**
 * Get all templates for a branch (both branch-owned and inherited from business)
 */
export function useBranchTemplates(
  businessId: number,
  branchId: number,
  entityType?: ProcessEntityType,
  options?: { enabled?: boolean }
) {
  return useQuery<BranchTemplatesResponse>({
    queryKey: entityType
      ? processStageKeys.branchTemplatesAllByType(businessId, branchId, entityType)
      : processStageKeys.branchTemplatesAll(businessId, branchId),
    queryFn: () => processStageApi.getBranchTemplates(businessId, branchId, entityType),
    enabled: options?.enabled !== false && !!businessId && !!branchId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get business-level templates only (not branch-specific)
 */
export function useBusinessLevelTemplates(
  businessId: number,
  entityType?: ProcessEntityType,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: entityType
      ? processStageKeys.businessLevelTemplatesByType(businessId, entityType)
      : processStageKeys.businessLevelTemplates(businessId),
    queryFn: () => processStageApi.getBusinessLevelTemplates(businessId, entityType),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

// ============================================
// AUTOMATION RULES HOOKS
// ============================================

/**
 * Get all automation rules for a business
 */
export function useAutomationRules(
  businessId: number,
  params?: { entity_type?: string; is_active?: boolean; page?: number; page_size?: number },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: processStageKeys.automationRules(businessId),
    queryFn: () => processStageApi.getAutomationRules(businessId, params),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get automation rule by ID
 */
export function useAutomationRule(businessId: number, ruleId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: processStageKeys.automationRule(businessId, ruleId),
    queryFn: () => processStageApi.getAutomationRule(businessId, ruleId),
    enabled: options?.enabled !== false && !!businessId && !!ruleId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Create automation rule
 */
export function useCreateAutomationRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateAutomationRuleRequest }) =>
      processStageApi.createAutomationRule(businessId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.automationRules(variables.businessId) });
    },
  });
}

/**
 * Update automation rule
 */
export function useUpdateAutomationRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      ruleId,
      data,
    }: {
      businessId: number;
      ruleId: number;
      data: UpdateAutomationRuleRequest;
    }) => processStageApi.updateAutomationRule(businessId, ruleId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.automationRules(variables.businessId) });
      queryClient.invalidateQueries({ queryKey: processStageKeys.automationRule(variables.businessId, variables.ruleId) });
    },
  });
}

/**
 * Delete automation rule
 */
export function useDeleteAutomationRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, ruleId }: { businessId: number; ruleId: number }) =>
      processStageApi.deleteAutomationRule(businessId, ruleId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.automationRules(variables.businessId) });
    },
  });
}

/**
 * Get rule execution history
 */
export function useRuleExecutions(
  businessId: number,
  ruleId: number,
  params?: { page?: number; page_size?: number },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: processStageKeys.ruleExecutions(businessId, ruleId),
    queryFn: () => processStageApi.getRuleExecutions(businessId, ruleId, params),
    enabled: options?.enabled !== false && !!businessId && !!ruleId,
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

// ============================================
// CUSTOMER ACTIVITY HOOKS
// ============================================

/**
 * Get customer activities for a business
 */
export function useCustomerActivities(
  businessId: number,
  params?: CustomerActivityListParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: processStageKeys.customerActivities(businessId),
    queryFn: () => processStageApi.getCustomerActivities(businessId, params),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 30 * 1000, // 30 seconds - more frequent updates for activities
    gcTime: 5 * 60 * 1000,
    refetchInterval: 30 * 1000, // Auto-refresh every 30 seconds
  });
}

/**
 * Get customer-visible stages for a template
 */
export function useCustomerVisibleStages(businessId: number, templateId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: processStageKeys.customerVisibleStages(businessId, templateId),
    queryFn: () => processStageApi.getCustomerVisibleStages(businessId, templateId),
    enabled: options?.enabled !== false && !!businessId && !!templateId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Create customer activity
 */
export function useCreateCustomerActivity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateCustomerActivityRequest }) =>
      processStageApi.createCustomerActivity(businessId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.customerActivities(variables.businessId) });
    },
  });
}

/**
 * Update activity stage
 */
export function useUpdateActivityStage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      activityId,
      stageId,
    }: {
      businessId: number;
      activityId: number;
      stageId: number;
    }) => processStageApi.updateActivityStage(businessId, activityId, stageId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.customerActivities(variables.businessId) });
    },
  });
}

/**
 * Complete activity
 */
export function useCompleteActivity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, activityId }: { businessId: number; activityId: number }) =>
      processStageApi.completeActivity(businessId, activityId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.customerActivities(variables.businessId) });
    },
  });
}

/**
 * Cancel activity
 */
export function useCancelActivity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      activityId,
      reason,
    }: {
      businessId: number;
      activityId: number;
      reason?: string;
    }) => processStageApi.cancelActivity(businessId, activityId, reason),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: processStageKeys.customerActivities(variables.businessId) });
    },
  });
}

// ============================================
// PUBLIC TRACKING HOOKS
// ============================================

/**
 * Track activity by token (public endpoint for customers)
 */
export function useActivityTracking(trackingToken: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: processStageKeys.activityTracking(trackingToken),
    queryFn: () => customerTrackingApi.trackActivity(trackingToken),
    enabled: options?.enabled !== false && !!trackingToken,
    staleTime: 10 * 1000, // 10 seconds
    gcTime: 5 * 60 * 1000,
    refetchInterval: 10 * 1000, // Auto-refresh every 10 seconds for realtime tracking
  });
}

