/**
 * Service Management Flow - TypeScript Models
 * Refactored system supporting appointments, reservations, and bookings
 * with queue/waitlist management and recurrence patterns
 */

// ============================================
// ENUMS
// ============================================

export type ServiceCategoryType = 'appointment' | 'reservation' | 'booking';
export type ServiceType = 'appointment' | 'reservation' | 'booking';
export type VisibilityStatus = 'draft' | 'published' | 'archived';
export type QueueSessionStatus = 'active' | 'paused' | 'closed';
export type WaitlistStatus = 'waiting' | 'notified' | 'confirmed' | 'expired' | 'cancelled';
export type RecurrenceEntityType = 'service' | 'order';

// ============================================
// SERVICE CATEGORY
// ============================================

export interface ServiceCategory {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  parent_id?: number; // For nested subcategories
  category_type: ServiceCategoryType;
  image_url?: string;
  icon?: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  
  // Computed/populated fields
  children?: ServiceCategory[]; // Nested subcategories
  parent?: ServiceCategory; // Parent category
  service_count?: number; // Number of services in this category
}

export interface CreateServiceCategoryRequest {
  business_id: number;
  branch_id?: number; // For creating branch-specific categories
  parent_category_id?: number; // When importing from business template
  name: string;
  description?: string;
  parent_id?: number;
  category_type: ServiceCategoryType;
  image_url?: string;
  icon?: string;
  sort_order?: number;
}

export interface UpdateServiceCategoryRequest {
  name?: string;
  description?: string;
  parent_id?: number;
  category_type?: ServiceCategoryType;
  image_url?: string;
  icon?: string;
  sort_order?: number;
  is_active?: boolean;
}

// ============================================
// RECURRENCE RULE
// ============================================

export interface RecurrenceRule {
  id: number;
  entity_id: number;
  entity_type: RecurrenceEntityType;
  pattern: string; // RFC 5545 iCal pattern (e.g., "FREQ=DAILY;INTERVAL=1")
  until_date?: string; // ISO 8601 date
  created_at: string;
  updated_at: string;
}

export interface CreateRecurrenceRuleRequest {
  entity_id: number;
  entity_type: RecurrenceEntityType;
  pattern: string;
  until_date?: string;
}

export interface UpdateRecurrenceRuleRequest {
  pattern?: string;
  until_date?: string;
}

// Parsed recurrence pattern for UI
export interface ParsedRecurrencePattern {
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  interval: number;
  byDay?: string[]; // ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
  byMonthDay?: number[];
  byMonth?: number[];
  count?: number;
  until?: string;
}

// ============================================
// SERVICE
// ============================================

export interface Service {
  id: number;
  business_id: number;
  category_id: number;
  name: string;
  description?: string;
  type: ServiceType;
  start_time?: string; // ISO 8601 datetime
  end_time?: string; // ISO 8601 datetime
  max_person_per_type: number;
  total_capacity?: number;
  recurring_rule_id?: number;
  enable_queue: boolean;
  enable_waitlist: boolean;
  waitlist_limit?: number;
  open_for_booking_at?: string; // ISO 8601 datetime
  close_for_booking_at?: string; // ISO 8601 datetime
  visibility_status: VisibilityStatus;
  is_active: boolean;
  base_price: number;
  tax_group_id?: number;
  image_url?: string;
  duration_minutes?: number;
  buffer_minutes: number;
  created_at: string;
  updated_at: string;
  version_token?: string;

  // Populated fields
  category?: ServiceCategory;
  recurring_rule?: RecurrenceRule;
  tags?: Tag[];
  current_queue_length?: number;
  current_waitlist_length?: number;
  available_capacity?: number;
}

