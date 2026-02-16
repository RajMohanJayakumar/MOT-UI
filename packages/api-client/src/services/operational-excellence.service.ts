// ============================================================================
// Operational Excellence Service
// Comprehensive API service for all 23 phases
// ============================================================================

import { apiClient } from '../core/http-client';
import type {
  // Phase 1
  OperationWindow,
  CreateOperationWindowRequest,
  // Phase 2
  SlotRefillConfig,
  SlotRefillHistory,
  // Phase 3
  LoadBalancingRule,
  CapacitySnapshot,
  // Phase 4
  OperationTemplate,
  TemplateApplication,
  // Phase 5
  SmartNotification,
  NotificationPreference,
  // Phase 6
  FeedbackSubmission,
  RatingBreakdown,
} from '@/types/operational-excellence';

import type {
  // Common types
  PaginatedRequest,
  PaginatedResponse,
  ApiResponse,
} from '@/types/operational-excellence-part3';

// ============================================================================
// Phase 1: Smart Time Windows
// ============================================================================
export const operationWindowsService = {
  getAll: async (businessId: number, params?: PaginatedRequest) => {
    return apiClient.get<PaginatedResponse<OperationWindow>>(
      `/api/v1/operation-windows`,
      { params: { business_id: businessId, ...params } }
    );
  },

  getById: async (id: number) => {
    return apiClient.get<ApiResponse<OperationWindow>>(`/api/v1/operation-windows/${id}`);
  },

  create: async (data: CreateOperationWindowRequest) => {
    return apiClient.post<ApiResponse<OperationWindow>>('/api/v1/operation-windows', data);
  },

  update: async (id: number, data: Partial<CreateOperationWindowRequest>) => {
    return apiClient.put<ApiResponse<OperationWindow>>(`/api/v1/operation-windows/${id}`, data);
  },

  delete: async (id: number) => {
    return apiClient.delete<ApiResponse<void>>(`/api/v1/operation-windows/${id}`);
  },

  toggle: async (id: number, isActive: boolean) => {
    return apiClient.patch<ApiResponse<OperationWindow>>(
      `/api/v1/operation-windows/${id}/toggle`,
      { is_active: isActive }
    );
  },
};

// ============================================================================
// Phase 2: Smart Slot Auto-Refill
// ============================================================================
export const slotRefillService = {
  getConfigs: async (businessId: number, params?: PaginatedRequest) => {
    return apiClient.get<PaginatedResponse<SlotRefillConfig>>(
      `/api/v1/slot-refill/configs`,
      { params: { business_id: businessId, ...params } }
    );
  },

  getConfig: async (id: number) => {
    return apiClient.get<ApiResponse<SlotRefillConfig>>(`/api/v1/slot-refill/configs/${id}`);
  },

  createConfig: async (data: Partial<SlotRefillConfig>) => {
    return apiClient.post<ApiResponse<SlotRefillConfig>>('/api/v1/slot-refill/configs', data);
  },

  updateConfig: async (id: number, data: Partial<SlotRefillConfig>) => {
    return apiClient.put<ApiResponse<SlotRefillConfig>>(`/api/v1/slot-refill/configs/${id}`, data);
  },

  deleteConfig: async (id: number) => {
    return apiClient.delete<ApiResponse<void>>(`/api/v1/slot-refill/configs/${id}`);
  },

  getHistory: async (configId: number, params?: PaginatedRequest) => {
    return apiClient.get<PaginatedResponse<SlotRefillHistory>>(
      `/api/v1/slot-refill/history`,
      { params: { config_id: configId, ...params } }
    );
  },

  triggerManualRefill: async (configId: number) => {
    return apiClient.post<ApiResponse<SlotRefillHistory>>(
      `/api/v1/slot-refill/configs/${configId}/refill`,
      {}
    );
  },
};

// ============================================================================
// Phase 3: Predictive Load Balancing
// ============================================================================
export const loadBalancingService = {
  getRules: async (businessId: number, params?: PaginatedRequest) => {
    return apiClient.get<PaginatedResponse<LoadBalancingRule>>(
      `/api/v1/load-balancing/rules`,
      { params: { business_id: businessId, ...params } }
    );
  },

  getRule: async (id: number) => {
    return apiClient.get<ApiResponse<LoadBalancingRule>>(`/api/v1/load-balancing/rules/${id}`);
  },

  createRule: async (data: Partial<LoadBalancingRule>) => {
    return apiClient.post<ApiResponse<LoadBalancingRule>>('/api/v1/load-balancing/rules', data);
  },

  updateRule: async (id: number, data: Partial<LoadBalancingRule>) => {
    return apiClient.put<ApiResponse<LoadBalancingRule>>(`/api/v1/load-balancing/rules/${id}`, data);
  },

  deleteRule: async (id: number) => {
    return apiClient.delete<ApiResponse<void>>(`/api/v1/load-balancing/rules/${id}`);
  },

  getCapacitySnapshots: async (branchId: number, params?: { start_date?: string; end_date?: string }) => {
    return apiClient.get<PaginatedResponse<CapacitySnapshot>>(
      `/api/v1/load-balancing/capacity`,
      { params: { branch_id: branchId, ...params } }
    );
  },

  getCurrentCapacity: async (branchId: number) => {
    return apiClient.get<ApiResponse<CapacitySnapshot>>(
      `/api/v1/load-balancing/capacity/${branchId}/current`
    );
  },
};

