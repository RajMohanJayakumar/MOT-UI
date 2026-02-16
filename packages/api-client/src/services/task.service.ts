/**
 * Task Service
 * Handles all task management API calls
 */

import { apiClient } from '../core/http-client';
import type {
  Task,
  TaskComment,
  TaskFilters,
  CreateTaskRequest,
  UpdateTaskRequest,
  CreateTaskCommentRequest,
  GetTaskAnalyticsRequest,
  TaskAnalyticsResponse,
} from '@mot/types';

// ============================================
// Task Service
// ============================================

export const taskService = {
  // ============================================
  // Tasks
  // ============================================

  async getTasks(businessId: number, branchId?: number, filters?: TaskFilters): Promise<Task[]> {
    const params = {
      ...(branchId && { branch_id: branchId }),
      ...filters,
    };
    return apiClient.get<Task[]>(`/biz/${businessId}/tasks`, { params });
  },

  async getTask(businessId: number, taskId: number): Promise<Task> {
    return apiClient.get<Task>(`/tasks/${taskId}`);
  },

  async createTask(businessId: number, branchId: number | undefined, data: CreateTaskRequest): Promise<Task> {
    const payload = {
      ...data,
      ...(branchId && { branch_id: branchId }),
    };
    return apiClient.post<Task>(`/biz/${businessId}/tasks`, payload);
  },

  async updateTask(businessId: number, taskId: number, data: UpdateTaskRequest): Promise<Task> {
    return apiClient.put<Task>(`/tasks/${taskId}`, data);
  },

  async deleteTask(businessId: number, taskId: number): Promise<void> {
    return apiClient.delete(`/tasks/${taskId}`);
  },

  // ============================================
  // Task Status Transitions
  // ============================================

  async startTask(businessId: number, taskId: number): Promise<Task> {
    return apiClient.post<Task>(`/tasks/${taskId}/start`);
  },

  async completeTask(businessId: number, taskId: number): Promise<Task> {
    return apiClient.post<Task>(`/tasks/${taskId}/complete`);
  },

  async cancelTask(businessId: number, taskId: number): Promise<Task> {
    return apiClient.post<Task>(`/tasks/${taskId}/cancel`);
  },

  async reopenTask(businessId: number, taskId: number): Promise<Task> {
    return apiClient.post<Task>(`/tasks/${taskId}/reopen`);
  },

  // ============================================
  // Task Assignment
  // ============================================

  async assignTask(businessId: number, taskId: number, assigneeId: number): Promise<Task> {
    return apiClient.post<Task>(`/tasks/${taskId}/assign`, { assignee_id: assigneeId });
  },

  async unassignTask(businessId: number, taskId: number): Promise<Task> {
    return apiClient.post<Task>(`/tasks/${taskId}/unassign`);
  },

  // ============================================
  // My Tasks (for current user)
  // ============================================

  async getMyTasks(businessId: number, branchId?: number, filters?: TaskFilters): Promise<Task[]> {
    const params = {
      ...(branchId && { branch_id: branchId }),
      ...filters,
    };
    return apiClient.get<Task[]>(`/tasks/my`, { params });
  },

  async getAssignedToMe(businessId: number, branchId?: number): Promise<Task[]> {
    return this.getMyTasks(businessId, branchId, { status: undefined });
  },

  async getCreatedByMe(businessId: number, branchId?: number): Promise<Task[]> {
    const params = {
      ...(branchId && { branch_id: branchId }),
      created_by_me: true,
    };
    return apiClient.get<Task[]>(`/biz/${businessId}/tasks`, { params });
  },

  // ============================================
  // Task Comments
  // ============================================

  async getComments(businessId: number, taskId: number): Promise<TaskComment[]> {
    return apiClient.get<TaskComment[]>(`/tasks/${taskId}/comments`);
  },

  async addComment(businessId: number, taskId: number, data: CreateTaskCommentRequest): Promise<TaskComment> {
    return apiClient.post<TaskComment>(`/tasks/${taskId}/comments`, data);
  },

  async deleteComment(businessId: number, taskId: number, commentId: number): Promise<void> {
    return apiClient.delete(`/tasks/${taskId}/comments/${commentId}`);
  },

  // ============================================
  // Analytics
  // ============================================

  async getAnalytics(params: GetTaskAnalyticsRequest): Promise<TaskAnalyticsResponse> {
    return apiClient.get<TaskAnalyticsResponse>(`/biz/${params.businessId}/analytics/tasks`, {
      params: {
        branch_id: params.branchId,
        staff_id: params.staffId,
        start_date: params.startDate,
        end_date: params.endDate,
      },
    });
  },
};

export default taskService;