export interface CreateServiceRequest {
  business_id: number;
  branch_id?: number; // For creating branch-specific services
  parent_service_id?: number; // When importing from business template
  category_id: number;
  name: string;
  description?: string;
  type: ServiceType;
  start_time?: string;
  end_time?: string;
  max_person_per_type?: number;
  total_capacity?: number;
  enable_queue?: boolean;
  enable_waitlist?: boolean;
  waitlist_limit?: number;
  open_for_booking_at?: string;
  close_for_booking_at?: string;
  base_price?: number;
  tax_group_id?: number;
  image_url?: string;
  duration_minutes?: number;
  buffer_minutes?: number;
  recurring_pattern?: CreateRecurrenceRuleRequest;
  tag_ids?: number[];
}

export interface UpdateServiceRequest {
  name?: string;
  description?: string;
  category_id?: number;
  type?: ServiceType;
  start_time?: string;
  end_time?: string;
  max_person_per_type?: number;
  total_capacity?: number;
  enable_queue?: boolean;
  enable_waitlist?: boolean;
  waitlist_limit?: number;
  open_for_booking_at?: string;
  close_for_booking_at?: string;
  visibility_status?: VisibilityStatus;
  is_active?: boolean;
  base_price?: number;
  tax_group_id?: number;
  image_url?: string;
  duration_minutes?: number;
  buffer_minutes?: number;
  version_token?: string; // For optimistic locking
  tag_ids?: number[];
}

export interface BulkUpdateServicesRequest {
  service_ids: number[];
  updates: Partial<UpdateServiceRequest>;
  validate_only?: boolean;
}

// ============================================
// QUEUE SESSION
// ============================================

export interface QueueSession {
  id: number;
  business_id: number;
  service_id?: number;
  session_name: string;
  session_date: string; // ISO 8601 date
  start_time: string; // HH:mm:ss
  end_time: string; // HH:mm:ss
  max_queue_length?: number;
  current_queue_length: number;
  estimated_wait_time_minutes: number;
  status: QueueSessionStatus;
  created_at: string;
  updated_at: string;
  
  // Populated fields
  service?: Service;
}

export interface CreateQueueSessionRequest {
  business_id: number;
  service_id?: number;
  session_name: string;
  session_date: string;
  start_time: string;
  end_time: string;
  max_queue_length?: number;
}

export interface UpdateQueueSessionRequest {
  session_name?: string;
  session_date?: string;
  start_time?: string;
  end_time?: string;
  max_queue_length?: number;
  status?: QueueSessionStatus;
}

// ============================================
// WAITLIST SESSION
// ============================================

export interface WaitlistSession {
  id: number;
  business_id: number;
  service_id: number;
  customer_id?: number;
  temp_user_ref?: string;
  session_date: string; // ISO 8601 date
  position: number;
  status: WaitlistStatus;
  notified_at?: string;
  expires_at?: string;
  customer_phone?: string;
  customer_email?: string;
  customer_name?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  
  // Populated fields
  service?: Service;
}

export interface CreateWaitlistSessionRequest {
  business_id: number;
  service_id: number;
  customer_id?: number;
  temp_user_ref?: string;
  session_date: string;
  customer_phone?: string;
  customer_email?: string;
  customer_name?: string;
  notes?: string;
}

export interface UpdateWaitlistSessionRequest {
  status?: WaitlistStatus;
  position?: number;
  notified_at?: string;
  expires_at?: string;
  notes?: string;
}

// ============================================
// SHARED TYPES (Tags)
// ============================================

export type TagType = 'service' | 'order' | 'both';

export interface Tag {
  id: number;
  name: string;
  slug: string;
  type: TagType;
  color?: string; // Hex color code
  icon?: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateTagRequest {
  name: string;
  slug: string;
  type: TagType;
  color?: string;
  icon?: string;
  description?: string;
}

export interface UpdateTagRequest {
  name?: string;
  slug?: string;
  type?: TagType;
  color?: string;
  icon?: string;
  description?: string;
  is_active?: boolean;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    current_page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
    has_next: boolean;
    has_previous: boolean;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
}

export interface BulkOperationResponse {
  total: number;
  successful: number;
  failed: number;
  results: {
    index: number;
    id?: number;
    success: boolean;
    error?: string;
  }[];
}

