'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  reportService,
  type ReportTemplate,
  type ReportHistory,
  type ReportSchedule,
  type GenerateReportRequest,
  type CreateReportScheduleRequest,
  type UpdateReportScheduleRequest,
} from '@mot/api-client';

// ============================================
// Query Keys
// ============================================

export const reportKeys = {
  all: ['reports'] as const,
  templates: (businessId: number) => [...reportKeys.all, 'templates', businessId] as const,
  template: (businessId: number, templateId: number) => [...reportKeys.all, 'template', businessId, templateId] as const,
  history: (businessId: number) => [...reportKeys.all, 'history', businessId] as const,
  historyItem: (businessId: number, historyId: number) => [...reportKeys.all, 'historyItem', businessId, historyId] as const,
  schedules: (businessId: number) => [...reportKeys.all, 'schedules', businessId] as const,
  schedule: (businessId: number, scheduleId: number) => [...reportKeys.all, 'schedule', businessId, scheduleId] as const,
};

// ============================================
// Template Hooks
// ============================================

/**
 * Get all report templates for a business
 */
export function useReportTemplates(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: reportKeys.templates(businessId),
    queryFn: () => reportService.getTemplates(businessId),
    enabled: options?.enabled !== false && !!businessId,
  });
}

/**
 * Get a single report template
 */
export function useReportTemplate(businessId: number, templateId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: reportKeys.template(businessId, templateId),
    queryFn: () => reportService.getTemplate(templateId),
    enabled: options?.enabled !== false && !!businessId && !!templateId,
  });
}

// ============================================
// Report Generation Hooks
// ============================================

/**
 * Generate a report
 */
export function useGenerateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: GenerateReportRequest }) =>
      reportService.generateReport(businessId, data),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: reportKeys.history(businessId) });
    },
  });
}

// ============================================
// History Hooks
// ============================================

/**
 * Get report history for a business
 */
export function useReportHistory(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: reportKeys.history(businessId),
    queryFn: async (): Promise<ReportHistory[]> => {
      const response = await reportService.getReportHistory(businessId);
      return response.items || [];
    },
    enabled: options?.enabled !== false && !!businessId,
  });
}

/**
 * Get a single report history item
 */
export function useReportHistoryItem(businessId: number, historyId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: reportKeys.historyItem(businessId, historyId),
    queryFn: () => reportService.getReport(historyId),
    enabled: options?.enabled !== false && !!businessId && !!historyId,
  });
}

/**
 * Delete a report history item
 */
export function useDeleteReportHistory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, historyId }: { businessId: number; historyId: number }) =>
      reportService.deleteReport(historyId),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: reportKeys.history(businessId) });
    },
  });
}

// ============================================
// Schedule Hooks
// ============================================

/**
 * Get all report schedules for a business
 */
export function useReportSchedules(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: reportKeys.schedules(businessId),
    queryFn: () => reportService.getSchedules(businessId),
    enabled: options?.enabled !== false && !!businessId,
  });
}

/**
 * Create a report schedule
 */
export function useCreateReportSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateReportScheduleRequest }) =>
      reportService.createSchedule(businessId, data),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: reportKeys.schedules(businessId) });
    },
  });
}

/**
 * Update a report schedule
 */
export function useUpdateReportSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      scheduleId,
      data,
    }: {
      businessId: number;
      scheduleId: number;
      data: UpdateReportScheduleRequest;
    }) => reportService.updateSchedule(scheduleId, data),
    onSuccess: (_, { businessId, scheduleId }) => {
      queryClient.invalidateQueries({ queryKey: reportKeys.schedules(businessId) });
      queryClient.invalidateQueries({ queryKey: reportKeys.schedule(businessId, scheduleId) });
    },
  });
}

/**
 * Delete a report schedule
 */
export function useDeleteReportSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, scheduleId }: { businessId: number; scheduleId: number }) =>
      reportService.deleteSchedule(scheduleId),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: reportKeys.schedules(businessId) });
    },
  });
}

