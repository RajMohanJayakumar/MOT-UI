/**
 * Process Stage Service
 * Handles process stages for services and orders
 */

import { apiClient } from '../core/http-client';

// ============================================
// TYPES
// ============================================

export type ProcessEntityType = 'order' | 'service' | 'appointment' | 'booking';

export interface ProcessStageTemplate {
  id: number;
  business_id: number;
  branch_id?: number; // For branch-specific templates
  parent_template_id?: number; // Reference to parent template when copied from business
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
  // Customer Visibility Settings
  customer_visible: boolean;
  customer_label?: string;
  customer_description?: string;
  show_position: boolean;
  show_eta: boolean;
  // Notification Settings
  sound_on_enter: boolean;
  sound_type: SoundType;
  push_on_enter: boolean;
  push_template?: string;
  email_on_enter: boolean;
  sms_on_enter: boolean;
  // SLA Settings
  sla_warning_minutes?: number;
  sla_breach_minutes?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateTemplateRequest {
  name: string;
  description?: string;
  entity_type: ProcessEntityType;
  is_default?: boolean;
  branch_id?: number; // For creating branch-specific templates
  parent_template_id?: number; // When importing from business template
}

export interface UpdateTemplateRequest {
  name?: string;
  description?: string;
  is_active?: boolean;
  is_default?: boolean;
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
  // Customer Visibility Settings
  customer_visible?: boolean;
  customer_label?: string;
  customer_description?: string;
  show_position?: boolean;
  show_eta?: boolean;
  // Notification Settings
  sound_on_enter?: boolean;
  sound_type?: SoundType;
  push_on_enter?: boolean;
  push_template?: string;
  email_on_enter?: boolean;
  sms_on_enter?: boolean;
  // SLA Settings
  sla_warning_minutes?: number;
  sla_breach_minutes?: number;
}

// Branch Template Assignment Types
export type BranchEntityType = 'order' | 'service';

export interface BranchTemplateAssignment {
  id: number;
  branch_id: number;
  template_id: number;
  entity_type: BranchEntityType;
  is_active: boolean;
  assigned_by?: number;
  assigned_at: string;
  template?: ProcessStageTemplate;
}

export interface AssignTemplateRequest {
  template_id: number;
  entity_type: BranchEntityType;
}

export interface AvailableTemplatesResponse {
  available: ProcessStageTemplate[];
  assigned: ProcessStageTemplate[];
}

/**
 * Response for branch templates - includes both branch-owned and inherited templates
 */
export interface BranchTemplatesResponse {
  branch_own: ProcessStageTemplate[]; // Templates created specifically for this branch
  inherited: ProcessStageTemplate[]; // Business-level templates inherited by the branch
}

// ============================================
// AUTOMATION RULES TYPES
// ============================================

export type RuleTriggerType =
  | 'on_create'
  | 'on_stage_change'
  | 'on_sla_breach'
  | 'on_time_elapsed'
  | 'on_qr_scan'
  | 'on_check_in'
  | 'on_position_change'
  | 'manual'
  | 'scheduled';

export type RuleVisibility = 'business_only' | 'customer_visible';

export type SoundType = 'none' | 'subtle' | 'attention' | 'urgent';

export interface AutomationRule {
  id: number;
  business_id: number;
  branch_id?: number;
  template_id?: number;
  name: string;
  description?: string;
  entity_type: ProcessEntityType;
  trigger_type: RuleTriggerType;
  trigger_stage_id?: number;
  conditions?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  visibility: RuleVisibility;
  priority: number;
  is_active: boolean;
  execution_count: number;
  last_executed_at?: string;
  created_by?: number;
  created_at: string;
  updated_at: string;
}

export interface AutomationRulesResponse {
  rules: AutomationRule[];
  total: number;
}

export interface CreateAutomationRuleRequest {
  name: string;
  description?: string;
  entity_type: ProcessEntityType;
  trigger_type: RuleTriggerType;
  trigger_stage_id?: number;
  conditions?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  visibility?: RuleVisibility;
  priority?: number;
  is_active?: boolean;
  branch_id?: number;
  template_id?: number;
}

export interface UpdateAutomationRuleRequest {
  name?: string;
  description?: string;
  trigger_type?: RuleTriggerType;
  trigger_stage_id?: number;
  conditions?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  visibility?: RuleVisibility;
  priority?: number;
  is_active?: boolean;
}

export interface RuleExecution {
  id: number;
  rule_id: number;
  entity_type: string;
  entity_id: number;
  trigger_type: string;
  executed_at: string;
  success: boolean;
  error_message?: string;
  executed_by?: number;
}

export interface RuleExecutionsResponse {
  executions: RuleExecution[];
  total: number;
}

// ============================================
// CUSTOMER ACTIVITY TYPES
// ============================================

export type ActivityType =
  | 'queue'
  | 'order'
  | 'service'
  | 'waitlist'
  | 'booking'
  | 'ticket'
  | 'payment'
  | 'document'
  | 'message';

export type ActivityStatus = 'active' | 'completed' | 'cancelled' | 'expired';

export interface CustomerVisibleStage {
  id: number;
  name: string;
  customer_label?: string;
  description?: string;
  color?: string;
  icon?: string;
  sort_order: number;
  show_position: boolean;
  show_eta: boolean;
  sound_on_enter: boolean;
  sound_type: SoundType;
  is_initial: boolean;
  is_final: boolean;
}

export interface CustomerActivity {
  id: number;
  business_id: number;
  branch_id?: number;
  customer_id?: number;
  temp_user_ref?: string;
  activity_type: ActivityType;
  entity_id: number;
  entity_reference?: string;
  template_id?: number;
  current_stage_id?: number;
  current_stage?: CustomerVisibleStage;
  status: ActivityStatus;
  queue_position?: number;
  parties_ahead?: number;
  estimated_wait_minutes?: number;
  estimated_ready_at?: string;
  tracking_token: string;
  pin?: string;
  qr_code_url?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_name?: string;
  notes?: string;
  metadata?: Record<string, unknown>;
  notification_enabled: boolean;
  sound_enabled: boolean;
  started_at?: string;
  completed_at?: string;
  cancelled_at?: string;
  cancellation_reason?: string;
  created_by?: number;
  created_at: string;
  updated_at: string;
  visible_stages?: CustomerVisibleStage[];
  events?: CustomerActivityEvent[];
}

export interface CustomerActivityEvent {
  id: number;
  activity_id: number;
  event_type: string;
  from_stage_id?: number;
  to_stage_id?: number;
  from_stage_name?: string;
  to_stage_name?: string;
  position_before?: number;
  position_after?: number;
  message?: string;
  triggered_by?: number;
  created_at: string;
}

export interface CustomerActivitiesResponse {
  activities: CustomerActivity[];
  total: number;
}

export interface CreateCustomerActivityRequest {
  activity_type: ActivityType;
  entity_id: number;
  entity_reference?: string;
  template_id?: number;
  customer_id?: number;
  temp_user_ref?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_name?: string;
  notes?: string;
  branch_id?: number;
  queue_position?: number;
  notification_enabled?: boolean;
  sound_enabled?: boolean;
}

export interface CustomerActivityListParams {
  activity_type?: ActivityType;
  status?: ActivityStatus;
  branch_id?: number;
  customer_id?: number;
  page?: number;
  page_size?: number;
}

export interface CustomerActivityTracking {
  activity: CustomerActivity;
  business_name: string;
  branch_name?: string;
  current_stage: CustomerVisibleStage;
  visible_stages: CustomerVisibleStage[];
  queue_position?: number;
  parties_ahead?: number;
  estimated_wait_minutes?: number;
  recent_events: CustomerActivityEvent[];
}

// ============================================
// PROCESS STAGE API
// ============================================

export const processStageApi = {
  // ============================================
  // TEMPLATE METHODS
  // ============================================

  /**
   * Get all templates for a business
   */
  getTemplates: async (businessId: number, entityType?: ProcessEntityType): Promise<ProcessStageTemplate[]> => {
    const params = entityType ? { entity_type: entityType } : {};
    const response = await apiClient.get(`/biz/${businessId}/process-stages/templates`, { params });
    return response.data || [];
  },

  /**
   * Get template with stages
   */
  getTemplate: (businessId: number, templateId: number): Promise<ProcessStageTemplate> =>
    apiClient.get<ProcessStageTemplate>(`/biz/${businessId}/process-stages/templates/${templateId}`),

  /**
   * Create template
   */
  createTemplate: (businessId: number, data: CreateTemplateRequest): Promise<ProcessStageTemplate> =>
    apiClient.post<ProcessStageTemplate>(`/biz/${businessId}/process-stages/templates`, data),

  /**
   * Update template
   */
  updateTemplate: (businessId: number, templateId: number, data: UpdateTemplateRequest): Promise<ProcessStageTemplate> =>
    apiClient.put<ProcessStageTemplate>(`/biz/${businessId}/process-stages/templates/${templateId}`, data),

  /**
   * Delete template
   */
  deleteTemplate: (businessId: number, templateId: number): Promise<void> =>
    apiClient.delete(`/biz/${businessId}/process-stages/templates/${templateId}`),

  /**
   * Get templates for a branch (both branch-owned and inherited from business)
   */
  getBranchTemplates: async (
    businessId: number,
    branchId: number,
    entityType?: ProcessEntityType
  ): Promise<BranchTemplatesResponse> => {
    const params = entityType ? { entity_type: entityType } : {};
    const response = await apiClient.get(
      `/biz/${businessId}/branches/${branchId}/process-stages/templates`,
      { params }
    );
    return response.data || { branch_own: [], inherited: [] };
  },

  /**
   * Get business-level templates only (not branch-specific)
   */
  getBusinessLevelTemplates: async (
    businessId: number,
    entityType?: ProcessEntityType
  ): Promise<ProcessStageTemplate[]> => {
    const params = entityType ? { entity_type: entityType } : {};
    const response = await apiClient.get(
      `/biz/${businessId}/process-stages/templates/business-level`,
      { params }
    );
    return response.data || [];
  },

  // ============================================
  // STAGE METHODS
  // ============================================

  /**
   * Create stage
   */
  createStage: (data: CreateStageRequest): Promise<ProcessStage> =>
    apiClient.post<ProcessStage>(`/process-stages/stages`, data),

  /**
   * Update stage
   */
  updateStage: (stageId: number, data: UpdateStageRequest): Promise<ProcessStage> =>
    apiClient.put<ProcessStage>(`/process-stages/stages/${stageId}`, data),

  /**
   * Delete stage
   */
  deleteStage: (stageId: number): Promise<void> =>
    apiClient.delete(`/process-stages/stages/${stageId}`),

  // ============================================
  // HELPER METHODS (for backward compatibility)
  // ============================================

  /**
   * Get all stages for a business by entity type
   */
  getProcessStagesByType: async (businessId: number, type: ProcessEntityType): Promise<ProcessStage[]> => {
    const templates = await processStageApi.getTemplates(businessId, type);

    const allStages: ProcessStage[] = [];

    for (const template of templates) {
      if (template.stages && Array.isArray(template.stages)) {
        allStages.push(...template.stages);
      }
    }

    return allStages.sort((a, b) => a.sort_order - b.sort_order);
  },

  // ============================================
  // BRANCH TEMPLATE ASSIGNMENT METHODS
  // ============================================

  /**
   * Get available templates for a branch (not yet assigned)
   */
  getAvailableTemplatesForBranch: async (
    businessId: number,
    branchId: number,
    entityType?: BranchEntityType
  ): Promise<AvailableTemplatesResponse> => {
    const params = entityType ? { entity_type: entityType } : {};
    const response = await apiClient.get(
      `/biz/${businessId}/branches/${branchId}/process-templates/available`,
      { params }
    );
    return response.data || { available: [], assigned: [] };
  },

  /**
   * Get assigned templates for a branch
   */
  getBranchTemplateAssignments: async (
    businessId: number,
    branchId: number,
    entityType?: BranchEntityType
  ): Promise<BranchTemplateAssignment[]> => {
    const params = entityType ? { entity_type: entityType } : {};
    const response = await apiClient.get(
      `/biz/${businessId}/branches/${branchId}/process-templates`,
      { params }
    );
    return response.data || [];
  },

  /**
   * Assign a template to a branch
   */
  assignTemplateToBranch: async (
    businessId: number,
    branchId: number,
    data: AssignTemplateRequest
  ): Promise<BranchTemplateAssignment> =>
    apiClient.post<BranchTemplateAssignment>(
      `/biz/${businessId}/branches/${branchId}/process-templates`,
      data
    ),

  /**
   * Unassign a template from a branch
   */
  unassignTemplateFromBranch: (
    businessId: number,
    branchId: number,
    templateId: number
  ): Promise<void> =>
    apiClient.delete(`/biz/${businessId}/branches/${branchId}/process-templates/${templateId}`),

  // ============================================
  // AUTOMATION RULES METHODS
  // ============================================

  /**
   * Get all automation rules for a business
   */
  getAutomationRules: (
    businessId: number,
    params?: { entity_type?: string; is_active?: boolean; page?: number; page_size?: number }
  ): Promise<AutomationRulesResponse> =>
    apiClient.get<AutomationRulesResponse>(`/biz/${businessId}/automation-rules`, { params })
      .then(res => res || { rules: [], total: 0 }),

  /**
   * Get automation rule by ID
   */
  getAutomationRule: (businessId: number, ruleId: number): Promise<AutomationRule> =>
    apiClient.get<AutomationRule>(`/biz/${businessId}/automation-rules/${ruleId}`),

  /**
   * Create automation rule
   */
  createAutomationRule: (businessId: number, data: CreateAutomationRuleRequest): Promise<AutomationRule> =>
    apiClient.post<AutomationRule>(`/biz/${businessId}/automation-rules`, data),

  /**
   * Update automation rule
   */
  updateAutomationRule: (
    businessId: number,
    ruleId: number,
    data: UpdateAutomationRuleRequest
  ): Promise<AutomationRule> =>
    apiClient.put<AutomationRule>(`/biz/${businessId}/automation-rules/${ruleId}`, data),

  /**
   * Delete automation rule
   */
  deleteAutomationRule: (businessId: number, ruleId: number): Promise<void> =>
    apiClient.delete(`/biz/${businessId}/automation-rules/${ruleId}`),

  /**
   * Get rule execution history
   */
  getRuleExecutions: (
    businessId: number,
    ruleId: number,
    params?: { page?: number; page_size?: number }
  ): Promise<RuleExecutionsResponse> =>
    apiClient.get<RuleExecutionsResponse>(`/biz/${businessId}/automation-rules/${ruleId}/executions`, { params })
      .then(res => res || { executions: [], total: 0 }),

  // ============================================
  // CUSTOMER ACTIVITY METHODS
  // ============================================

  /**
   * Create customer activity
   */
  createCustomerActivity: (businessId: number, data: CreateCustomerActivityRequest): Promise<CustomerActivity> =>
    apiClient.post<CustomerActivity>(`/biz/${businessId}/customer-activities`, data),

  /**
   * Get customer activities for a business
   */
  getCustomerActivities: (
    businessId: number,
    params?: CustomerActivityListParams
  ): Promise<CustomerActivitiesResponse> =>
    apiClient.get<CustomerActivitiesResponse>(`/biz/${businessId}/customer-activities`, { params })
      .then(res => res || { activities: [], total: 0 }),

  /**
   * Update activity stage
   */
  updateActivityStage: (businessId: number, activityId: number, stageId: number): Promise<CustomerActivity> =>
    apiClient.put<CustomerActivity>(`/biz/${businessId}/customer-activities/${activityId}/stage/${stageId}`),

  /**
   * Complete activity
   */
  completeActivity: (businessId: number, activityId: number): Promise<CustomerActivity> =>
    apiClient.post<CustomerActivity>(`/biz/${businessId}/customer-activities/${activityId}/complete`),

  /**
   * Cancel activity
   */
  cancelActivity: (businessId: number, activityId: number, reason?: string): Promise<CustomerActivity> =>
    apiClient.post<CustomerActivity>(
      `/biz/${businessId}/customer-activities/${activityId}/cancel`,
      null,
      { params: reason ? { reason } : {} }
    ),

  /**
   * Get customer-visible stages for a template
   */
  getCustomerVisibleStages: (businessId: number, templateId: number): Promise<CustomerVisibleStage[]> =>
    apiClient.get<CustomerVisibleStage[]>(`/biz/${businessId}/process-stages/templates/${templateId}/customer-stages`)
      .then(res => res || []),
};

// ============================================
// PUBLIC TRACKING API (No Auth Required)
// ============================================

export const customerTrackingApi = {
  /**
   * Track activity by token (public endpoint for customers)
   */
  trackActivity: (trackingToken: string): Promise<CustomerActivityTracking> =>
    apiClient.get<CustomerActivityTracking>(`/activity/track/${trackingToken}`),
};

