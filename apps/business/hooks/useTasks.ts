'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { taskService } from '@mot/api-client';
import type {
  Task,
  TaskComment,
  TaskFilters,
  CreateTaskRequest,
  UpdateTaskRequest,
  CreateTaskCommentRequest,
  GetTaskAnalyticsRequest,
} from '@mot/types';

// ============================================
// Query Keys
// ============================================

export const taskKeys = {
  all: ['tasks'] as const,
  list: (businessId: number, branchId?: number) => [...taskKeys.all, 'list', businessId, branchId] as const,
  detail: (businessId: number, taskId: number) => [...taskKeys.all, 'detail', businessId, taskId] as const,
  myTasks: (businessId: number, branchId?: number) => [...taskKeys.all, 'my', businessId, branchId] as const,
  comments: (businessId: number, taskId: number) => [...taskKeys.all, 'comments', businessId, taskId] as const,
  analytics: (businessId: number, startDate: string, endDate: string) => [...taskKeys.all, 'analytics', businessId, startDate, endDate] as const,
};

// ============================================
// Task Hooks
// ============================================

/**
 * Get all tasks for a business/branch
 */
export function useTasks(
  businessId: number,
  branchId?: number,
  filters?: TaskFilters,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: [...taskKeys.list(businessId, branchId), filters],
    queryFn: () => taskService.getTasks(businessId, branchId, filters),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get a single task
 */
export function useTask(businessId: number, taskId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: taskKeys.detail(businessId, taskId),
    queryFn: () => taskService.getTask(businessId, taskId),
    enabled: options?.enabled !== false && !!businessId && !!taskId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get my tasks
 */
export function useMyTasks(businessId: number, branchId?: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: taskKeys.myTasks(businessId, branchId),
    queryFn: () => taskService.getMyTasks(businessId, branchId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Create a new task
 */
export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, data }: { businessId: number; branchId?: number; data: CreateTaskRequest }) =>
      taskService.createTask(businessId, branchId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.list(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.myTasks(variables.businessId, variables.branchId) });
    },
  });
}

/**
 * Update a task
 */
export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, taskId, data }: { businessId: number; taskId: number; data: UpdateTaskRequest }) =>
      taskService.updateTask(businessId, taskId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

/**
 * Delete a task
 */
export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, taskId }: { businessId: number; taskId: number }) =>
      taskService.deleteTask(businessId, taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

/**
 * Start a task
 */
export function useStartTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, taskId }: { businessId: number; taskId: number }) =>
      taskService.startTask(businessId, taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

/**
 * Complete a task
 */
export function useCompleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, taskId }: { businessId: number; taskId: number }) =>
      taskService.completeTask(businessId, taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

/**
 * Cancel a task
 */
export function useCancelTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, taskId }: { businessId: number; taskId: number }) =>
      taskService.cancelTask(businessId, taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

/**
 * Assign a task
 */
export function useAssignTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, taskId, assigneeId }: { businessId: number; taskId: number; assigneeId: number }) =>
      taskService.assignTask(businessId, taskId, assigneeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

/**
 * Get task comments
 */
export function useTaskComments(businessId: number, taskId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: taskKeys.comments(businessId, taskId),
    queryFn: () => taskService.getComments(businessId, taskId),
    enabled: options?.enabled !== false && !!businessId && !!taskId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Add a comment to a task
 */
export function useAddTaskComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, taskId, data }: { businessId: number; taskId: number; data: CreateTaskCommentRequest }) =>
      taskService.addComment(businessId, taskId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.comments(variables.businessId, variables.taskId) });
    },
  });
}

/**
 * Delete a comment
 */
export function useDeleteTaskComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, taskId, commentId }: { businessId: number; taskId: number; commentId: number }) =>
      taskService.deleteComment(businessId, taskId, commentId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.comments(variables.businessId, variables.taskId) });
    },
  });
}

/**
 * Get task analytics
 */
export function useTaskAnalytics(
  params: GetTaskAnalyticsRequest,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: taskKeys.analytics(params.businessId, params.startDate, params.endDate),
    queryFn: () => taskService.getAnalytics(params),
    enabled: options?.enabled !== false && !!params.businessId && !!params.startDate && !!params.endDate,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}
