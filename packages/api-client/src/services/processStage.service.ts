/**
 * Process Stage Service
 * Handles customizable workflow stages for orders and services
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export type ProcessEntityType = 'order' | 'service' | 'appointment' | 'booking';
export type TransitionType = 'manual' | 'automatic' | 'system';

export interface ProcessStageTemplate {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  entity_type: ProcessEntityType;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  stages?: ProcessStage[];
}

export interface ProcessStage {
  id: number;
  template_id: number;
  stage_name: string;
  stage_key: string;
  description?: string;
  color?: string;
  icon?: string;
  sort_order: number;
  is_initial: boolean;
  is_final: boolean;
  is_cancellation: boolean;
  auto_transition: boolean;
  auto_transition_delay_minutes?: number;
  notify_customer: boolean;
  notify_business: boolean;
  notification_template?: string;
  allowed_roles?: string[];
  created_at: string;
  updated_at: string;
}

export interface ProcessStageTransition {
  id: number;
  from_stage_id: number;
  to_stage_id: number;
  transition_name?: string;
  requires_confirmation: boolean;
  allowed_roles?: string[];
  created_at: string;
}

export interface EntityStageHistory {
  id: number;
  entity_type: ProcessEntityType;
  entity_id: number;
  stage_id: number;
  transitioned_by?: number;
  transition_type: TransitionType;
  notes?: string;
  metadata?: Record<string, any>;
  created_at: string;
  // Populated fields
  stage_name?: string;
  stage_key?: string;
  stage_color?: string;
  transitioned_by_name?: string;
}

export interface EntityCurrentStage {
  entity_type: ProcessEntityType;
  entity_id: number;
  current_stage_id: number;
  stage_name: string;
  stage_key: string;
  stage_color?: string;
  stage_icon?: string;
  is_final: boolean;
  is_cancellation: boolean;
  transitioned_at: string;
  allowed_transitions?: ProcessStage[];
}

// Request types
export interface CreateTemplateRequest {
  business_id: number;
  name: string;
  description?: string;
  entity_type: ProcessEntityType;
  is_default?: boolean;
}

export interface UpdateTemplateRequest {
  name?: string;
  description?: string;
  is_active?: boolean;
}

export interface CreateStageRequest {
  template_id: number;
  stage_name: string;
  stage_key: string;
  description?: string;
  color?: string;
  icon?: string;
  sort_order: number;
  is_initial?: boolean;
  is_final?: boolean;
  is_cancellation?: boolean;
  auto_transition?: boolean;
  auto_transition_delay_minutes?: number;
  notify_customer?: boolean;
  notify_business?: boolean;
  notification_template?: string;
  allowed_roles?: string[];
}

export interface UpdateStageRequest {
  stage_name?: string;
  description?: string;
  color?: string;
  icon?: string;
  sort_order?: number;
  auto_transition?: boolean;
  auto_transition_delay_minutes?: number;
  notify_customer?: boolean;
  notify_business?: boolean;
  notification_template?: string;
  allowed_roles?: string[];
}

export interface CreateTransitionRequest {
  from_stage_id: number;
  to_stage_id: number;
  transition_name?: string;
  requires_confirmation?: boolean;
  allowed_roles?: string[];
}

export interface TransitionEntityRequest {
  to_stage_id: number;
  notes?: string;
  metadata?: Record<string, any>;
}

// ============================================
// API Functions - Templates
// ============================================

export const getTemplates = async (businessId: number): Promise<ProcessStageTemplate[]> => {
  return apiClient.get<ProcessStageTemplate[]>(
    `/api/process-stages/templates/${businessId}`
  );
};

export const getTemplate = async (id: number): Promise<ProcessStageTemplate> => {
  return apiClient.get<ProcessStageTemplate>(
    `/api/process-stages/templates/detail/${id}`
  );
};

export const createTemplate = async (
  request: CreateTemplateRequest
): Promise<ProcessStageTemplate> => {
  return apiClient.post<ProcessStageTemplate>(
    '/api/process-stages/templates',
    request
  );
};

export const updateTemplate = async (
  id: number,
  request: UpdateTemplateRequest
): Promise<ProcessStageTemplate> => {
  return apiClient.put<ProcessStageTemplate>(
    `/api/process-stages/templates/${id}`,
    request
  );
};

export const deleteTemplate = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/process-stages/templates/${id}`);
};

// ============================================
// API Functions - Stages
// ============================================

export const createStage = async (request: CreateStageRequest): Promise<ProcessStage> => {
  return apiClient.post<ProcessStage>('/api/process-stages/stages', request);
};

export const updateStage = async (
  id: number,
  request: UpdateStageRequest
): Promise<ProcessStage> => {
  return apiClient.put<ProcessStage>(
    `/api/process-stages/stages/${id}`,
    request
  );
};

export const deleteStage = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/process-stages/stages/${id}`);
};

// ============================================
// API Functions - Transitions
// ============================================

export const createTransition = async (
  request: CreateTransitionRequest
): Promise<ProcessStageTransition> => {
  return apiClient.post<ProcessStageTransition>(
    '/api/process-stages/transitions',
    request
  );
};

export const deleteTransition = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/process-stages/transitions/${id}`);
};

// ============================================
// API Functions - Entity Operations
// ============================================

export const transitionEntity = async (
  entityType: ProcessEntityType,
  entityId: number,
  request: TransitionEntityRequest
): Promise<EntityStageHistory> => {
  return apiClient.post<EntityStageHistory>(
    `/api/process-stages/transition/${entityType}/${entityId}`,
    request
  );
};

export const getEntityCurrentStage = async (
  entityType: ProcessEntityType,
  entityId: number
): Promise<EntityCurrentStage> => {
  return apiClient.get<EntityCurrentStage>(
    `/api/process-stages/current/${entityType}/${entityId}`
  );
};

export const getEntityStageHistory = async (
  entityType: ProcessEntityType,
  entityId: number
): Promise<EntityStageHistory[]> => {
  return apiClient.get<EntityStageHistory[]>(
    `/api/process-stages/history/${entityType}/${entityId}`
  );
};

// ============================================
// Export all functions as default object
// ============================================

const processStageService = {
  // Templates
  getTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  // Stages
  createStage,
  updateStage,
  deleteStage,
  // Transitions
  createTransition,
  deleteTransition,
  // Entity operations
  transitionEntity,
  getEntityCurrentStage,
  getEntityStageHistory,
};

export default processStageService;