// ============================================================================
// Phase 4: Duplicate Setup Templates
// ============================================================================
export const templatesService = {
  getTemplates: async (params?: PaginatedRequest & { template_type?: string; category?: string; is_public?: boolean }) => {
    return apiClient.get<PaginatedResponse<OperationTemplate>>(
      `/api/v1/templates`,
      { params }
    );
  },

  getTemplate: async (id: number) => {
    return apiClient.get<ApiResponse<OperationTemplate>>(`/api/v1/templates/${id}`);
  },

  createTemplate: async (data: Partial<OperationTemplate>) => {
    return apiClient.post<ApiResponse<OperationTemplate>>('/api/v1/templates', data);
  },

  updateTemplate: async (id: number, data: Partial<OperationTemplate>) => {
    return apiClient.put<ApiResponse<OperationTemplate>>(`/api/v1/templates/${id}`, data);
  },

  deleteTemplate: async (id: number) => {
    return apiClient.delete<ApiResponse<void>>(`/api/v1/templates/${id}`);
  },

  applyTemplate: async (templateId: number, targetBusinessId?: number, targetBranchId?: number) => {
    return apiClient.post<ApiResponse<TemplateApplication>>(
      `/api/v1/templates/${templateId}/apply`,
      { target_business_id: targetBusinessId, target_branch_id: targetBranchId }
    );
  },

  getApplicationHistory: async (params?: PaginatedRequest & { template_id?: number; business_id?: number }) => {
    return apiClient.get<PaginatedResponse<TemplateApplication>>(
      `/api/v1/templates/applications`,
      { params }
    );
  },
};

// ============================================================================
// Phase 5: Smart Notifications
// ============================================================================
export const smartNotificationsService = {
  getNotifications: async (params?: PaginatedRequest & { recipient_id?: number; notification_type?: string; delivery_status?: string }) => {
    return apiClient.get<PaginatedResponse<SmartNotification>>(
      `/api/v1/notifications/smart`,
      { params }
    );
  },

  getNotification: async (id: number) => {
    return apiClient.get<ApiResponse<SmartNotification>>(`/api/v1/notifications/smart/${id}`);
  },

  sendNotification: async (data: Partial<SmartNotification>) => {
    return apiClient.post<ApiResponse<SmartNotification>>('/api/v1/notifications/smart', data);
  },

  markAsRead: async (id: number) => {
    return apiClient.patch<ApiResponse<SmartNotification>>(
      `/api/v1/notifications/smart/${id}/read`,
      {}
    );
  },

  getPreferences: async (userId: number) => {
    return apiClient.get<ApiResponse<NotificationPreference[]>>(
      `/api/v1/notifications/preferences`,
      { params: { user_id: userId } }
    );
  },

  updatePreferences: async (userId: number, data: Partial<NotificationPreference>) => {
    return apiClient.put<ApiResponse<NotificationPreference>>(
      `/api/v1/notifications/preferences`,
      data
    );
  },
};

// ============================================================================
// Phase 6: In-App Feedback & Rating
// ============================================================================
export const feedbackService = {
  getFeedback: async (params?: PaginatedRequest & { business_id?: number; feedback_type?: string; status?: string }) => {
    return apiClient.get<PaginatedResponse<FeedbackSubmission>>(
      `/api/v1/feedback`,
      { params }
    );
  },

  getFeedbackById: async (id: number) => {
    return apiClient.get<ApiResponse<FeedbackSubmission>>(`/api/v1/feedback/${id}`);
  },

  submitFeedback: async (data: Partial<FeedbackSubmission>) => {
    return apiClient.post<ApiResponse<FeedbackSubmission>>('/api/v1/feedback', data);
  },

  respondToFeedback: async (id: number, response: string) => {
    return apiClient.patch<ApiResponse<FeedbackSubmission>>(
      `/api/v1/feedback/${id}/respond`,
      { response }
    );
  },

  updateStatus: async (id: number, status: string) => {
    return apiClient.patch<ApiResponse<FeedbackSubmission>>(
      `/api/v1/feedback/${id}/status`,
      { status }
    );
  },

  getRatingBreakdown: async (businessId: number) => {
    return apiClient.get<ApiResponse<RatingBreakdown>>(
      `/api/v1/feedback/ratings/${businessId}`
    );
  },
};

