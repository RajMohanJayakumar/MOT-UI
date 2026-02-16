'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  billingConfigService,
  branchPrinterService,
  type BillingScopeType,
  type BillingConfigTemplate,
  type BillingConfigVersion,
  type BranchPrinter,
  type CreateBillingConfigTemplateRequest,
  type UpdateBillingConfigTemplateRequest,
  type CreateBillingConfigVersionRequest,
  type UpdateBillingConfigVersionRequest,
  type ImportBillingConfigRequest,
  type CreateBranchPrinterRequest,
  type UpdateBranchPrinterRequest,
} from '@mot/api-client';

// ============================================
// Query Keys
// ============================================

export const billingConfigKeys = {
  all: ['billingConfig'] as const,
  templates: (scopeType: BillingScopeType, scopeId: number) =>
    [...billingConfigKeys.all, 'templates', scopeType, scopeId] as const,
  template: (templateId: number) =>
    [...billingConfigKeys.all, 'template', templateId] as const,
  versions: (templateId: number) =>
    [...billingConfigKeys.all, 'versions', templateId] as const,
  version: (versionId: number) =>
    [...billingConfigKeys.all, 'version', versionId] as const,
  resolved: (scopeType: BillingScopeType, scopeId: number, businessId: number) =>
    [...billingConfigKeys.all, 'resolved', scopeType, scopeId, businessId] as const,
};

export const branchPrinterKeys = {
  all: ['branchPrinters'] as const,
  list: (branchId: number) => [...branchPrinterKeys.all, 'list', branchId] as const,
  detail: (printerId: number) => [...branchPrinterKeys.all, 'detail', printerId] as const,
};

// ============================================
// Template Hooks
// ============================================

export function useBillingConfigTemplates(
  scopeType: BillingScopeType,
  scopeId: number,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: billingConfigKeys.templates(scopeType, scopeId),
    queryFn: () => billingConfigService.getTemplatesByScope(scopeType, scopeId),
    enabled: options?.enabled !== false && !!scopeId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useBillingConfigTemplate(templateId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: billingConfigKeys.template(templateId),
    queryFn: () => billingConfigService.getTemplateById(templateId),
    enabled: options?.enabled !== false && !!templateId,
  });
}

export function useCreateBillingConfigTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBillingConfigTemplateRequest) =>
      billingConfigService.createTemplate(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.templates(variables.scope_type, variables.scope_id),
      });
    },
  });
}

export function useUpdateBillingConfigTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ templateId, data }: { templateId: number; data: UpdateBillingConfigTemplateRequest }) =>
      billingConfigService.updateTemplate(templateId, data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.templates(result.scope_type, result.scope_id),
      });
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.template(result.id),
      });
    },
  });
}

export function useDeleteBillingConfigTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ templateId, scopeType, scopeId }: { templateId: number; scopeType: BillingScopeType; scopeId: number }) =>
      billingConfigService.deleteTemplate(templateId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.templates(variables.scopeType, variables.scopeId),
      });
    },
  });
}

export function useSetDefaultBillingConfigTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      templateId,
      scopeType,
      scopeId,
    }: {
      templateId: number;
      scopeType: BillingScopeType;
      scopeId: number;
    }) => billingConfigService.setDefaultTemplate(templateId, scopeType, scopeId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.templates(variables.scopeType, variables.scopeId),
      });
    },
  });
}

// ============================================
// Version Hooks
// ============================================

export function useBillingConfigVersions(templateId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: billingConfigKeys.versions(templateId),
    queryFn: () => billingConfigService.getVersionsByTemplate(templateId),
    enabled: options?.enabled !== false && !!templateId,
  });
}

export function useBillingConfigVersion(versionId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: billingConfigKeys.version(versionId),
    queryFn: () => billingConfigService.getVersionById(versionId),
    enabled: options?.enabled !== false && !!versionId,
  });
}

export function useCreateBillingConfigVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBillingConfigVersionRequest) =>
      billingConfigService.createVersion(data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.versions(result.template_id),
      });
    },
  });
}

export function useUpdateBillingConfigVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ versionId, data }: { versionId: number; data: UpdateBillingConfigVersionRequest }) =>
      billingConfigService.updateVersion(versionId, data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.versions(result.template_id),
      });
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.version(result.id),
      });
    },
  });
}

export function useDeleteBillingConfigVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ versionId, templateId }: { versionId: number; templateId: number }) =>
      billingConfigService.deleteVersion(versionId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.versions(variables.templateId),
      });
    },
  });
}

export function usePublishBillingConfigVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (versionId: number) => billingConfigService.publishVersion(versionId),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.versions(result.template_id),
      });
    },
  });
}

export function useArchiveBillingConfigVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (versionId: number) => billingConfigService.archiveVersion(versionId),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.versions(result.template_id),
      });
    },
  });
}

// ============================================
// Import & Resolution Hooks
// ============================================

export function useImportBillingConfigFromBusiness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ImportBillingConfigRequest) =>
      billingConfigService.importFromBusiness(data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.templates('BRANCH', result.scope_id),
      });
    },
  });
}

export function useResolvedBillingConfig(
  scopeType: BillingScopeType,
  scopeId: number,
  businessId: number,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: billingConfigKeys.resolved(scopeType, scopeId, businessId),
    queryFn: () => billingConfigService.resolveActiveConfig(scopeType, scopeId, businessId),
    enabled: options?.enabled !== false && !!scopeId && !!businessId,
    staleTime: 2 * 60 * 1000,
  });
}

// ============================================
// Branch Printer Hooks
// ============================================

export function useBranchPrinters(branchId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: branchPrinterKeys.list(branchId),
    queryFn: () => branchPrinterService.getPrintersByBranch(branchId),
    enabled: options?.enabled !== false && !!branchId,
  });
}

export function useBranchPrinter(printerId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: branchPrinterKeys.detail(printerId),
    queryFn: () => branchPrinterService.getPrinterById(printerId),
    enabled: options?.enabled !== false && !!printerId,
  });
}

export function useCreateBranchPrinter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBranchPrinterRequest) =>
      branchPrinterService.createPrinter(data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: branchPrinterKeys.list(result.branch_id),
      });
    },
  });
}

export function useUpdateBranchPrinter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ printerId, branchId, data }: { printerId: number; branchId: number; data: UpdateBranchPrinterRequest }) =>
      branchPrinterService.updatePrinter(printerId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: branchPrinterKeys.list(variables.branchId),
      });
      queryClient.invalidateQueries({
        queryKey: branchPrinterKeys.detail(variables.printerId),
      });
    },
  });
}

export function useDeleteBranchPrinter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ printerId, branchId }: { printerId: number; branchId: number }) =>
      branchPrinterService.deletePrinter(printerId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: branchPrinterKeys.list(variables.branchId),
      });
    },
  });
}

// ============================================
// Preview & Placeholders Hooks
// ============================================

export function useTemplatePlaceholders() {
  return useQuery({
    queryKey: [...billingConfigKeys.all, 'placeholders'] as const,
    queryFn: () => billingConfigService.getTemplatePlaceholders(),
    staleTime: 60 * 60 * 1000, // 1 hour - placeholders don't change often
  });
}

export function usePreviewReceipt() {
  return useMutation({
    mutationFn: ({
      versionId,
      templateId,
      channel,
      eventType,
      sampleData,
      templateBody,
    }: {
      versionId: number;
      templateId: string;
      channel: 'SMS' | 'WHATSAPP' | 'EMAIL' | 'PRINT';
      eventType: 'ORDER_CREATED' | 'PAYMENT_RECEIVED' | 'ORDER_COMPLETED';
      sampleData?: Record<string, unknown>;
      templateBody?: string;
    }) =>
      billingConfigService.previewReceipt(versionId, {
        template_id: templateId,
        channel,
        event_type: eventType,
        sample_data: sampleData,
        template_body: templateBody,
      }),
  });
}

export function useSeedDefaultConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      scopeType,
      scopeId,
    }: {
      scopeType: 'BUSINESS' | 'BRANCH';
      scopeId: number;
    }) => billingConfigService.seedDefaultConfig(scopeType, scopeId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: billingConfigKeys.templates(variables.scopeType, variables.scopeId),
      });
    },
  });
}
